"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { OPPORTUNITY_TYPES } from "@/server/validation/opportunity";

// Client filter bar: pushes filters into the URL query string. The server
// component re-renders with server-side filtering applied.
export function OpportunityFilters({
  initialQ,
  initialType,
}: {
  initialQ: string;
  initialType?: (typeof OPPORTUNITY_TYPES)[number];
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [type, setType] = useState<string>(initialType ?? "");

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (type) params.set("type", type);
    router.push(`/opportunities?${params.toString()}`);
  }

  return (
    <form onSubmit={apply} className="flex flex-wrap items-center gap-2">
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search title or organization"
        maxLength={100}
        className="flex-1 rounded-md border px-3 py-2 text-sm"
      />
      <select
        value={type}
        onChange={(e) => setType(e.target.value)}
        className="rounded-md border px-3 py-2 text-sm"
      >
        <option value="">All types</option>
        {OPPORTUNITY_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <button
        type="submit"
        className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
      >
        Search
      </button>
    </form>
  );
}
