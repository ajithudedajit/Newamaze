import { PrismaAdapter } from "@auth/prisma-adapter";
import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import { prisma } from "@/lib/prisma";

// Central NextAuth (Auth.js v5) configuration.
//
// Session strategy is JWT so that edge middleware can authorize requests
// without a database round-trip. The token carries the user id, role (RBAC),
// and an `onboarded` flag derived from Profile existence.
export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  trustHost: true,
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: { prompt: "consent", access_type: "offline", response_type: "code" },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger }) {
      // On initial sign-in `user` is present; hydrate role from the DB row.
      if (user?.id) {
        token.uid = user.id;
      }

      // Refresh role + onboarding state on sign-in and on explicit updates
      // (e.g. after completing onboarding via `unstable_update`).
      if (user?.id || trigger === "update" || token.uid) {
        const uid = (user?.id ?? token.uid) as string | undefined;
        if (uid) {
          const dbUser = await prisma.user.findUnique({
            where: { id: uid },
            select: { role: true, profile: { select: { id: true } } },
          });
          if (dbUser) {
            token.uid = uid;
            token.role = dbUser.role;
            token.onboarded = dbUser.profile !== null;
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token.uid) {
        session.user.id = token.uid;
        session.user.role = token.role;
        session.user.onboarded = token.onboarded;
      }
      return session;
    },
  },
};
