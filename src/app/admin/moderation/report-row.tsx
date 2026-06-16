"use client";

import { useActionState } from "react";
import { ReportStatus } from "@prisma/client";
import {
  resolveReportAction,
  type ModerationActionState,
} from "@/server/actions/moderation";

const initialState: ModerationActionState = { ok: false };

export function ReportRow({
  reportId,
  contentType,
  contentId,
  reason,
  details,
  reporterLabel,
}: {
  reportId: string;
  contentType: string;
  contentId: string;
  reason: string;
  details: string | null;
  reporterLabel: string;
}) {
  const [state, formAction, pending] = useActionState(
    resolveReportAction,
    initialState,
  );

  return (
    <li className="rounded-lg border p-4">
      <p className="text-sm font-medium">
        {reason} — {contentType}
      </p>
      <p className="text-xs text-gray-500">
        {contentId} · reported by {reporterLabel}
      </p>
      {details ? <p className="mt-1 text-sm text-gray-700">{details}</p> : null}

      <form action={formAction} className="mt-3 flex gap-2">
        <input type="hidden" name="reportId" value={reportId} />
        <button type="submit" name="status" value={ReportStatus.RESOLVED} disabled={pending}
          className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">
          Resolve
        </button>
        <button type="submit" name="status" value={ReportStatus.DISMISSED} disabled={pending}
          className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-60">
          Dismiss
        </button>
      </form>
      {state.error ? <p className="mt-2 text-xs text-red-600">{state.error}</p> : null}
    </li>
  );
}
