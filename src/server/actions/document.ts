"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/session";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import {
  createDocument,
  InvalidUploadError,
} from "@/server/services/document.service";
import {
  documentCreateSchema,
  type DocumentKind,
} from "@/server/validation/document";

export interface DocumentActionState {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

// Builds a kind-specific create action (note or pyq). Auth-guarded, rate
// limited (upload bucket), server-side validated, and audited via the service.
function makeCreateDocumentAction(kind: DocumentKind) {
  return async function createDocumentAction(
    _prev: DocumentActionState,
    formData: FormData,
  ): Promise<DocumentActionState> {
    const user = await requireUser();

    const parsed = documentCreateSchema.safeParse({
      title: formData.get("title"),
      branch: formData.get("branch"),
      year: formData.get("year"),
      subject: formData.get("subject"),
      pdfUrl: formData.get("pdfUrl"),
      pdfPublicId: formData.get("pdfPublicId"),
      fileSize: formData.get("fileSize"),
      mimeType: formData.get("mimeType"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please correct the highlighted fields.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      };
    }

    try {
      await enforceRateLimit("upload", user.id);
    } catch (error) {
      if (error instanceof RateLimitError) {
        return { ok: false, error: "Too many uploads. Please slow down." };
      }
      throw error;
    }

    try {
      await createDocument(kind, user.id, parsed.data);
    } catch (error) {
      if (error instanceof InvalidUploadError) {
        return { ok: false, error: error.message };
      }
      throw error;
    }

    revalidatePath(kind === "note" ? "/notes" : "/pyqs");
    return { ok: true };
  };
}

export const createNoteAction = makeCreateDocumentAction("note");
export const createPyqAction = makeCreateDocumentAction("pyq");
