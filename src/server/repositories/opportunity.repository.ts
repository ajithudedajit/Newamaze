import {
  ContentStatus,
  type Opportunity,
  type OpportunityType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface OpportunityListFilters {
  q?: string;
  type?: OpportunityType;
  cursor?: string;
  limit: number;
}

// Data-access for opportunities. Public reads are constrained to PUBLISHED.
export const opportunityRepository = {
  // Keyset pagination on (createdAt desc, id desc). Fetches limit + 1 to detect
  // a next page without a separate count query.
  async listPublished(
    filters: OpportunityListFilters,
  ): Promise<{ items: Opportunity[]; nextCursor: string | null }> {
    const where: Prisma.OpportunityWhereInput = {
      status: ContentStatus.PUBLISHED,
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.q
        ? {
            OR: [
              { title: { contains: filters.q, mode: "insensitive" } },
              { organization: { contains: filters.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const items = await prisma.opportunity.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: filters.limit + 1,
      ...(filters.cursor
        ? { cursor: { id: filters.cursor }, skip: 1 }
        : {}),
    });

    let nextCursor: string | null = null;
    if (items.length > filters.limit) {
      const next = items.pop();
      nextCursor = next?.id ?? null;
    }

    return { items, nextCursor };
  },

  findPublishedById(id: string): Promise<Opportunity | null> {
    return prisma.opportunity.findFirst({
      where: { id, status: ContentStatus.PUBLISHED },
    });
  },

  create(
    data: Prisma.OpportunityUncheckedCreateInput,
    tx: Prisma.TransactionClient = prisma,
  ): Promise<Opportunity> {
    return tx.opportunity.create({ data });
  },
};
