import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-bold">ASCEND</h1>
      <p className="max-w-md text-gray-600">
        The career-growth platform for engineering students. Discover
        internships, hackathons, certifications, notes, and previous year
        question papers.
      </p>
      <Link
        href="/sign-in"
        className="rounded-md bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
      >
        Get started
      </Link>
    </main>
  );
}
