import {
  ContentStatus,
  ContentType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface QueueItem {
  contentType: ContentType;
  contentId: string;
  title: string;
  status: ContentStatus;
  authorLabel: string;
  createdAt: Date;
}

// Repository for the shared moderation review queue and status history. Works
// across all content types via the ContentType discriminator. The queue is
// composed from each content table's current status (the source of truth),
// keeping reads simple and correct.
export const moderationRepository = {
  async pendingOpportunities(): Promise<QueueItem[]> {
    const rows = await prisma.opportunity.findMany({
      where: { status: { in: [ContentStatus.PENDING_REVIEW, ContentStatus.APPROVED] } },
      orderBy: { createdAt: "asc" },
      select: { id: true, title: true, status: true, createdAt: true, createdBy: { select: { email: true } } },
      take: 100,
    });
    return rows.map((r) => ({
      contentType: ContentType.OPPORTUNITY,
      contentId: r.id,
      title: r.title,
      status: r.status,
      authorLabel: r.createdBy.email,
      createdAt: r.createdAt,
    }));
  },

  async pendingNotes(): Promise<QueueItem[]> {
    const rows = await prisma.note.findMany({
      where: { status: { in: [ContentStatus.PENDING_REVIEW, ContentStatus.APPROVED] } },
      orderBy: { uploadedAt: "asc" },
      select: { id: true, title: true, status: true, uploadedAt: true, uploadedBy: { select: { email: true } } },
      take: 100,
    });
    return rows.map((r) => ({
      contentType: ContentType.NOTE,
      contentId: r.id,
      title: r.title,
      status: r.status,
      authorLabel: r.uploadedBy.email,
      createdAt: r.uploadedAt,
    }));
  },

  async pendingPyqs(): Promise<QueueItem[]> {
    const rows = await prisma.pYQ.findMany({
      where: { status: { in: [ContentStatus.PENDING_REVIEW, ContentStatus.APPROVED] } },
      orderBy: { uploadedAt: "asc" },
      select: { id: true, title: true, status: true, uploadedAt: true, uploadedBy: { select: { email: true } } },
      take: 100,
    });
    return rows.map((r) => ({
      contentType: ContentType.PYQ,
      contentId: r.id,
      title: r.title,
      status: r.status,
      authorLabel: r.uploadedBy.email,
      createdAt: r.uploadedAt,
    }));
  },

  async pendingExperiences(): Promise<QueueItem[]> {
    const rows = await prisma.seniorExperience.findMany({
      where: { status: { in: [ContentStatus.PENDING_REVIEW, ContentStatus.APPROVED] } },
      orderBy: { createdAt: "asc" },
      select: { id: true, company: true, role: true, status: true, createdAt: true, author: { select: { email: true } } },
      take: 100,
    });
    return rows.map((r) => ({
      contentType: ContentType.SENIOR_EXPERIENCE,
      contentId: r.id,
      title: `${r.role} @ ${r.company}`,
      status: r.status,
      authorLabel: r.author.email,
      createdAt: r.createdAt,
    }));
  },

  recordHistory(
    data: {
      contentType: ContentType;
      contentId: string;
      actorId: string;
      previousStatus: ContentStatus;
      newStatus: ContentStatus;
      reason?: string;
    },
    tx: Prisma.TransactionClient,
  ) {
    return tx.contentStatusHistory.create({ data });
  },

  history(contentType: ContentType, contentId: string) {
    return prisma.contentStatusHistory.findMany({
      where: { contentType, contentId },
      orderBy: { createdAt: "desc" },
      include: { actor: { select: { id: true, name: true, email: true } } },
    });
  },
};
