import { prisma } from "@/lib/prisma";
import { profileRepository } from "@/server/repositories/profile.repository";
import { recordAuditLog } from "@/server/services/audit-log.service";
import type { OnboardingInput } from "@/server/validation/onboarding";

export class ProfileAlreadyExistsError extends Error {
  constructor() {
    super("Profile already completed");
    this.name = "ProfileAlreadyExistsError";
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("User not found");
    this.name = "UserNotFoundError";
  }
}

/**
 * Completes onboarding by creating the user's Profile atomically with an audit
 * log entry. The email is sourced from the authenticated User row (never from
 * client input) to prevent spoofing.
 */
export async function completeOnboarding(
  userId: string,
  input: OnboardingInput,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, profile: { select: { id: true } } },
  });

  if (!user) {
    throw new UserNotFoundError();
  }
  if (user.profile) {
    throw new ProfileAlreadyExistsError();
  }

  await prisma.$transaction(async (tx) => {
    const profile = await profileRepository.create(
      {
        userId,
        name: input.name,
        email: user.email,
        year: input.year,
        branch: input.branch,
      },
      tx,
    );

    // Keep the User display name in sync with the onboarding name.
    await tx.user.update({
      where: { id: userId },
      data: { name: input.name },
    });

    await recordAuditLog(
      {
        actorId: userId,
        action: "PROFILE_COMPLETED",
        targetType: "Profile",
        targetId: profile.id,
        metadata: { year: input.year, branch: input.branch },
      },
      tx,
    );
  });
}
