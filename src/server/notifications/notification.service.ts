import {
  NotificationEventType,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { enqueueJob } from "@/lib/qstash";
import { channelFlags } from "@/server/notifications/preference.service";
import { recordEvents } from "@/server/notifications/analytics.service";
import type { NotificationPayload } from "@/server/notifications/types";

// How many recipients to process per batch when fanning out. Keeps each
// transaction bounded so dispatch scales from 100 to 100k+ users without
// architecture changes (the caller streams recipient ids in pages).
const BATCH_SIZE = 1000;

export interface EmailJob {
  notificationId: string;
  userId: string;
  email: string;
  subject: string;
  html: string;
  notificationType: string;
  // Forwarded to the email provider + QStash for idempotency.
  dedupeKey: string;
}

/**
 * Dispatches a notification to a batch of recipients.
 *
 * For each recipient (subject to their preferences):
 *  - writes an in-app Notification row (idempotent via unique (userId,type,dedupeKey)),
 *  - enqueues an email job to QStash when email is enabled.
 *
 * In-app rows are inserted with createMany (batched). Email jobs are enqueued
 * per recipient so QStash can retry each independently. Idempotency keys make
 * re-runs safe.
 */
export async function dispatchToBatch(
  recipients: { id: string; email: string }[],
  payload: NotificationPayload,
): Promise<{ inAppCreated: number; emailsEnqueued: number }> {
  if (recipients.length === 0) return { inAppCreated: 0, emailsEnqueued: 0 };

  const ids = recipients.map((r) => r.id);
  const prefs = await prisma.notificationPreference.findMany({
    where: { userId: { in: ids } },
  });
  const prefByUser = new Map(prefs.map((p) => [p.userId, p]));

  const inAppRows: Prisma.NotificationCreateManyInput[] = [];
  const emailRecipients: { id: string; email: string }[] = [];

  for (const r of recipients) {
    const pref = prefByUser.get(r.id);
    // Missing prefs => treat as defaults (in-app on, email off) to be safe.
    const flags = pref
      ? channelFlags(pref, payload.type)
      : { inApp: true, email: false };

    if (flags.inApp) {
      inAppRows.push({
        userId: r.id,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        data: (payload.data ?? {}) as Prisma.InputJsonValue,
        dedupeKey: payload.dedupeKey,
      });
    }
    if (flags.email && r.email) {
      emailRecipients.push(r);
    }
  }

  // Batched in-app insert; skipDuplicates makes the unique dedupe key idempotent.
  let inAppCreated = 0;
  if (inAppRows.length > 0) {
    const result = await prisma.notification.createMany({
      data: inAppRows,
      skipDuplicates: true,
    });
    inAppCreated = result.count;
  }

  // Analytics: notification_sent (in-app).
  await recordEvents(
    inAppRows.map((row) => ({
      type: NotificationEventType.NOTIFICATION_SENT,
      userId: row.userId,
      notificationType: payload.type,
      metadata: { dedupeKey: payload.dedupeKey } as Prisma.InputJsonValue,
    })),
  );

  // Enqueue email jobs (one per recipient) with per-recipient dedupe id so
  // QStash drops duplicates if dispatch is re-run.
  let emailsEnqueued = 0;
  for (const r of emailRecipients) {
    const job: EmailJob = {
      notificationId: "",
      userId: r.id,
      email: r.email,
      subject: payload.title,
      html: renderEmailHtml(payload),
      notificationType: payload.type,
      dedupeKey: payload.dedupeKey,
    };
    await enqueueJob("/api/jobs/send-email", job, {
      deduplicationId: `${r.id}:${payload.dedupeKey}`,
      retries: 3,
    });
    emailsEnqueued += 1;
  }

  return { inAppCreated, emailsEnqueued };
}

export const NOTIFICATION_BATCH_SIZE = BATCH_SIZE;

function renderEmailHtml(payload: NotificationPayload): string {
  // Minimal, escaped HTML email body. Title/body are app-controlled strings.
  return `<!doctype html><html><body style="font-family:system-ui,sans-serif">
<h2>${escapeHtml(payload.title)}</h2>
<p>${escapeHtml(payload.body)}</p>
<p style="color:#888;font-size:12px">You are receiving this because of your ASCEND notification preferences.</p>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// --- Self-scoped reads / mutations for the in-app feed ---

export function listNotifications(
  userId: string,
  opts: { limit: number; cursor?: string; unreadOnly?: boolean },
) {
  return prisma.notification.findMany({
    where: { userId, ...(opts.unreadOnly ? { readAt: null } : {}) },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: opts.limit + 1,
    ...(opts.cursor ? { cursor: { id: opts.cursor }, skip: 1 } : {}),
  });
}

export function countUnread(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

// Marks a single notification read, scoped to the owner (updateMany guards
// against acting on another user's row).
export async function markRead(
  userId: string,
  notificationId: string,
): Promise<void> {
  await prisma.notification.updateMany({
    where: { id: notificationId, userId, readAt: null },
    data: { readAt: new Date() },
  });
  await recordEvents([
    {
      type: NotificationEventType.NOTIFICATION_OPENED,
      userId,
      notificationType: "",
      notificationId,
    },
  ]);
}

export async function markAllRead(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
