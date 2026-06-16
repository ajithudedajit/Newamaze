import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { listExperiences } from "@/server/services/experience.service";
import { experienceQuerySchema } from "@/server/validation/experience";

export const dynamic = "force-dynamic";

export default async function ExperiencesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireUser();
  const sp = await searchParams;
  const query = experienceQuerySchema.parse({
    q: sp.q,
    cursor: sp.cursor,
    limit: sp.limit,
  });

  const { items, nextCursor } = await listExperiences(query);

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Senior Experiences</h1>
        <Link
          href="/experiences/new"
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          Share yours
        </Link>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No experiences published yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((e) => (
            <li key={e.id} className="rounded-lg border p-4">
              <Link href={`/experiences/${e.id}`} className="font-medium hover:underline">
                {e.role} @ {e.company}
              </Link>
              <p className="text-sm text-gray-500">
                {e.interviewRounds} rounds · {e.outcome} · {e.likesCount} likes
              </p>
            </li>
          ))}
        </ul>
      )}

      {nextCursor ? (
        <Link
          href={{
            pathname: "/experiences",
            query: { ...(query.q ? { q: query.q } : {}), cursor: nextCursor },
          }}
          className="inline-block rounded-md border px-4 py-2 text-sm"
        >
          Load more
        </Link>
      ) : null}
    </main>
  );
}
