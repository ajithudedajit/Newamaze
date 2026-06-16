import type { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface AuditLogInput {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  previousStatus?: ContentStatus;
  newStatus?: ContentStatus;
  metadata?: Prisma.InputJsonValue;
}

/**
 * Persists an immutable audit record. Every moderation and admin action must
 * call this. Accepts an optional transaction client so the log can be written
 * atomically with the action it describes. Records the previous and new status
 * for moderation transitions.
 */
export async function recordAuditLog(
  input: AuditLogInput,
  tx: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      previousStatus: input.previousStatus,
      newStatus: input.newStatus,
      metadata: input.metadata,
    },
  });
}
