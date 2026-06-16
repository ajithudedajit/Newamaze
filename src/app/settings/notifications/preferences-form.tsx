"use client";

import { useActionState } from "react";
import {
  updatePreferencesAction,
  type PreferenceActionState,
} from "@/server/actions/notification-preferences";

interface Prefs {
  internshipDeadlineInApp: boolean;
  internshipDeadlineEmail: boolean;
  hackathonDeadlineInApp: boolean;
  hackathonDeadlineEmail: boolean;
  newNotesInApp: boolean;
  newNotesEmail: boolean;
  newPyqsInApp: boolean;
  newPyqsEmail: boolean;
  newExperiencesInApp: boolean;
  newExperiencesEmail: boolean;
  adminAnnouncementInApp: boolean;
  adminAnnouncementEmail: boolean;
}

const CATEGORIES: {
  label: string;
  inApp: keyof Prefs;
  email: keyof Prefs;
}[] = [
  { label: "Internship deadlines", inApp: "internshipDeadlineInApp", email: "internshipDeadlineEmail" },
  { label: "Hackathon deadlines", inApp: "hackathonDeadlineInApp", email: "hackathonDeadlineEmail" },
  { label: "New notes", inApp: "newNotesInApp", email: "newNotesEmail" },
  { label: "New PYQs", inApp: "newPyqsInApp", email: "newPyqsEmail" },
  { label: "New experiences", inApp: "newExperiencesInApp", email: "newExperiencesEmail" },
  { label: "Admin announcements", inApp: "adminAnnouncementInApp", email: "adminAnnouncementEmail" },
];

const initialState: PreferenceActionState = { ok: false };

export function PreferencesForm({ prefs }: { prefs: Prefs }) {
  const [state, formAction, pending] = useActionState(
    updatePreferencesAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500">
            <th className="py-2">Category</th>
            <th className="py-2 text-center">In-app</th>
            <th className="py-2 text-center">Email</th>
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((c) => (
            <tr key={c.label} className="border-t">
              <td className="py-2">{c.label}</td>
              <td className="py-2 text-center">
                <input type="checkbox" name={c.inApp} defaultChecked={prefs[c.inApp]} />
              </td>
              <td className="py-2 text-center">
                <input type="checkbox" name={c.email} defaultChecked={prefs[c.email]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {state.ok ? <p className="text-sm text-green-600">Preferences saved.</p> : null}
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <button type="submit" disabled={pending}
        className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60">
        {pending ? "Saving..." : "Save preferences"}
      </button>
    </form>
  );
}
