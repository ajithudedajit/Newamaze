"use server";

import { revalidatePath } from "next/cache";
import { ContentStatus, ContentType } from "@prisma/client";
import { requireUser } from "@/server/auth/session";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import {
  createExperience,
  ExperienceNotFoundError,
  NotOwnerError,
  toggleBookmark,
  toggleLike,
  updateOwnExperience,
} from "@/server/services/experience.service";
import { transitionContent } from "@/server/moderation/moderation.service";
import { experienceRepository } from "@/server/repositories/experience.repository";
import { experienceCreateSchema } from "@/server/validation/experience";
import { z } from "zod";

export interface ExperienceActionState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  experienceId?: string;
}

export async function createExperienceAction(
  _prev: ExperienceActionState,
  formData: FormData,
): Promise<ExperienceActionState> {
  const user = await requireUser();

  const parsed = experienceCreateSchema.safeParse({
    company: formData.get("company"),
    role: formData.get("role"),
    interviewRounds: formData.get("interviewRounds"),
    questionsAsked: formData.get("questionsAsked"),
    preparationStrategy: formData.get("preparationStrategy"),
    tips: formData.get("tips"),
    outcome: formData.get("outcome"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await enforceRateLimit("content", user.id);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { ok: false, error: "Too many submissions. Please slow down." };
    }
    throw error;
  }

  const created = await createExperience(user.id, parsed.data);
  revalidatePath("/experiences");
  return { ok: true, experienceId: created.id };
}

// Submits the author's own experience for review (DRAFT -> PENDING_REVIEW).
// Ownership is enforced by the moderation core (requireOwnership rule).
export async function submitExperienceForReviewAction(
  _prev: ExperienceActionState,
  formData: FormData,
): Promise<ExperienceActionState> {
  const user = await requireUser();
  const id = z.string().cuid().safeParse(formData.get("experienceId"));
  if (!id.success) return { ok: false, error: "Invalid request" };

  const experience = await experienceRepository.findById(id.data);
  if (!experience) return { ok: false, error: "Experience not found" };

  try {
    await transitionContent(
      { id: user.id, role: user.role },
      {
        contentType: ContentType.SENIOR_EXPERIENCE,
        contentId: id.data,
        to: ContentStatus.PENDING_REVIEW,
      },
      experience.authorId,
    );
  } catch {
    return { ok: false, error: "Could not submit for review." };
  }

  revalidatePath(`/experiences/${id.data}`);
  return { ok: true };
}

export async function toggleLikeAction(
  _prev: { liked: boolean; ok: boolean },
  formData: FormData,
): Promise<{ liked: boolean; ok: boolean; error?: string }> {
  const user = await requireUser();
  const id = z.string().cuid().safeParse(formData.get("experienceId"));
  if (!id.success) return { ok: false, liked: false, error: "Invalid request" };

  try {
    await enforceRateLimit("content", user.id);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { ok: false, liked: false, error: "Too many requests." };
    }
    throw error;
  }

  const { liked } = await toggleLike(user.id, id.data);
  revalidatePath(`/experiences/${id.data}`);
  return { ok: true, liked };
}

export async function toggleBookmarkAction(
  _prev: { bookmarked: boolean; ok: boolean },
  formData: FormData,
): Promise<{ bookmarked: boolean; ok: boolean; error?: string }> {
  const user = await requireUser();
  const id = z.string().cuid().safeParse(formData.get("experienceId"));
  if (!id.success) return { ok: false, bookmarked: false, error: "Invalid request" };

  const { bookmarked } = await toggleBookmark(user.id, id.data);
  return { ok: true, bookmarked };
}

export async function editExperienceAction(
  _prev: ExperienceActionState,
  formData: FormData,
): Promise<ExperienceActionState> {
  const user = await requireUser();
  const id = z.string().cuid().safeParse(formData.get("experienceId"));
  if (!id.success) return { ok: false, error: "Invalid request" };

  const parsed = experienceCreateSchema.safeParse({
    company: formData.get("company"),
    role: formData.get("role"),
    interviewRounds: formData.get("interviewRounds"),
    questionsAsked: formData.get("questionsAsked"),
    preparationStrategy: formData.get("preparationStrategy"),
    tips: formData.get("tips"),
    outcome: formData.get("outcome"),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    await updateOwnExperience(user.id, id.data, parsed.data);
  } catch (error) {
    if (error instanceof NotOwnerError) return { ok: false, error: "Not allowed." };
    if (error instanceof ExperienceNotFoundError)
      return { ok: false, error: "Experience not found" };
    throw error;
  }

  revalidatePath(`/experiences/${id.data}`);
  return { ok: true, experienceId: id.data };
}
