import { Role } from "@prisma/client";
import type { Session } from "next-auth";
import { requireUser } from "@/server/auth/session";
import { hasRole } from "@/lib/roles";

// Re-export the pure helpers so existing server-side imports keep working.
export { hasRole, ROLE_RANK } from "@/lib/roles";

export class ForbiddenError extends Error {
  constructor(message = "Insufficient permissions") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/**
 * Authorizes the current user against a minimum role and returns the user.
 * Throws UnauthorizedError if unauthenticated, ForbiddenError if under-privileged.
 */
export async function requireRole(required: Role): Promise<Session["user"]> {
  const user = await requireUser();
  if (!hasRole(user.role, required)) {
    throw new ForbiddenError();
  }
  return user;
}
