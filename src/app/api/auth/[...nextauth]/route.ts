import { handlers } from "@/server/auth";

// NextAuth route handlers (Google OAuth callback, sign-in, sign-out, session).
export const { GET, POST } = handlers;
