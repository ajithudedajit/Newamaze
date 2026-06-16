import {
  NotificationType,
  type NotificationPreference,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Default preference matrix: in-app on for everything; email on for the
// high-signal categories (deadlines + admin announcements), off for the
// higher-volume "new content" feeds.
function defaultPrefs(userId: string): Prisma.NotificationPreferenceUncheckedCreateInput {
  return {
    userId,
    internshipDeadlineInApp: true,
    internshipDeadlineEmail: true,
    hackathonDeadlineInApp: true,
    hackathonDeadlineEmail: true,
    newNotesInApp: true,
    newNotesEmail: false,
    newPyqsInApp: true,
    newPyqsEmail: false,
    newExperiencesInApp: true,
    newExperiencesEmail: false,
    adminAnnouncementInApp: true,
    adminAnnouncementEmail: true,
  };
}

export async function ensurePreferences(
  userId: string,
): Promise<NotificationPreference> {
  return prisma.notificationPreference.upsert({
    where: { userId },
    update: {},
    create: defaultPrefs(userId),
  });
}

export function getPreferences(userId: string) {
  return prisma.notificationPreference.findUnique({ where: { userId } });
}

export async function updatePreferences(
  userId: string,
  data: Prisma.NotificationPreferenceUpdateInput,
): Promise<NotificationPreference> {
  return prisma.notificationPreference.upsert({
    where: { userId },
    update: data,
    create: { ...defaultPrefs(userId), ...(data as object) },
  });
}

// Maps a NotificationType to its (inApp, email) preference columns.
export function channelFlags(
  pref: NotificationPreference,
  type: NotificationType,
): { inApp: boolean; email: boolean } {
  switch (type) {
    case NotificationType.INTERNSHIP_DEADLINE:
      return { inApp: pref.internshipDeadlineInApp, email: pref.internshipDeadlineEmail };
    case NotificationType.HACKATHON_DEADLINE:
      return { inApp: pref.hackathonDeadlineInApp, email: pref.hackathonDeadlineEmail };
    case NotificationType.NEW_NOTES:
      return { inApp: pref.newNotesInApp, email: pref.newNotesEmail };
    case NotificationType.NEW_PYQS:
      return { inApp: pref.newPyqsInApp, email: pref.newPyqsEmail };
    case NotificationType.NEW_EXPERIENCES:
      return { inApp: pref.newExperiencesInApp, email: pref.newExperiencesEmail };
    case NotificationType.ADMIN_ANNOUNCEMENT:
      return { inApp: pref.adminAnnouncementInApp, email: pref.adminAnnouncementEmail };
    default:
      return { inApp: true, email: false };
  }
}
