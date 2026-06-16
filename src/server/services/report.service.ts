import {
  ContentType,
  ReportStatus,
  Role,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/server/services/audit-log.service";
import type { ReportCreateInput } from "@/server/validation/report";

export class DuplicateReportError extends Error {
  constructor() {
    super("You have already reported this content");
    this.name = "DuplicateReportError";
  }
}

// Roles allowed to view/resolve reports.
export const REPORT_REVIEWER_MIN_ROLE: Role = Role.MODERATOR;

/**
 * Files a report against any content type. One report per (content, reporter)
 * is enforced by a unique constraint. For SeniorExperience we also keep a
 * denormalised reportsCount for cheap surfacing in the queue. The whole thing
 * is atomic and audited.
 */
export async function fileReport(
  reporterId: string,
  input: ReportCreateInput,
): Promise<void> {
  const contentType = input.contentType as ContentType;

  const existing = await prisma.contentReport.findUnique({
    where: {
      contentType_contentId_reporterId: {
        contentType,
        contentId: input.contentId,
        reporterId,
      },
    },
    select: { id: true },
  });
  if (existing) {
    throw new DuplicateReportError();
  }

  await prisma.$transaction(async (tx) => {
    const report = await tx.contentReport.create({
      data: {
        contentType,
        contentId: input.contentId,
        reporterId,
        reason: input.reason,
        details: input.details,
      },
    });

    if (contentType === ContentType.SENIOR_EXPERIENCE) {
      await tx.seniorExperience.update({
        where: { id: input.contentId },
        data: { reportsCount: { increment: 1 } },
      });
    }

    await recordAuditLog(
      {
        actorId: reporterId,
        action: "CONTENT_REPORTED",
        targetType: contentType,
        targetId: input.contentId,
        metadata: { reason: input.reason, reportId: report.id },
      },
      tx,
    );
  });
}

export function listOpenReports(limit = 50, cursor?: string) {
  return prisma.contentReport.findMany({
    where: { status: ReportStatus.OPEN },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: {
      reporter: { select: { id: true, name: true, email: true } },
    },
  });
}

/** Resolves or dismisses a report. Audited. */
export async function resolveReport(
  actorId: string,
  reportId: string,
  status: ReportStatus.RESOLVED | ReportStatus.DISMISSED,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const report = await tx.contentReport.update({
      where: { id: reportId },
      data: { status, resolvedById: actorId, resolvedAt: new Date() },
    });

    await recordAuditLog(
      {
        actorId,
        action: status === ReportStatus.RESOLVED ? "REPORT_RESOLVED" : "REPORT_DISMISSED",
        targetType: report.contentType,
        targetId: report.contentId,
        metadata: { reportId },
      },
      tx,
    );
  });
}
