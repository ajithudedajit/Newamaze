import { NextResponse } from "next/server";
import { NotificationEventType } from "@prisma/client";
import { verifyJobRequest, JobVerificationError } from "@/server/jobs/verify";
import { getEmailProvider } from "@/server/email";
import { recordEvent } from "@/server/notifications/analytics.service";
import { deadLetter } from "@/server/jobs/dead-letter.service";
import type { EmailJob } from "@/server/notifications/notification.service";

export const runtime = "nodejs";

// Max QStash retries configured at enqueue time; the final attempt dead-letters.
const MAX_RETRIES = 3;

// Background worker: sends one notification email. Invoked only by QStash.
// QStash retries on non-2xx; on the final attempt we dead-letter and return 200
// so QStash stops retrying a permanently failing message.
export async function POST(req: Request) {
  let verified;
  try {
    verified = await verifyJobRequest<EmailJob>(req);
  } catch (error) {
    if (error instanceof JobVerificationError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    throw error;
  }

  const job = verified.json;
  const isFinalAttempt = verified.retried >= MAX_RETRIES;

  try {
    const provider = getEmailProvider();
    const result = await provider.send({
      to: job.email,
      subject: job.subject,
      html: job.html,
      idempotencyKey: `${job.userId}:${job.dedupeKey}`,
    });

    await recordEvent({
      type: NotificationEventType.EMAIL_SENT,
      userId: job.userId,
      notificationType: job.notificationType,
      metadata: { providerId: result.id, dedupeKey: job.dedupeKey },
    });
    // Delivery confirmation arrives via a provider webhook (future);
    // EMAIL_DELIVERED is reserved for that path.
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    await recordEvent({
      type: NotificationEventType.EMAIL_FAILED,
      userId: job.userId,
      notificationType: job.notificationType,
      metadata: { error: message, dedupeKey: job.dedupeKey },
    });

    if (isFinalAttempt) {
      await deadLetter(
        "send-email",
        job as unknown as Record<string, unknown>,
        message,
        verified.messageId,
      );
      // Acknowledge so QStash stops retrying; the failure is captured in the DLQ.
      return NextResponse.json({ ok: false, deadLettered: true });
    }
    // Non-final: return 500 so QStash retries with backoff.
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
