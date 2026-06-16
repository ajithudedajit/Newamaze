import { requireUser } from "@/server/auth/session";
import { ExperienceForm } from "@/app/experiences/experience-form";
import { createExperienceAction } from "@/server/actions/experience";

export default async function NewExperiencePage() {
  await requireUser();
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold">Share your experience</h1>
        <p className="text-sm text-gray-500">
          Saved as a draft. Submit it for review when you are ready to publish.
        </p>
      </div>
      <ExperienceForm action={createExperienceAction} redirectToDetail />
    </main>
  );
}
