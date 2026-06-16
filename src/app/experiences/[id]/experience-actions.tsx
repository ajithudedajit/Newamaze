"use client";

import { useActionState } from "react";
import type { ContentStatus } from "@prisma/client";
import {
  submitExperienceForReviewAction,
  toggleBookmarkAction,
  toggleLikeAction,
  type ExperienceActionState,
} from "@/server/actions/experience";

const submitInitial: ExperienceActionState = { ok: false };

export function ExperienceActions({
  experienceId,
  status,
  isOwner,
  likesCount,
}: {
  experienceId: string;
  status: ContentStatus;
  isOwner: boolean;
  likesCount: number;
}) {
  const [likeState, likeAction, likePending] = useActionState(toggleLikeAction, {
    ok: false,
    liked: false,
  });
  const [bookmarkState, bookmarkAction, bookmarkPending] = useActionState(
    toggleBookmarkAction,
    { ok: false, bookmarked: false },
  );
  const [submitState, submitAction, submitPending] = useActionState(
    submitExperienceForReviewAction,
    submitInitial,
  );

  const isPublished = status === "PUBLISHED";
  const canSubmit = isOwner && (status === "DRAFT" || status === "REJECTED");

  return (
    <div className="flex flex-wrap items-center gap-2 border-t pt-4">
      {isPublished ? (
        <>
          <form action={likeAction}>
            <input type="hidden" name="experienceId" value={experienceId} />
            <button type="submit" disabled={likePending}
              className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-60">
              {likeState.liked ? "Liked" : "Like"} ({likesCount})
            </button>
          </form>
          <form action={bookmarkAction}>
            <input type="hidden" name="experienceId" value={experienceId} />
            <button type="submit" disabled={bookmarkPending}
              className="rounded-md border px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-60">
              {bookmarkState.bookmarked ? "Bookmarked" : "Bookmark"}
            </button>
          </form>
        </>
      ) : null}

      {canSubmit ? (
        <form action={submitAction}>
          <input type="hidden" name="experienceId" value={experienceId} />
          <button type="submit" disabled={submitPending}
            className="rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60">
            {submitPending ? "Submitting..." : "Submit for review"}
          </button>
        </form>
      ) : null}

      {submitState.error ? (
        <p className="text-xs text-red-600">{submitState.error}</p>
      ) : null}
    </div>
  );
}
