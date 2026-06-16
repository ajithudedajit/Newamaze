import { NotificationType } from "@prisma/client";
import { enqueueJob } from "@/lib/qstash";

/**
 * Broadcasts an admin announcement to all users via a paged fan-out job. The
 * caller is responsible for RBAC (ADMIN+); this just enqueues. The dedupeKey is
 * unique per announcement so re-submission cannot double-send.
 */
export async function broadcastAnnouncement(
  announcementId: string,
  title: string,
  body: string,
): Promise<void> {
  const dedupeKey = `announcement:${announcementId}`;
  await enqueueJob(
    "/api/jobs/fanout",
    {
      notificationType: NotificationType.ADMIN_ANNOUNCEMENT,
      title,
      body,
      data: { announcementId },
      dedupeKey,
      cursor: null,
    },
    { deduplicationId: `broadcast:${dedupeKey}` },
  );
}
