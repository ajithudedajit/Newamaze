import { ContentStatus, type SeniorExperience } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { experienceRepository } from "@/server/repositories/experience.repository";
import { recordAuditLog } from "@/server/services/audit-log.service";
import type {
  ExperienceCreateInput,
  ExperienceQuery,
} from "@/server/validation/experience";

export class ExperienceNotFoundError extends Error {
  constructor() {
    super("Experience not found");
    this.name = "ExperienceNotFoundError";
  }
}

export class NotOwnerError extends Error {
  constructor() {
    super("You can only edit your own experience");
    this.name = "NotOwnerError";
  }
}

export async function listExperiences(query: ExperienceQuery) {
  return experienceRepository.listPublished({
    q: query.q,
    cursor: query.cursor,
    limit: query.limit,
  });
}

export function getPublishedExperience(id: string) {
  return experienceRepository.findPublishedById(id);
}

export function getOwnedExperience(id: string) {
  return experienceRepository.findById(id);
}

/** Creates a senior experience as DRAFT, audited. */
export async function createExperience(
  authorId: string,
  input: ExperienceCreateInput,
): Promise<SeniorExperience> {
  return prisma.$transaction(async (tx) => {
    const created = await experienceRepository.create(
      {
        ...input,
        status: ContentStatus.DRAFT,
        authorId,
      },
      tx,
    );
    await recordAuditLog(
      {
        actorId: authorId,
        action: "EXPERIENCE_CREATED",
        targetType: "SENIOR_EXPERIENCE",
        targetId: created.id,
        newStatus: ContentStatus.DRAFT,
      },
      tx,
    );
    return created;
  });
}

/**
 * Edits the author's own experience. Editing published/approved content resets
 * it to DRAFT so the change re-enters moderation (prevents bypassing review).
 */
export async function updateOwnExperience(
  actorId: string,
  experienceId: string,
  input: ExperienceCreateInput,
): Promise<SeniorExperience> {
  const existing = await experienceRepository.findById(experienceId);
  if (!existing) throw new ExperienceNotFoundError();
  if (existing.authorId !== actorId) throw new NotOwnerError();

  return prisma.$transaction(async (tx) => {
    const updated = await experienceRepository.update(
      experienceId,
      { ...input, status: ContentStatus.DRAFT },
      tx,
    );
    await recordAuditLog(
      {
        actorId,
        action: "EXPERIENCE_EDITED",
        targetType: "SENIOR_EXPERIENCE",
        targetId: experienceId,
        previousStatus: existing.status,
        newStatus: ContentStatus.DRAFT,
      },
      tx,
    );
    return updated;
  });
}

/** Toggles a like for the user. Idempotent; maintains likesCount atomically. */
export async function toggleLike(
  userId: string,
  experienceId: string,
): Promise<{ liked: boolean }> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.experienceLike.findUnique({
      where: { userId_experienceId: { userId, experienceId } },
      select: { id: true },
    });
    if (existing) {
      await tx.experienceLike.delete({ where: { id: existing.id } });
      await tx.seniorExperience.update({
        where: { id: experienceId },
        data: { likesCount: { decrement: 1 } },
      });
      return { liked: false };
    }
    await tx.experienceLike.create({ data: { userId, experienceId } });
    await tx.seniorExperience.update({
      where: { id: experienceId },
      data: { likesCount: { increment: 1 } },
    });
    return { liked: true };
  });
}

/** Toggles a bookmark for the user. Idempotent. */
export async function toggleBookmark(
  userId: string,
  experienceId: string,
): Promise<{ bookmarked: boolean }> {
  const existing = await prisma.experienceBookmark.findUnique({
    where: { userId_experienceId: { userId, experienceId } },
    select: { id: true },
  });
  if (existing) {
    await prisma.experienceBookmark.delete({ where: { id: existing.id } });
    return { bookmarked: false };
  }
  await prisma.experienceBookmark.create({ data: { userId, experienceId } });
  return { bookmarked: true };
}
