"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/session";
import { updatePreferences } from "@/server/notifications/preference.service";
import type { Prisma } from "@prisma/client";

export interface PreferenceActionState {
  ok: boolean;
  error?: string;
}

// All fine-grained preference toggles. A missing checkbox in the form means
// false. Self-scoped: a user can only update their own preferences.
const BOOLEAN_FIELDS = [
  "internshipDeadlineInApp",
  "internshipDeadlineEmail",
  "hackathonDeadlineInApp",
  "hackathonDeadlineEmail",
  "newNotesInApp",
  "newNotesEmail",
  "newPyqsInApp",
  "newPyqsEmail",
  "newExperiencesInApp",
  "newExperiencesEmail",
  "adminAnnouncementInApp",
  "adminAnnouncementEmail",
] as const;

export async function updatePreferencesAction(
  _prev: PreferenceActionState,
  formData: FormData,
): Promise<PreferenceActionState> {
  const user = await requireUser();

  const data: Prisma.NotificationPreferenceUpdateInput = {};
  for (const field of BOOLEAN_FIELDS) {
    (data as Record<string, boolean>)[field] = formData.get(field) === "on";
  }

  await updatePreferences(user.id, data);
  revalidatePath("/settings/notifications");
  return { ok: true };
}
