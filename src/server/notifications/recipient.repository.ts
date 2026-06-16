import { prisma } from "@/lib/prisma";

export interface RecipientPage {
  recipients: { id: string; email: string }[];
  nextCursor: string | null;
}

/**
 * Streams users one keyset page at a time for notification fan-out. Keyset
 * pagination over the primary key keeps each page cheap regardless of table
 * size, so fan-out scales from 100 to 100k+ users unchanged.
 */
export async function streamRecipients(
  pageSize: number,
  cursor: string | null,
): Promise<RecipientPage> {
  const rows = await prisma.user.findMany({
    orderBy: { id: "asc" },
    take: pageSize + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    select: { id: true, email: true },
  });

  let nextCursor: string | null = null;
  if (rows.length > pageSize) {
    const next = rows.pop();
    nextCursor = next?.id ?? null;
  }
  return { recipients: rows, nextCursor };
}
