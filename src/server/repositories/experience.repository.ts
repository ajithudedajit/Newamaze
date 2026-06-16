import {
  ContentStatus,
  type Prisma,
  type SeniorExperience,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const experienceRepository = {
  async listPublished(filters: {
    q?: string;
    cursor?: string;
    limit: number;
  }): Promise<{ items: SeniorExperience[]; nextCursor: string | null }> {
    const where: Prisma.SeniorExperienceWhereInput = {
      status: ContentStatus.PUBLISHED,
      ...(filters.q
        ? {
            OR: [
              { company: { contains: filters.q, mode: "insensitive" } },
              { role: { contains: filters.q, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const items = await prisma.seniorExperience.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: filters.limit + 1,
      ...(filters.cursor ? { cursor: { id: filters.cursor }, skip: 1 } : {}),
    });

    let nextCursor: string | null = null;
    if (items.length > filters.limit) {
      const next = items.pop();
      nextCursor = next?.id ?? null;
    }
    return { items, nextCursor };
  },

  findById(id: string): Promise<SeniorExperience | null> {
    return prisma.seniorExperience.findUnique({ where: { id } });
  },

  findPublishedById(id: string): Promise<SeniorExperience | null> {
    return prisma.seniorExperience.findFirst({
      where: { id, status: ContentStatus.PUBLISHED },
    });
  },

  create(
    data: Prisma.SeniorExperienceUncheckedCreateInput,
    tx: Prisma.TransactionClient = prisma,
  ): Promise<SeniorExperience> {
    return tx.seniorExperience.create({ data });
  },

  update(
    id: string,
    data: Prisma.SeniorExperienceUncheckedUpdateInput,
    tx: Prisma.TransactionClient = prisma,
  ): Promise<SeniorExperience> {
    return tx.seniorExperience.update({ where: { id }, data });
  },
};
