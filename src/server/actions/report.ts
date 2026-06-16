"use server";

import { ContentType, ReportReason } from "@prisma/client";
import { requireUser } from "@/server/auth/session";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import {
  DuplicateReportError,
  fileReport,
} from "@/server/services/report.service";
import { reportCreateSchema } from "@/server/validation/report";

export interface ReportActionState {
  ok: boolean;
  error?: string;
}

// Files a report against any reportable content type. Auth-guarded, rate
// limited (content bucket), deduplicated, and audited by the service.
export async function fileReportAction(
  _prev: ReportActionState,
  formData: FormData,
): Promise<ReportActionState> {
  const user = await requireUser();

  const parsed = reportCreateSchema.safeParse({
    contentType: formData.get("contentType"),
    contentId: formData.get("contentId"),
    reason: formData.get("reason"),
    details: formData.get("details") || undefined,
  });
  if (!parsed.success) {
    return { ok: false, error: "Invalid report." };
  }

  try {
    await enforceRateLimit("content", user.id);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { ok: false, error: "Too many reports. Please slow down." };
    }
    throw error;
  }

  try {
    await fileReport(user.id, {
      contentType: parsed.data.contentType as ContentType,
      contentId: parsed.data.contentId,
      reason: parsed.data.reason as ReportReason,
      details: parsed.data.details,
    });
  } catch (error) {
    if (error instanceof DuplicateReportError) {
      return { ok: false, error: "You have already reported this content." };
    }
    throw error;
  }

  return { ok: true };
}
