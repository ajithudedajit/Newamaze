import Link from "next/link";
import type { DocumentRecord } from "@/server/repositories/document.repository";
import type { DocumentKind, DocumentQuery } from "@/server/validation/document";
import { DocumentFilters } from "@/components/documents/document-filters";

const basePath: Record<DocumentKind, string> = {
  note: "/notes",
  pyq: "/pyqs",
};

// Shared server-rendered list view for Notes and PYQs.
export function DocumentList({
  kind,
  title,
  items,
  nextCursor,
  query,
}: {
  kind: DocumentKind;
  title: string;
  items: DocumentRecord[];
  nextCursor: string | null;
  query: DocumentQuery;
}) {
  const path = basePath[kind];

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <DocumentFilters
        path={path}
        initialBranch={query.branch ?? ""}
        initialYear={query.year}
        initialSubject={query.subject ?? ""}
      />

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No documents found.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((d) => (
            <li key={d.id} className="rounded-lg border p-4">
              <Link href={`${path}/${d.id}`} className="font-medium hover:underline">
                {d.title}
              </Link>
              <p className="text-sm text-gray-500">
                {d.branch} · Year {d.year} · {d.subject}
              </p>
            </li>
          ))}
        </ul>
      )}

      {nextCursor ? (
        <Link
          href={{
            pathname: path,
            query: {
              ...(query.branch ? { branch: query.branch } : {}),
              ...(query.year ? { year: String(query.year) } : {}),
              ...(query.subject ? { subject: query.subject } : {}),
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
