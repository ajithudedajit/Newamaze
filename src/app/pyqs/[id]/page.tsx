import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getPublishedDocument } from "@/server/services/document.service";
import { PdfViewer } from "@/components/documents/pdf-viewer";

export const dynamic = "force-dynamic";

export default async function PyqDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();
  const { id } = await params;

  const pyq = await getPublishedDocument("pyq", id);
  if (!pyq) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">{pyq.title}</h1>
        <p className="text-sm text-gray-500">
          {pyq.branch} · Year {pyq.year} · {pyq.subject}
        </p>
      </div>
      <PdfViewer url={pyq.pdfUrl} title={pyq.title} />
    </main>
  );
}
