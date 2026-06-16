import { requireUser } from "@/server/auth/session";
import { createNoteAction } from "@/server/actions/document";
import { UploadForm } from "@/components/documents/upload-form";

export default async function UploadNotePage() {
  await requireUser();

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Upload a note</h1>
        <p className="text-sm text-gray-500">
          Your submission enters review before it is published.
        </p>
      </div>
      <UploadForm action={createNoteAction} redirectTo="/notes" />
    </main>
  );
}
