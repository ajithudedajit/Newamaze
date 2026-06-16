import { requireUser } from "@/server/auth/session";
import { listDocuments } from "@/server/services/document.service";
import { documentQuerySchema } from "@/server/validation/document";
import { DocumentList } from "@/components/documents/document-list";

export const dynamic = "force-dynamic";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requireUser();
  const sp = await searchParams;
  const query = documentQuerySchema.parse({
    branch: sp.branch,
    year: sp.year,
    subject: sp.subject,
    cursor: sp.cursor,
    limit: sp.limit,
  });

  const { items, nextCursor } = await listDocuments("note", query);

  return (
    <DocumentList
      kind="note"
      title="Notes"
      items={items}
      nextCursor={nextCursor}
      query={query}
    />
  );
}
