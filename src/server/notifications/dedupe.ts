import type { NotificationType } from "@prisma/client";

// Deadline reminder windows, in hours before the deadline.
export const REMINDER_WINDOWS_HOURS = [
  7 * 24, // 7 days
  3 * 24, // 3 days
  24, // 24 hours
] as const;

export type ReminderWindowHours = (typeof REMINDER_WINDOWS_HOURS)[number];

/**
 * Stable dedupe key for a deadline reminder. Encodes the content + the specific
 * window so each of the 7d/3d/24h reminders is sent at most once per user.
 */
export function deadlineDedupeKey(
  contentId: string,
  windowHours: number,
): string {
  return `deadline:${contentId}:${windowHours}h`;
}

/** Dedupe key for a "new content published" notification. */
export function newContentDedupeKey(
  type: NotificationType,
  contentId: string,
): string {
  return `new:${type}:${contentId}`;
}
