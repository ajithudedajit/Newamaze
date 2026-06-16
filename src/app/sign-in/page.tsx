import { redirect } from "next/navigation";
import { signIn } from "@/server/auth";
import { getSession } from "@/server/auth/session";

// Server component sign-in page. Submitting the form invokes the Google OAuth
// flow via a server action (CSRF-safe by design).
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const session = await getSession();
  if (session?.user) {
    redirect("/opportunities");
  }

  const { callbackUrl } = await searchParams;

  async function googleSignIn() {
    "use server";
    await signIn("google", {
      redirectTo: callbackUrl ?? "/opportunities",
    });
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 rounded-xl border p-8 shadow-sm">
        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-semibold">Welcome to ASCEND</h1>
          <p className="text-sm text-gray-500">
            Sign in to discover internships, hackathons, and more.
          </p>
        </div>
        <form action={googleSignIn}>
          <button
            type="submit"
            className="w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Continue with Google
          </button>
        </form>
      </div>
    </main>
  );
}
