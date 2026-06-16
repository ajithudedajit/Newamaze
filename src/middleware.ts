import { NextResponse } from "next/server";
import { auth } from "@/server/auth";

// Public routes that never require authentication.
const PUBLIC_PATHS = ["/", "/sign-in"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname);
}

export default auth((req) => {
  const { nextUrl } = req;
  const { pathname } = nextUrl;
  const session = req.auth;

  // Unauthenticated users may only reach public routes.
  if (!session?.user) {
    if (isPublic(pathname)) {
      return NextResponse.next();
    }
    const signInUrl = new URL("/sign-in", nextUrl.origin);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // Authenticated users are kept off the sign-in page.
  if (pathname === "/sign-in") {
    return NextResponse.redirect(new URL("/opportunities", nextUrl.origin));
  }

  // Onboarding gate: users without a completed profile must finish onboarding
  // before accessing the rest of the app.
  if (!session.user.onboarded && pathname !== "/onboarding") {
    return NextResponse.redirect(new URL("/onboarding", nextUrl.origin));
  }

  // Already-onboarded users should not see onboarding again.
  if (session.user.onboarded && pathname === "/onboarding") {
    return NextResponse.redirect(new URL("/opportunities", nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  // Run middleware on all routes except Next internals, the auth API, and static assets.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
