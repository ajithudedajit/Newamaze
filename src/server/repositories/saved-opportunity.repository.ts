import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Data-access for the save feature. All queries are scoped by userId.
export const savedOpportunityRepository = {
  exists(userId: string, opportunityId: string): Promise<boolean> {
    return prisma.savedOpportunity
      .findUnique({
        where: { userId_opportunityId: { userId, opportunityId } },
        select: { id: true },
      })
      .then((row) => row !== null);
  },

  save(
    userId: string,
    opportunityId: string,
    tx: Prisma.TransactionClient = prisma,
  ) {
    return tx.savedOpportunity.upsert({
      where: { userId_opportunityId: { userId, opportunityId } },
      update: {},
      create: { userId, opportunityId },
    });
  },

  remove(
    userId: string,
    opportunityId: string,
    tx: Prisma.TransactionClient = prisma,
  ) {
    return tx.savedOpportunity.deleteMany({
      where: { userId, opportunityId },
    });
  },

  listSavedIds(userId: string, opportunityIds: string[]): Promise<Set<string>> {
    if (opportunityIds.length === 0) return Promise.resolve(new Set());
    return prisma.savedOpportunity
      .findMany({
        where: { userId, opportunityId: { in: opportunityIds } },
        select: { opportunityId: true },
      })
      .then((rows) => new Set(rows.map((r) => r.opportunityId)));
  },
};
