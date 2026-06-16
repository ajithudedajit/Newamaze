import {
  NotificationEventType,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

// Records a notification analytics event. Used for the future admin analytics
// dashboard. Accepts an optional tx for atomic recording with the dispatch.
export async function recordEvent(
  event: {
    type: NotificationEventType;
    userId: string;
    notificationType: string;
    notificationId?: string;
    metadata?: Prisma.InputJsonValue;
  },
  tx: Prisma.TransactionClient | typeof prisma = prisma,
): Promise<void> {
  await tx.notificationEvent.create({
    data: {
      type: event.type,
      userId: event.userId,
      notificationType: event.notificationType,
      notificationId: event.notificationId,
      metadata: event.metadata,
    },
  });
}

// Batched event recording for fan-out at scale.
export async function recordEvents(
  events: Prisma.NotificationEventCreateManyInput[],
): Promise<void> {
  if (events.length === 0) return;
  await prisma.notificationEvent.createMany({ data: events, skipDuplicates: true });
}
