import { notFound } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import { requireUser } from "@/server/auth/session";
import { getOwnedExperience } from "@/server/services/experience.service";
import { ReportButton } from "@/components/moderation/report-button";
import { ExperienceActions } from "@/app/experiences/[id]/experience-actions";

export const dynamic = "force-dynamic";

export default async function ExperienceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const experience = await getOwnedExperience(id);
  if (!experience) notFound();

  const isOwner = experience.authorId === user.id;
  // Non-owners may only view PUBLISHED experiences.
  if (!isOwner && experience.status !== ContentStatus.PUBLISHED) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">
            {experience.role} @ {experience.company}
          </h1>
          <p className="text-sm text-gray-500">
            {experience.interviewRounds} rounds · {experience.outcome}
            {isOwner ? ` · ${experience.status}` : ""}
          </p>
        </div>
        {experience.status === ContentStatus.PUBLISHED ? (
          <ReportButton contentType="SENIOR_EXPERIENCE" contentId={experience.id} />
        ) : null}
      </div>

      <Section title="Questions asked" body={experience.questionsAsked} />
      <Section title="Preparation strategy" body={experience.preparationStrategy} />
      <Section title="Tips" body={experience.tips} />

      <ExperienceActions
        experienceId={experience.id}
        status={experience.status}
        isOwner={isOwner}
        likesCount={experience.likesCount}
      />
    </main>
  );
}

function Section({ title, body }: { title: string; body: string }) {
  return (
    <section className="space-y-1">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        {title}
      </h2>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">{body}</p>
    </section>
  );
}
