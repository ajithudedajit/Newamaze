import type { QueueItem } from "@/server/moderation/moderation.repository";
import { moderationRepository } from "@/server/moderation/moderation.repository";

// Composes the unified review queue across all content types, sorted oldest
// first so the queue is fair (FIFO). Each content table is the source of truth
// for its own status; this merges them for the dashboard.
export async function getReviewQueue(): Promise<QueueItem[]> {
  const [opportunities, notes, pyqs, experiences] = await Promise.all([
    moderationRepository.pendingOpportunities(),
    moderationRepository.pendingNotes(),
    moderationRepository.pendingPyqs(),
    moderationRepository.pendingExperiences(),
  ]);

  return [...opportunities, ...notes, ...pyqs, ...experiences].sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  );
}
