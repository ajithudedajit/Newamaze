import { requireUser } from "@/server/auth/session";
import {
  countUnread,
  listNotifications,
} from "@/server/notifications/notification.service";
import { NotificationItem } from "@/app/notifications/notification-item";
import { MarkAllReadButton } from "@/app/notifications/mark-all-read";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await requireUser();
  const [items, unread] = await Promise.all([
    listNotifications(user.id, { limit: 30 }),
    countUnread(user.id),
  ]);

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">
          Notifications {unread > 0 ? `(${unread} unread)` : ""}
        </h1>
        {unread > 0 ? <MarkAllReadButton /> : null}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-gray-500">You have no notifications.</p>
      ) : (
        <ul className="space-y-2">
          {items.slice(0, 30).map((n) => (
            <NotificationItem
              key={n.id}
              id={n.id}
              title={n.title}
              body={n.body}
              read={n.readAt !== null}
              createdAt={n.createdAt.toISOString()}
            />
          ))}
        </ul>
      )}
    </main>
  );
}
