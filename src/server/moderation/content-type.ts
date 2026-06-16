import { ContentType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ContentStatus, Prisma } from "@prisma/client";

// Minimal shape every moderatable record exposes to the moderation core.
export interface ModeratableRecord {
  id: string;
  status: ContentStatus;
}

// An adapter teaches the generic moderation core how to read/update the status
// of a specific content type. Adding a new content type = adding one adapter,
// with zero changes to the moderation service itself.
export interface ContentTypeAdapter {
  readonly type: ContentType;
  findById(
    id: string,
    tx: Prisma.TransactionClient,
  ): Promise<ModeratableRecord | null>;
  updateStatus(
    id: string,
    status: ContentStatus,
    tx: Prisma.TransactionClient,
  ): Promise<void>;
  // Human-readable title used for publish notifications. Optional: types that
  // do not broadcast on publish (e.g. opportunities) may omit it.
  getTitle?(id: string): Promise<string | null>;
}

const opportunityAdapter: ContentTypeAdapter = {
  type: ContentType.OPPORTUNITY,
  async findById(id, tx) {
    return tx.opportunity.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
  },
  async updateStatus(id, status, tx) {
    await tx.opportunity.update({ where: { id }, data: { status } });
  },
};

const noteAdapter: ContentTypeAdapter = {
  type: ContentType.NOTE,
  async findById(id, tx) {
    return tx.note.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
  },
  async updateStatus(id, status, tx) {
    await tx.note.update({ where: { id }, data: { status } });
  },
  async getTitle(id) {
    const row = await prisma.note.findUnique({
      where: { id },
      select: { title: true },
    });
    return row?.title ?? null;
  },
};

const pyqAdapter: ContentTypeAdapter = {
  type: ContentType.PYQ,
  async findById(id, tx) {
    return tx.pYQ.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
  },
  async updateStatus(id, status, tx) {
    await tx.pYQ.update({ where: { id }, data: { status } });
  },
  async getTitle(id) {
    const row = await prisma.pYQ.findUnique({
      where: { id },
      select: { title: true },
    });
    return row?.title ?? null;
  },
};

const seniorExperienceAdapter: ContentTypeAdapter = {
  type: ContentType.SENIOR_EXPERIENCE,
  async findById(id, tx) {
    return tx.seniorExperience.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
  },
  async updateStatus(id, status, tx) {
    await tx.seniorExperience.update({ where: { id }, data: { status } });
  },
  async getTitle(id) {
    const row = await prisma.seniorExperience.findUnique({
      where: { id },
      select: { company: true, role: true },
    });
    return row ? `${row.role} @ ${row.company}` : null;
  },
};

// Registry of adapters. Future content types register here only.
const ADAPTERS: Partial<Record<ContentType, ContentTypeAdapter>> = {
  [ContentType.OPPORTUNITY]: opportunityAdapter,
  [ContentType.NOTE]: noteAdapter,
  [ContentType.PYQ]: pyqAdapter,
  [ContentType.SENIOR_EXPERIENCE]: seniorExperienceAdapter,
};

export class UnsupportedContentTypeError extends Error {
  constructor(type: ContentType) {
    super(`No moderation adapter registered for content type: ${type}`);
    this.name = "UnsupportedContentTypeError";
  }
}

export function getAdapterOrThrow(type: ContentType): ContentTypeAdapter {
  const adapter = ADAPTERS[type];
  if (!adapter) {
    throw new UnsupportedContentTypeError(type);
  }
  return adapter;
}

export { prisma };
