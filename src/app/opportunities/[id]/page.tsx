import { notFound } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { getPublishedOpportunity } from "@/server/services/opportunity.service";
import { isSaved } from "@/server/services/save.service";
import { SaveButton } from "@/app/opportunities/[id]/save-button";

export const dynamic = "force-dynamic";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;

  const opportunity = await getPublishedOpportunity(id);
  if (!opportunity) {
    notFound();
  }

  const saved = await isSaved(user.id, opportunity.id);

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{opportunity.title}</h1>
          <p className="text-sm text-gray-500">
            {opportunity.organization} · {opportunity.type}
          </p>
        </div>
        <SaveButton opportunityId={opportunity.id} initialSaved={saved} />
      </div>

      <p className="whitespace-pre-wrap text-sm leading-relaxed">
        {opportunity.description}
      </p>

      <p className="text-sm text-gray-500">
        Deadline: {opportunity.deadline.toISOString().slice(0, 10)}
      </p>

      <a
        href={opportunity.applyLink}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block rounded-md bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
      >
        Apply now
      </a>
    </main>
  );
}
