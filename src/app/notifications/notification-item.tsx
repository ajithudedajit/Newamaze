"use client";

import { useActionState } from "react";
import {
  markReadAction,
  type NotificationActionState,
} from "@/server/actions/notification";

const initialState: NotificationActionState = { ok: false };

export function NotificationItem({
  id,
  title,
  body,
  read,
  createdAt,
}: {
  id: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}) {
  const [, formAction, pending] = useActionState(markReadAction, initialState);

  return (
    <li className={`rounded-lg border p-4 ${read ? "opacity-60" : ""}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-sm text-gray-600">{body}</p>
          <p className="mt-1 text-xs text-gray-400">
            {new Date(createdAt).toLocaleString()}
          </p>
        </div>
        {!read ? (
          <form action={formAction}>
            <input type="hidden" name="notificationId" value={id} />
            <button type="submit" disabled={pending}
              className="text-xs text-gray-500 underline hover:text-gray-700 disabled:opacity-60">
              Mark read
            </button>
          </form>
        ) : null}
      </div>
    </li>
  );
}
