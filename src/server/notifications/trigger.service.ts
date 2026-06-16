import { ContentType, NotificationType } from "@prisma/client";
import { enqueueJob } from "@/lib/qstash";
import { newContentDedupeKey } from "@/server/notifications/dedupe";

// Maps a published content type to its notification category. Returns null for
// types that do not trigger a broadcast (e.g. opportunities use the deadline
// scan instead of a publish broadcast).
function notificationTypeFor(
  contentType: ContentType,
): NotificationType | null {
  switch (contentType) {
    case ContentType.NOTE:
      return NotificationType.NEW_NOTES;
    case ContentType.PYQ:
      return NotificationType.NEW_PYQS;
    case ContentType.SENIOR_EXPERIENCE:
      return NotificationType.NEW_EXPERIENCES;
    default:
      return null;
  }
}

/**
 * Called by the moderation core when content becomes PUBLISHED. Kicks off a
 * paged fan-out job. Idempotent via a per-content dedupe key.
 */
export async function onContentPublished(
  contentType: ContentType,
  contentId: string,
  title: string,
): Promise<void> {
  const type = notificationTypeFor(contentType);
  if (!type) return;

  const dedupeKey = newContentDedupeKey(type, contentId);
  await enqueueJob(
    "/api/jobs/fanout",
    {
      notificationType: type,
      title: `New ${labelFor(type)}: ${title}`,
      body: `A new ${labelFor(type)} was just published on ASCEND.`,
      data: { contentType, contentId },
      dedupeKey,
      cursor: null,
    },
    { deduplicationId: `publish:${dedupeKey}` },
  );
}

function labelFor(type: NotificationType): string {
  switch (type) {
    case NotificationType.NEW_NOTES:
      return "note";
    case NotificationType.NEW_PYQS:
      return "PYQ";
    case NotificationType.NEW_EXPERIENCES:
      return "experience";
    default:
      return "item";
  }
}
