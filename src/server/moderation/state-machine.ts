import { ContentStatus, Role } from "@prisma/client";

// Allowed transitions and the minimum role required to perform each.
// Workflow:
//   Student   : DRAFT -> PENDING_REVIEW (submit)
//   Moderator : PENDING_REVIEW -> APPROVED | REJECTED
//   Admin     : APPROVED -> PUBLISHED ; PUBLISHED -> ARCHIVED ; * -> ARCHIVED
export interface TransitionRule {
  from: ContentStatus;
  to: ContentStatus;
  minRole: Role;
  // When true the actor must own the content (used for student self-submit).
  requireOwnership?: boolean;
  // When true a reason is mandatory (rejection).
  requireReason?: boolean;
}

export const TRANSITIONS: readonly TransitionRule[] = [
  { from: ContentStatus.DRAFT, to: ContentStatus.PENDING_REVIEW, minRole: Role.STUDENT, requireOwnership: true },
  { from: ContentStatus.PENDING_REVIEW, to: ContentStatus.APPROVED, minRole: Role.MODERATOR },
  { from: ContentStatus.PENDING_REVIEW, to: ContentStatus.REJECTED, minRole: Role.MODERATOR, requireReason: true },
  { from: ContentStatus.REJECTED, to: ContentStatus.PENDING_REVIEW, minRole: Role.STUDENT, requireOwnership: true },
  { from: ContentStatus.APPROVED, to: ContentStatus.PUBLISHED, minRole: Role.ADMIN },
  { from: ContentStatus.APPROVED, to: ContentStatus.REJECTED, minRole: Role.ADMIN, requireReason: true },
  { from: ContentStatus.PUBLISHED, to: ContentStatus.ARCHIVED, minRole: Role.ADMIN },
  { from: ContentStatus.APPROVED, to: ContentStatus.ARCHIVED, minRole: Role.ADMIN },
  { from: ContentStatus.REJECTED, to: ContentStatus.ARCHIVED, minRole: Role.ADMIN },
];

export function findTransition(
  from: ContentStatus,
  to: ContentStatus,
): TransitionRule | undefined {
  return TRANSITIONS.find((t) => t.from === from && t.to === to);
}
