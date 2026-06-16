"use client";

import { useTransition } from "react";
import { markAllReadAction } from "@/server/actions/notification";

export function MarkAllReadButton() {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => void markAllReadAction())}
      className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-60"
    >
      Mark all read
    </button>
  );
}
