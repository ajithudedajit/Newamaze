"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

// Shared client filter bar for Notes/PYQs. Pushes branch/year/subject into the
// URL; the server component applies server-side filtering.
export function DocumentFilters({
  path,
  initialBranch,
  initialYear,
  initialSubject,
}: {
  path: string;
  initialBranch: string;
  initialYear?: number;
  initialSubject: string;
}) {
  const router = useRouter();
  const [branch, setBranch] = useState(initialBranch);
  const [year, setYear] = useState<string>(initialYear ? String(initialYear) : "");
  const [subject, setSubject] = useState(initialSubject);

  function apply(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (branch.trim()) params.set("branch", branch.trim());
    if (year) params.set("year", year);
    if (subject.trim()) params.set("subject", subject.trim());
    router.push(`${path}?${params.toString()}`);
  }

  return (
    <form onSubmit={apply} className="flex flex-wrap items-center gap-2">
      <input
        value={branch}
        onChange={(e) => setBranch(e.target.value)}
        placeholder="Branch"
        maxLength={80}
        className="flex-1 rounded-md border px-3 py-2 text-sm"
      />
      <select
        value={year}
        onChange={(e) => setYear(e.target.value)}
        className="rounded-md border px-3 py-2 text-sm"
      >
        <option value="">All years</option>
        {[1, 2, 3, 4, 5].map((y) => (
          <option key={y} value={y}>
            Year {y}
          </option>
        ))}
      </select>
      <input
        value={subject}
        onChange={(e) => setSubject(e.target.value)}
        placeholder="Subject"
        maxLength={120}
        className="flex-1 rounded-md border px-3 py-2 text-sm"
      />
      <button
        type="submit"
        className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
      >
        Filter
      </button>
    </form>
  );
}
