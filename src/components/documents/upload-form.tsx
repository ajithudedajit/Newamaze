"use client";

import { useActionState, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  DocumentActionState,
} from "@/server/actions/document";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const initialState: DocumentActionState = { ok: false };

interface UploadedFile {
  pdfUrl: string;
  pdfPublicId: string;
  fileSize: number;
  mimeType: string;
}

// Shared upload form for Notes/PYQs. Flow:
// 1. Validate the file client-side (PDF, <=10MB) for fast feedback.
// 2. Request signed params from /api/upload/sign (server re-validates).
// 3. Upload the file directly to Cloudinary (keeps large files off the server).
// 4. Submit the metadata + resulting asset details to the create server action.
export function UploadForm({
  action,
  redirectTo,
}: {
  action: (
    prev: DocumentActionState,
    formData: FormData,
  ) => Promise<DocumentActionState>;
  redirectTo: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, initialState);
  const [uploaded, setUploaded] = useState<UploadedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleFileChange() {
    setUploadError(null);
    setUploaded(null);
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setUploadError("Only PDF files are allowed.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError("File exceeds the 10MB limit.");
      return;
    }

    setUploading(true);
    try {
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mimeType: file.type, fileSize: file.size }),
      });
      if (!signRes.ok) {
        const data = (await signRes.json().catch(() => ({}))) as { error?: string };
        setUploadError(data.error ?? "Could not start upload.");
        return;
      }
      const { signature, timestamp, apiKey, cloudName, folder } =
        (await signRes.json()) as {
          signature: string;
          timestamp: number;
          apiKey: string;
          cloudName: string;
          folder: string;
        };

      const form = new FormData();
      form.append("file", file);
      form.append("api_key", apiKey);
      form.append("timestamp", String(timestamp));
      form.append("signature", signature);
      form.append("folder", folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
        { method: "POST", body: form },
      );
      if (!uploadRes.ok) {
        setUploadError("Upload to storage failed.");
        return;
      }
      const result = (await uploadRes.json()) as {
        secure_url: string;
        public_id: string;
        bytes: number;
      };

      setUploaded({
        pdfUrl: result.secure_url,
        pdfPublicId: result.public_id,
        fileSize: result.bytes,
        mimeType: file.type,
      });
    } catch {
      setUploadError("Unexpected error during upload.");
    } finally {
      setUploading(false);
    }
  }

  if (state.ok) {
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1">
        <label className="text-sm font-medium">PDF file</label>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          className="block w-full text-sm"
        />
        {uploading ? <p className="text-xs text-gray-500">Uploading...</p> : null}
        {uploaded ? (
          <p className="text-xs text-green-600">File uploaded. Add details and submit.</p>
        ) : null}
        {uploadError ? <p className="text-xs text-red-600">{uploadError}</p> : null}
      </div>

      <input type="hidden" name="pdfUrl" value={uploaded?.pdfUrl ?? ""} />
      <input type="hidden" name="pdfPublicId" value={uploaded?.pdfPublicId ?? ""} />
      <input type="hidden" name="fileSize" value={uploaded?.fileSize ?? ""} />
      <input type="hidden" name="mimeType" value={uploaded?.mimeType ?? ""} />

      <div className="space-y-1">
        <label htmlFor="title" className="text-sm font-medium">Title</label>
        <input id="title" name="title" required minLength={3} maxLength={160}
          className="w-full rounded-md border px-3 py-2 text-sm" />
        {state.fieldErrors?.title?.map((e) => (
          <p key={e} className="text-xs text-red-600">{e}</p>
        ))}
      </div>

      <div className="space-y-1">
        <label htmlFor="branch" className="text-sm font-medium">Branch</label>
        <input id="branch" name="branch" required minLength={2} maxLength={80}
          className="w-full rounded-md border px-3 py-2 text-sm" />
        {state.fieldErrors?.branch?.map((e) => (
          <p key={e} className="text-xs text-red-600">{e}</p>
        ))}
      </div>

      <div className="space-y-1">
        <label htmlFor="year" className="text-sm font-medium">Year</label>
        <select id="year" name="year" required defaultValue=""
          className="w-full rounded-md border px-3 py-2 text-sm">
          <option value="" disabled>Select year</option>
          {[1, 2, 3, 4, 5].map((y) => (
            <option key={y} value={y}>Year {y}</option>
          ))}
        </select>
        {state.fieldErrors?.year?.map((e) => (
          <p key={e} className="text-xs text-red-600">{e}</p>
        ))}
      </div>

      <div className="space-y-1">
        <label htmlFor="subject" className="text-sm font-medium">Subject</label>
        <input id="subject" name="subject" required minLength={2} maxLength={120}
          className="w-full rounded-md border px-3 py-2 text-sm" />
        {state.fieldErrors?.subject?.map((e) => (
          <p key={e} className="text-xs text-red-600">{e}</p>
        ))}
      </div>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <button
        type="submit"
        disabled={pending || uploading || !uploaded}
        className="w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? "Submitting..." : "Submit for review"}
      </button>
    </form>
  );
}
