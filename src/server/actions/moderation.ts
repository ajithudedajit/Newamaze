"use server";

import { revalidatePath } from "next/cache";
import { ContentStatus, ContentType, ReportStatus } from "@prisma/client";
import { requireRole } from "@/server/auth/rbac";
import { Role } from "@prisma/client";
import {
  transitionContent,
  InvalidTransitionError,
  ModerationForbiddenError,
  ReasonRequiredError,
} from "@/server/moderation/moderation.service";
import { resolveReport } from "@/server/services/report.service";
import { z } from "zod";

export interface ModerationActionState {
  ok: boolean;
  error?: string;
}

const moderateSchema = z.object({
  contentType: z.nativeEnum(ContentType),
  contentId: z.string().cuid(),
  to: z.nativeEnum(ContentStatus),
  reason: z.string().trim().max(2000).optional(),
});

// Performs a moderation transition through the shared core. RBAC is enforced
// both here (MODERATOR+ may reach the dashboard) and inside the core per the
// specific transition's minimum role.
export async function moderateAction(
  _prev: ModerationActionState,
  formData: FormData,
): Promise<ModerationActionState> {
  const actor = await requireRole(Role.MODERATOR);

  const parsed = moderateSchema.safeParse({
    contentType: formData.get("contentType"),
    contentId: formData.get("contentId"),
    to: formData.get("to"),
    reason: formData.get("reason") || undefined,
  });
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  try {
    await transitionContent(
      { id: actor.id, role: actor.role },
      {
        contentType: parsed.data.contentType,
        contentId: parsed.data.contentId,
        to: parsed.data.to,
        reason: parsed.data.reason,
      },
    );
  } catch (error) {
    if (error instanceof ReasonRequiredError)
      return { ok: false, error: "A reason is required to reject content." };
    if (error instanceof ModerationForbiddenError)
      return { ok: false, error: "You are not permitted to perform this action." };
    if (error instanceof InvalidTransitionError)
      return { ok: false, error: "That status change is not allowed." };
    throw error;
  }

  revalidatePath("/admin/moderation");
  return { ok: true };
}

const resolveSchema = z.object({
  reportId: z.string().cuid(),
  status: z.enum([ReportStatus.RESOLVED, ReportStatus.DISMISSED]),
});

export async function resolveReportAction(
  _prev: ModerationActionState,
  formData: FormData,
): Promise<ModerationActionState> {
  const actor = await requireRole(Role.MODERATOR);

  const parsed = resolveSchema.safeParse({
    reportId: formData.get("reportId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { ok: false, error: "Invalid request" };

  await resolveReport(actor.id, parsed.data.reportId, parsed.data.status);
  revalidatePath("/admin/moderation");
  return { ok: true };
}
