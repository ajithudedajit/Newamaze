import { Role } from "@prisma/client";
import { requireRole } from "@/server/auth/rbac";
import { getReviewQueue } from "@/server/moderation/queue.service";
import { listOpenReports } from "@/server/services/report.service";
import { ModerationRow } from "@/app/admin/moderation/moderation-row";
import { ReportRow } from "@/app/admin/moderation/report-row";

export const dynamic = "force-dynamic";

// Moderation dashboard. Gated to MODERATOR and above; the available actions in
// each row are further constrained by the shared state machine (e.g. only
// ADMIN can publish/archive).
export default async function ModerationDashboardPage() {
  const actor = await requireRole(Role.MODERATOR);

  const [queue, reports] = await Promise.all([
    getReviewQueue(),
    listOpenReports(50),
  ]);

  return (
    <main className="mx-auto max-w-4xl space-y-8 p-6">
      <header>
        <h1 className="text-2xl font-semibold">Moderation</h1>
        <p className="text-sm text-gray-500">
          Signed in as {actor.role}. Review queue and open reports.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Review queue ({queue.length})</h2>
        {queue.length === 0 ? (
          <p className="text-sm text-gray-500">Nothing awaiting review.</p>
        ) : (
          <ul className="space-y-2">
            {queue.map((item) => (
              <ModerationRow
                key={`${item.contentType}:${item.contentId}`}
                contentType={item.contentType}
                contentId={item.contentId}
                title={item.title}
                status={item.status}
                authorLabel={item.authorLabel}
                actorRole={actor.role}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Open reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <p className="text-sm text-gray-500">No open reports.</p>
        ) : (
          <ul className="space-y-2">
            {reports.slice(0, 50).map((r) => (
              <ReportRow
                key={r.id}
                reportId={r.id}
                contentType={r.contentType}
                contentId={r.contentId}
                reason={r.reason}
                details={r.details}
                reporterLabel={r.reporter.email}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
