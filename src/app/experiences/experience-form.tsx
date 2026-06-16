"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { ExperienceActionState } from "@/server/actions/experience";

const OUTCOMES = ["OFFER", "REJECTED", "PENDING", "WITHDRAWN"] as const;
const initialState: ExperienceActionState = { ok: false };

interface Defaults {
  company?: string;
  role?: string;
  interviewRounds?: number;
  questionsAsked?: string;
  preparationStrategy?: string;
  tips?: string;
  outcome?: string;
  experienceId?: string;
}

export function ExperienceForm({
  action,
  defaults,
  redirectToDetail,
}: {
  action: (
    prev: ExperienceActionState,
    formData: FormData,
  ) => Promise<ExperienceActionState>;
  defaults?: Defaults;
  redirectToDetail?: boolean;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.ok && state.experienceId && redirectToDetail) {
      router.push(`/experiences/${state.experienceId}`);
      router.refresh();
    }
  }, [state, redirectToDetail, router]);

  return (
    <form action={formAction} className="space-y-4">
      {defaults?.experienceId ? (
        <input type="hidden" name="experienceId" value={defaults.experienceId} />
      ) : null}

      <Field name="company" label="Company" defaultValue={defaults?.company} errors={state.fieldErrors?.company} />
      <Field name="role" label="Role" defaultValue={defaults?.role} errors={state.fieldErrors?.role} />

      <div className="space-y-1">
        <label htmlFor="interviewRounds" className="text-sm font-medium">Interview rounds</label>
        <input id="interviewRounds" name="interviewRounds" type="number" min={1} max={20}
          required defaultValue={defaults?.interviewRounds}
          className="w-full rounded-md border px-3 py-2 text-sm" />
        {state.fieldErrors?.interviewRounds?.map((e) => (
          <p key={e} className="text-xs text-red-600">{e}</p>
        ))}
      </div>

      <TextArea name="questionsAsked" label="Questions asked" defaultValue={defaults?.questionsAsked} errors={state.fieldErrors?.questionsAsked} />
      <TextArea name="preparationStrategy" label="Preparation strategy" defaultValue={defaults?.preparationStrategy} errors={state.fieldErrors?.preparationStrategy} />
      <TextArea name="tips" label="Tips" defaultValue={defaults?.tips} errors={state.fieldErrors?.tips} />

      <div className="space-y-1">
        <label htmlFor="outcome" className="text-sm font-medium">Outcome</label>
        <select id="outcome" name="outcome" required defaultValue={defaults?.outcome ?? ""}
          className="w-full rounded-md border px-3 py-2 text-sm">
          <option value="" disabled>Select outcome</option>
          {OUTCOMES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        {state.fieldErrors?.outcome?.map((e) => (
          <p key={e} className="text-xs text-red-600">{e}</p>
        ))}
      </div>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <button type="submit" disabled={pending}
        className="w-full rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60">
        {pending ? "Saving..." : "Save draft"}
      </button>
    </form>
  );
}

function Field({
  name,
  label,
  defaultValue,
  errors,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  errors?: string[];
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <input id={name} name={name} required defaultValue={defaultValue}
        className="w-full rounded-md border px-3 py-2 text-sm" />
      {errors?.map((e) => <p key={e} className="text-xs text-red-600">{e}</p>)}
    </div>
  );
}

function TextArea({
  name,
  label,
  defaultValue,
  errors,
}: {
  name: string;
  label: string;
  defaultValue?: string;
  errors?: string[];
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={name} className="text-sm font-medium">{label}</label>
      <textarea id={name} name={name} required rows={4} defaultValue={defaultValue}
        className="w-full rounded-md border px-3 py-2 text-sm" />
      {errors?.map((e) => <p key={e} className="text-xs text-red-600">{e}</p>)}
    </div>
  );
}
