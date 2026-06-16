"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  completeOnboardingAction,
  type OnboardingActionState,
} from "@/server/actions/onboarding";
import { BRANCHES } from "@/server/validation/onboarding";

const initialState: OnboardingActionState = { ok: false };

export function OnboardingForm({ defaultName }: { defaultName: string }) {
  const router = useRouter();
  const { update } = useSession();
  const [state, formAction, pending] = useActionState(
    completeOnboardingAction,
    initialState,
  );

  useEffect(() => {
    if (state.ok) {
      // Refresh the client session, then navigate into the app.
      void update().then(() => {
        router.replace("/opportunities");
        router.refresh();
      });
    }
  }, [state.ok, update, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1">
        <label htmlFor="name" className="text-sm font-medium">
          Full name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          defaultValue={defaultName}
          required
          minLength={2}
          maxLength={80}
          className="w-full rounded-md border px-3 py-2 text-sm"
        />
        {state.fieldErrors?.name?.map((e) => (
          <p key={e} className="text-xs text-red-600">
            {e}
          </p>
        ))}
      </div>

      <div className="space-y-1">
        <label htmlFor="year" className="text-sm font-medium">
          Year of study
        </label>
        <select
          id="year"
          name="year"
          required
          defaultValue=""
          className="w-full rounded-md border px-3 py-2 text-sm"
        >
          <option value="" disabled>
            Select year
          </option>
          {[1, 2, 3, 4, 5].map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </select>
        {state.fieldErrors?.year?.map((e) => (
          <p key={e} className="text-xs text-red-600">
            {e}
          </p>
        ))}
      </div>

      <div className="space-y-1">
        <label htmlFor="branch" className="text-sm font-medium">
          Branch
        </label>
        <select
          id="branch"
          name="branch"
          required
          defaultValue=""
          className="w-full rounded-md border px-3 py-2 text-sm"
        >
          <option value="" disabled>
            Select branch
          </option>
          {BRANCHES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        {state.fieldErrors?.branch?.map((e) => (
          <p key={e} className="text-xs text-red-600">
            {e}
          </p>
        ))}
      </div>

      {state.error ? (
        <p className="text-sm text-red-600">{state.error}</p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
      >
        {pending ? "Saving..." : "Continue"}
      </button>
    </form>
  );
}
