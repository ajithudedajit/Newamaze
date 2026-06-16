"use client";

import { useActionState } from "react";
import { ContentStatus, Role } from "@prisma/client";
import {
  moderateAction,
  type ModerationActionState,
} from "@/server/actions/moderation";
import { hasRole } from "@/lib/roles";

const initialState: ModerationActionState = { ok: false };

// Renders the valid next actions for a queue item based on its current status
// and the actor's role. The server re-validates every transition.
export function ModerationRow({
  contentType,
  contentId,
  title,
  status,
  authorLabel,
  actorRole,
}: {
  contentType: string;
  contentId: string;
  title: string;
  status: ContentStatus;
  authorLabel: string;
  actorRole: Role;
}) {
  const [state, formAction, pending] = useActionState(moderateAction, initialState);

  const isModerator = hasRole(actorRole, Role.MODERATOR);
  const isAdmin = hasRole(actorRole, Role.ADMIN);

  return (
    <li className="rounded-lg border p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-xs text-gray-500">
            {contentType} · {status} · {authorLabel}
          </p>
        </div>
      </div>

      <form action={formAction} className="mt-3 flex flex-wrap items-center gap-2">
        <input type="hidden" name="contentType" value={contentType} />
        <input type="hidden" name="contentId" value={contentId} />

        {status === ContentStatus.PENDING_REVIEW && isModerator ? (
          <>
            <button type="submit" name="to" value={ContentStatus.APPROVED} disabled={pending}
              className="rounded-md bg-green-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">
              Approve
            </button>
            <RejectControl pending={pending} />
          </>
        ) : null}

        {status === ContentStatus.APPROVED && isAdmin ? (
          <>
            <button type="submit" name="to" value={ContentStatus.PUBLISHED} disabled={pending}
              className="rounded-md bg-blue-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">
              Publish
            </button>
            <button type="submit" name="to" value={ContentStatus.ARCHIVED} disabled={pending}
              className="rounded-md border px-3 py-1.5 text-sm disabled:opacity-60">
              Archive
            </button>
          </>
        ) : null}
      </form>

      {state.error ? <p className="mt-2 text-xs text-red-600">{state.error}</p> : null}
    </li>
  );
}

function RejectControl({ pending }: { pending: boolean }) {
  return (
    <span className="inline-flex items-center gap-1">
      <input name="reason" placeholder="Rejection reason" maxLength={2000}
        className="rounded-md border px-2 py-1 text-sm" />
      <button type="submit" name="to" value={ContentStatus.REJECTED} disabled={pending}
        className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">
        Reject
      </button>
    </span>
  );
}
