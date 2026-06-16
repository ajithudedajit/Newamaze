import {
  ContentStatus,
  type Note,
  type PYQ,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { DocumentKind } from "@/server/validation/document";

export type DocumentRecord = Note | PYQ;

export interface DocumentListFilters {
  branch?: string;
  year?: number;
  subject?: string;
  cursor?: string;
  limit: number;
}

// Delegates to the correct Prisma model based on the document kind, so Notes
// and PYQs share one repository while remaining distinct tables.
function model(kind: DocumentKind) {
  return kind === "note" ? prisma.note : prisma.pyq;
}

export const documentRepository = {
  async listPublished(
    kind: DocumentKind,
    filters: DocumentListFilters,
  ): Promise<{ items: DocumentRecord[]; nextCursor: string | null }> {
    const where: Prisma.NoteWhereInput = {
      status: ContentStatus.PUBLISHED,
      ...(filters.branch ? { branch: { equals: filters.branch, mode: "insensitive" } } : {}),
      ...(filters.year ? { year: filters.year } : {}),
      ...(filters.subject ? { subject: { contains: filters.subject, mode: "insensitive" } } : {}),
    };

    // The Note and PYQ delegates share an identical filter shape.
    const items = await (model(kind) as typeof prisma.note).findMany({
      where,
      orderBy: [{ uploadedAt: "desc" }, { id: "desc" }],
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

  findPublishedById(
    kind: DocumentKind,
    id: string,
  ): Promise<DocumentRecord | null> {
    return (model(kind) as typeof prisma.note).findFirst({
      where: { id, status: ContentStatus.PUBLISHED },
    });
  },

  create(
    kind: DocumentKind,
    data: Prisma.NoteUncheckedCreateInput,
    tx: Prisma.TransactionClient,
  ): Promise<DocumentRecord> {
    const delegate = kind === "note" ? tx.note : tx.pyq;
    return (delegate as typeof prisma.note).create({ data });
  },
};
