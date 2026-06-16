import { ContentStatus, ContentType, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasRole } from "@/server/auth/rbac";
import { recordAuditLog } from "@/server/services/audit-log.service";
import { getAdapterOrThrow } from "@/server/moderation/content-type";
import { moderationRepository } from "@/server/moderation/moderation.repository";
import { findTransition } from "@/server/moderation/state-machine";
import { onContentPublished } from "@/server/notifications/trigger.service";

export class ContentNotFoundError extends Error {
  constructor() {
    super("Content not found");
    this.name = "ContentNotFoundError";
  }
}

export class InvalidTransitionError extends Error {
  constructor(from: ContentStatus, to: ContentStatus) {
    super(`Invalid status transition: ${from} -> ${to}`);
    this.name = "InvalidTransitionError";
  }
}

export class ModerationForbiddenError extends Error {
  constructor(message = "Insufficient permissions for this transition") {
    super(message);
    this.name = "ModerationForbiddenError";
  }
}

export class ReasonRequiredError extends Error {
  constructor() {
    super("A reason is required for this action");
    this.name = "ReasonRequiredError";
  }
}

export interface Actor {
  id: string;
  role: Role;
}

export interface TransitionParams {
  contentType: ContentType;
  contentId: string;
  to: ContentStatus;
  reason?: string;
}

/**
 * Generic moderation transition. Validates the transition against the shared
 * state machine, enforces role + ownership + reason rules, then atomically:
 *   1. updates the content status,
 *   2. appends a ContentStatusHistory row,
 *   3. writes an AuditLog entry (with previous/new status).
 *
 * Works for every registered content type; new types need only an adapter.
 */
export async function transitionContent(
  actor: Actor,
  params: TransitionParams,
  ownerId?: string,
): Promise<ContentStatus> {
  const adapter = getAdapterOrThrow(params.contentType);

  const newStatus = await prisma.$transaction(async (tx) => {
    const record = await adapter.findById(params.contentId, tx);
    if (!record) {
      throw new ContentNotFoundError();
    }

    const rule = findTransition(record.status, params.to);
    if (!rule) {
      throw new InvalidTransitionError(record.status, params.to);
    }

    if (!hasRole(actor.role, rule.minRole)) {
      throw new ModerationForbiddenError();
    }

    if (rule.requireOwnership && ownerId && ownerId !== actor.id) {
      throw new ModerationForbiddenError("You can only submit your own content");
    }

    if (rule.requireReason && !params.reason?.trim()) {
      throw new ReasonRequiredError();
    }

    await adapter.updateStatus(params.contentId, params.to, tx);

    await moderationRepository.recordHistory(
      {
        contentType: params.contentType,
        contentId: params.contentId,
        actorId: actor.id,
        previousStatus: record.status,
        newStatus: params.to,
        reason: params.reason?.trim() || undefined,
      },
      tx,
    );

    await recordAuditLog(
      {
        actorId: actor.id,
        action: `CONTENT_${params.to}`,
        targetType: params.contentType,
        targetId: params.contentId,
        previousStatus: record.status,
        newStatus: params.to,
        metadata: params.reason ? { reason: params.reason.trim() } : undefined,
      },
      tx,
    );

    return params.to;
  });

  // Post-commit side effect: broadcast a publish notification. Enqueuing must
  // not run inside the DB transaction. Failures here do not roll back the
  // already-committed transition; the fan-out job is idempotent via dedupe key.
  if (newStatus === ContentStatus.PUBLISHED && adapter.getTitle) {
    const title = await adapter.getTitle(params.contentId);
    if (title) {
      await onContentPublished(params.contentType, params.contentId, title);
    }
  }

  return newStatus;
}

export function getContentHistory(
  contentType: ContentType,
  contentId: string,
) {
  return moderationRepository.history(contentType, contentId);
}
