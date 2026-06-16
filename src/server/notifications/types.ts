import { NotificationType } from "@prisma/client";

// Categories users can control independently. Maps 1:1 to NotificationType.
export const NOTIFICATION_CATEGORIES = [
  NotificationType.INTERNSHIP_DEADLINE,
  NotificationType.HACKATHON_DEADLINE,
  NotificationType.NEW_NOTES,
  NotificationType.NEW_PYQS,
  NotificationType.NEW_EXPERIENCES,
  NotificationType.ADMIN_ANNOUNCEMENT,
] as const;

export interface NotificationPayload {
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  // Stable key that uniquely identifies this notification for a user, used for
  // idempotency so retries / re-scans never double-send.
  dedupeKey: string;
}
