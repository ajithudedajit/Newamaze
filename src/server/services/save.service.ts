import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { savedOpportunityRepository } from "@/server/repositories/saved-opportunity.repository";

export class OpportunityNotFoundError extends Error {
  constructor() {
    super("Opportunity not found");
    this.name = "OpportunityNotFoundError";
  }
}

async function assertPublished(opportunityId: string): Promise<void> {
  const exists = await prisma.opportunity.findFirst({
    where: { id: opportunityId, status: ContentStatus.PUBLISHED },
    select: { id: true },
  });
  if (!exists) {
    throw new OpportunityNotFoundError();
  }
}

/**
 * Saves an opportunity for the user. Idempotent (upsert). The userId always
 * comes from the session, never the client payload.
 */
export async function saveOpportunity(
  userId: string,
  opportunityId: string,
): Promise<void> {
  await assertPublished(opportunityId);
  await savedOpportunityRepository.save(userId, opportunityId);
}

/** Removes a saved opportunity for the user. Idempotent. */
export async function unsaveOpportunity(
  userId: string,
  opportunityId: string,
): Promise<void> {
  await savedOpportunityRepository.remove(userId, opportunityId);
}

export function isSaved(
  userId: string,
  opportunityId: string,
): Promise<boolean> {
  return savedOpportunityRepository.exists(userId, opportunityId);
}
