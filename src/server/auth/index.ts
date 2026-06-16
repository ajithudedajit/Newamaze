import NextAuth from "next-auth";
import { authConfig } from "@/server/auth/config";

// Single NextAuth instance used across the app (handlers, server actions,
// server components, and middleware). `unstable_update` lets server actions
// refresh the JWT (e.g. after onboarding flips the `onboarded` flag).
export const {
  handlers,
  auth,
  signIn,
  signOut,
  unstable_update,
} = NextAuth(authConfig);
