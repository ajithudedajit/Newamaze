"use server";

import { unstable_update } from "@/server/auth";
import { requireUser } from "@/server/auth/session";
import {
  ProfileAlreadyExistsError,
  completeOnboarding,
} from "@/server/services/profile.service";
import { onboardingSchema } from "@/server/validation/onboarding";

export interface OnboardingActionState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

/**
 * Server action invoked by the onboarding form. Authenticates the caller,
 * validates input server-side with Zod, persists the profile, and refreshes
 * the JWT so the `onboarded` flag flips without requiring re-login.
 */
export async function completeOnboardingAction(
  _prev: OnboardingActionState,
  formData: FormData,
): Promise<OnboardingActionState> {
  const user = await requireUser();

  const parsed = onboardingSchema.safeParse({
    name: formData.get("name"),
    year: formData.get("year"),
    branch: formData.get("branch"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await completeOnboarding(user.id, parsed.data);
  } catch (error) {
    if (error instanceof ProfileAlreadyExistsError) {
      // Idempotent: treat an existing profile as success.
      await unstable_update({});
      return { ok: true };
    }
    return { ok: false, error: "Something went wrong. Please try again." };
  }

  // Trigger the jwt callback (trigger === 'update') to recompute `onboarded`.
  await unstable_update({});

  return { ok: true };
}
