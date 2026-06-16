import { Role } from "@prisma/client";

// Pure, dependency-free role helpers. Safe to import from both client and
// server code (no server-only imports here).

// Role hierarchy: higher numbers strictly include the privileges of lower ones.
export const ROLE_RANK: Record<Role, number> = {
  [Role.STUDENT]: 0,
  [Role.MODERATOR]: 1,
  [Role.ADMIN]: 2,
  [Role.SUPERADMIN]: 3,
};

/** True when `role` meets or exceeds `required` in the hierarchy. */
export function hasRole(role: Role, required: Role): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[required];
}
