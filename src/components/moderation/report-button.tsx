"use client";

import { useActionState, useState } from "react";
import {
  fileReportAction,
  type ReportActionState,
} from "@/server/actions/report";

const REASONS = [
  ["SPAM", "Spam"],
  ["COPYRIGHT_VIOLATION", "Copyright violation"],
  ["INCORRECT_INFORMATION", "Incorrect information"],
  ["OFFENSIVE_CONTENT", "Offensive content"],
  ["OTHER", "Other"],
] as const;

const initialState: ReportActionState = { ok: false };

export function ReportButton({
  contentType,
  contentId,
}: {
  contentType: string;
  contentId: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(
    fileReportAction,
    initialState,
  );

  if (state.ok) {
    return <span className="text-xs text-gray-400">Reported. Thank you.</span>;
  }

  return (
    <div className="shrink-0">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="text-xs text-gray-500 underline hover:text-gray-700"
        >
          Report
        </button>
      ) : (
        <form action={formAction} className="space-y-2 rounded-md border p-3">
          <input type="hidden" name="contentType" value={contentType} />
          <input type="hidden" name="contentId" value={contentId} />
          <select name="reason" required defaultValue="" className="w-full rounded-md border px-2 py-1 text-sm">
            <option value="" disabled>Select a reason</option>
            {REASONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <textarea name="details" rows={2} maxLength={2000} placeholder="Details (optional)"
            className="w-full rounded-md border px-2 py-1 text-sm" />
          {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
          <div className="flex gap-2">
            <button type="submit" disabled={pending}
              className="rounded-md bg-gray-900 px-3 py-1 text-xs font-medium text-white disabled:opacity-60">
              {pending ? "Sending..." : "Submit report"}
            </button>
            <button type="button" onClick={() => setOpen(false)}
              className="rounded-md border px-3 py-1 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
