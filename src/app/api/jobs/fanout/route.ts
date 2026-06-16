import { NextResponse } from "next/server";
import { NotificationType } from "@prisma/client";
import { verifyJobRequest, JobVerificationError } from "@/server/jobs/verify";
import { enqueueJob } from "@/lib/qstash";
import { dispatchToBatch } from "@/server/notifications/notification.service";
import { streamRecipients } from "@/server/notifications/recipient.repository";

export const runtime = "nodejs";

// Recipients processed per invocation. Bounded to stay within serverless time
// limits; the worker re-enqueues itself for the next page.
const PAGE_SIZE = 1000;

interface FanoutJob {
  notificationType: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  dedupeKey: string;
  cursor: string | null;
}

// Processes one page of recipients, then re-enqueues itself for the next page.
// Keeps each invocation bounded while supporting 100k+ recipients without
// architecture changes. Idempotent: per-recipient unique (userId,type,dedupeKey)
// + QStash dedup on the continuation message.
export async function POST(req: Request) {
  let verified;
  try {
    verified = await verifyJobRequest<FanoutJob>(req);
  } catch (error) {
    if (error instanceof JobVerificationError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    throw error;
  }

  const job = verified.json;
  const { recipients, nextCursor } = await streamRecipients(PAGE_SIZE, job.cursor);

  const result = await dispatchToBatch(recipients, {
    type: job.notificationType,
    title: job.title,
    body: job.body,
    data: job.data,
    dedupeKey: job.dedupeKey,
  });

  // Continue to the next page if more recipients remain.
  if (nextCursor) {
    await enqueueJob(
      "/api/jobs/fanout",
      { ...job, cursor: nextCursor },
      { deduplicationId: `fanout:${job.dedupeKey}:${nextCursor}` },
    );
  }

  return NextResponse.json({
    ok: true,
    processed: recipients.length,
    inAppCreated: result.inAppCreated,
    emailsEnqueued: result.emailsEnqueued,
    hasMore: nextCursor !== null,
  });
}
