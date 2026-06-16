"use client";

import { useActionState, useEffect, useState } from "react";
import {
  toggleSaveAction,
  type SaveActionState,
} from "@/server/actions/save-opportunity";

const initialState: SaveActionState = { ok: false };

export function SaveButton({
  opportunityId,
  initialSaved,
}: {
  opportunityId: string;
  initialSaved: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [state, formAction, pending] = useActionState(
    toggleSaveAction,
    initialState,
  );

  useEffect(() => {
    if (state.ok && typeof state.saved === "boolean") {
      setSaved(state.saved);
    }
  }, [state]);

  return (
    <form action={formAction} className="shrink-0">
      <input type="hidden" name="opportunityId" value={opportunityId} />
      <input type="hidden" name="saved" value={String(saved)} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-60"
      >
        {pending ? "..." : saved ? "Saved" : "Save"}
      </button>
      {state.error ? (
        <p className="mt-1 text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
