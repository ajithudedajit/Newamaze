import Link from "next/link";
import { requireUser } from "@/server/auth/session";
import { listOpportunities } from "@/server/services/opportunity.service";
import { savedOpportunityRepository } from "@/server/repositories/saved-opportunity.repository";
import { opportunityQuerySchema } from "@/server/validation/opportunity";
import { OpportunityFilters } from "@/app/opportunities/filters";

export const dynamic = "force-dynamic";

// Server component listing page. Reads run server-side via the service; the
// filter bar is a small client component that updates the URL query.
export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireUser();
  const sp = await searchParams;

  const query = opportunityQuerySchema.parse({
    q: sp.q,
    type: sp.type,
    cursor: sp.cursor,
    limit: sp.limit,
  });

  const { items, nextCursor } = await listOpportunities(query);
  const savedIds = await savedOpportunityRepository.listSavedIds(
    user.id,
    items.map((i) => i.id),
  );

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">Opportunities</h1>
      <OpportunityFilters initialQ={query.q ?? ""} initialType={query.type} />

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No opportunities found.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((o) => (
            <li key={o.id} className="rounded-lg border p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Link
                    href={`/opportunities/${o.id}`}
                    className="font-medium hover:underline"
                  >
                    {o.title}
                  </Link>
                  <p className="text-sm text-gray-500">
                    {o.organization} · {o.type}
                  </p>
                </div>
                {savedIds.has(o.id) ? (
                  <span className="text-xs text-gray-400">Saved</span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-gray-400">
                Deadline: {o.deadline.toISOString().slice(0, 10)}
              </p>
            </li>
          ))}
        </ul>
      )}

      {nextCursor ? (
        <Link
          href={{
            pathname: "/opportunities",
            query: {
              ...(query.q ? { q: query.q } : {}),
              ...(query.type ? { type: query.type } : {}),
              cursor: nextCursor,
            },
          }}
          className="inline-block rounded-md border px-4 py-2 text-sm"
        >
          Load more
        </Link>
      ) : null}
    </main>
  );
}
