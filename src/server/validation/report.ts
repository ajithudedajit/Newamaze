import { ContentType, ReportReason } from "@prisma/client";
import { z } from "zod";

// Only content types that users can report from the UI today. Restricting the
// enum here (rather than allowing every ContentType) prevents reports against
// internal/reserved types.
export const REPORTABLE_CONTENT_TYPES = [
  ContentType.OPPORTUNITY,
  ContentType.NOTE,
  ContentType.PYQ,
  ContentType.SENIOR_EXPERIENCE,
] as const;

export const reportCreateSchema = z.object({
  contentType: z.enum(
    REPORTABLE_CONTENT_TYPES as unknown as [string, ...string[]],
  ),
  contentId: z.string().cuid(),
  reason: z.nativeEnum(ReportReason),
  details: z.string().trim().max(2000).optional(),
});

export type ReportCreateInput = z.infer<typeof reportCreateSchema>;
