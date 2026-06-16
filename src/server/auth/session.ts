import type { Session } from "next-auth";
import { auth } from "@/server/auth";

/**
 * Returns the current session or null. Use in places where an unauthenticated
 * caller is acceptable.
 */
export async function getSession(): Promise<Session | null> {
  return auth();
}

export class UnauthorizedError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/**
 * Returns the session user, throwing if the caller is not authenticated.
 * Use at the top of every protected server action / service entry point.
 */
export async function requireUser(): Promise<Session["user"]> {
  const session = await auth();
  if (!session?.user?.id) {
    throw new UnauthorizedError();
  }
  return session.user;
}
