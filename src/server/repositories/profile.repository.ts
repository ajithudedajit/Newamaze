import type { Prisma, Profile } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Data-access layer for Profile. The only place Prisma is touched for profiles.
export const profileRepository = {
  findByUserId(userId: string): Promise<Profile | null> {
    return prisma.profile.findUnique({ where: { userId } });
  },

  create(
    data: Prisma.ProfileUncheckedCreateInput,
    tx: Prisma.TransactionClient = prisma,
  ): Promise<Profile> {
    return tx.profile.create({ data });
  },
};
