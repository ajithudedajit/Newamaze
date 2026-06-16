import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getPublishedDocument } from "@/server/services/document.service";
import { PdfViewer } from "@/components/documents/pdf-viewer";

export const dynamic = "force-dynamic";

export default async function NoteDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const note = await getPublishedDocument("note", id);
  if (!note) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">{note.title}</h1>
        <p className="text-sm text-gray-500">
          {note.branch} · Year {note.year} · {note.subject}
        </p>
      </div>
      <PdfViewer url={note.pdfUrl} title={note.title} />
    </main>
  );
}
