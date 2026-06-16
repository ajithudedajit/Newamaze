import { z } from "zod";
import {
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/cloudinary";

export const DOCUMENT_KINDS = ["note", "pyq"] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

// Shared metadata schema for both Notes and PYQs.
export const documentCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  branch: z.string().trim().min(2).max(80),
  year: z.coerce.number().int().min(1).max(5),
  subject: z.string().trim().min(2).max(120),
  pdfUrl: z.string().trim().url().max(2048),
  pdfPublicId: z.string().trim().min(1).max(255),
  fileSize: z
    .coerce.number()
    .int()
    .positive()
    .max(MAX_FILE_SIZE_BYTES, "File exceeds the 10MB limit"),
  mimeType: z.enum(ALLOWED_MIME_TYPES, {
    errorMap: () => ({ message: "Only PDF files are allowed" }),
  }),
});

export type DocumentCreateInput = z.infer<typeof documentCreateSchema>;

// Query schema for listing documents.
export const documentQuerySchema = z.object({
  branch: z.string().trim().max(80).optional(),
  year: z.coerce.number().int().min(1).max(5).optional(),
  subject: z.string().trim().max(120).optional(),
  cursor: z.string().cuid().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type DocumentQuery = z.infer<typeof documentQuerySchema>;

// Validates the upload signing request body (the file metadata the client
// intends to upload) before issuing signed params.
export const uploadSignRequestSchema = z.object({
  mimeType: z.enum(ALLOWED_MIME_TYPES, {
    errorMap: () => ({ message: "Only PDF files are allowed" }),
  }),
  fileSize: z.coerce.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});
