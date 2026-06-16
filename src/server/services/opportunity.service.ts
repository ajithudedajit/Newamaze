import { ContentStatus, Role, type Opportunity } from "@prisma/client";
import { opportunityRepository } from "@/server/repositories/opportunity.repository";
import { recordAuditLog } from "@/server/services/audit-log.service";
import { prisma } from "@/lib/prisma";
import type {
  OpportunityCreateInput,
  OpportunityQuery,
} from "@/server/validation/opportunity";

export interface OpportunityListResult {
  items: Opportunity[];
  nextCursor: string | null;
}

// Public, server-filtered listing. Only PUBLISHED content is ever returned.
export async function listOpportunities(
  query: OpportunityQuery,
): Promise<OpportunityListResult> {
  return opportunityRepository.listPublished({
    q: query.q,
    type: query.type,
    cursor: query.cursor,
    limit: query.limit,
  });
}

export async function getPublishedOpportunity(
  id: string,
): Promise<Opportunity | null> {
  return opportunityRepository.findPublishedById(id);
}

/**
 * Creates an opportunity. Content created by privileged users (MODERATOR+)
 * starts as DRAFT and follows the moderation workflow before publishing.
 * The write and its audit log are atomic.
 */
export async function createOpportunity(
  actorId: string,
  input: OpportunityCreateInput,
): Promise<Opportunity> {
  return prisma.$transaction(async (tx) => {
    const created = await opportunityRepository.create(
      {
        title: input.title,
        description: input.description,
        type: input.type,
        organization: input.organization,
        applyLink: input.applyLink,
        deadline: input.deadline,
        status: ContentStatus.DRAFT,
        createdById: actorId,
      },
      tx,
    );

    await recordAuditLog(
      {
        actorId,
        action: "OPPORTUNITY_CREATED",
        targetType: "Opportunity",
        targetId: created.id,
        metadata: { type: input.type, status: ContentStatus.DRAFT },
      },
      tx,
    );

    return created;
  });
}

// Roles permitted to create content. Enforced at the action layer via requireRole.
export const CONTENT_AUTHOR_MIN_ROLE: Role = Role.MODERATOR;
