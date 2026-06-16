import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/cloudinary";
import {
  documentRepository,
  type DocumentRecord,
} from "@/server/repositories/document.repository";
import { recordAuditLog } from "@/server/services/audit-log.service";
import type {
  DocumentCreateInput,
  DocumentKind,
  DocumentQuery,
} from "@/server/validation/document";

export interface DocumentListResult {
  items: DocumentRecord[];
  nextCursor: string | null;
}

export class InvalidUploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidUploadError";
  }
}

export async function listDocuments(
  kind: DocumentKind,
  query: DocumentQuery,
): Promise<DocumentListResult> {
  return documentRepository.listPublished(kind, {
    branch: query.branch,
    year: query.year,
    subject: query.subject,
    cursor: query.cursor,
    limit: query.limit,
  });
}

export function getPublishedDocument(
  kind: DocumentKind,
  id: string,
): Promise<DocumentRecord | null> {
  return documentRepository.findPublishedById(kind, id);
}

/**
 * Persists an uploaded document. Re-validates the file constraints server-side
 * (defence in depth: the client already passed them at signing time) and writes
 * the record + audit log atomically. New documents start as DRAFT and enter the
 * moderation workflow before being published.
 */
export async function createDocument(
  kind: DocumentKind,
  actorId: string,
  input: DocumentCreateInput,
): Promise<DocumentRecord> {
  if (!ALLOWED_MIME_TYPES.includes(input.mimeType)) {
    throw new InvalidUploadError("Only PDF files are allowed");
  }
  if (input.fileSize > MAX_FILE_SIZE_BYTES) {
    throw new InvalidUploadError("File exceeds the 10MB limit");
  }

  return prisma.$transaction(async (tx) => {
    const created = await documentRepository.create(
      kind,
      {
        title: input.title,
        branch: input.branch,
        year: input.year,
        subject: input.subject,
        pdfUrl: input.pdfUrl,
        pdfPublicId: input.pdfPublicId,
        fileSize: input.fileSize,
        mimeType: input.mimeType,
        status: ContentStatus.DRAFT,
        uploadedById: actorId,
      },
      tx,
    );

    await recordAuditLog(
      {
        actorId,
        action: kind === "note" ? "NOTE_UPLOADED" : "PYQ_UPLOADED",
        targetType: kind === "note" ? "Note" : "PYQ",
        targetId: created.id,
        metadata: {
          branch: input.branch,
          year: input.year,
          subject: input.subject,
          fileSize: input.fileSize,
        },
      },
      tx,
    );

    return created;
  });
}
