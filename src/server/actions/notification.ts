"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/session";
import { markAllRead, markRead } from "@/server/notifications/notification.service";
import { z } from "zod";

export interface NotificationActionState {
  ok: boolean;
  error?: string;
}

export async function markReadAction(
  _prev: NotificationActionState,
  formData: FormData,
): Promise<NotificationActionState> {
  const user = await requireUser();
  const id = z.string().cuid().safeParse(formData.get("notificationId"));
  if (!id.success) return { ok: false, error: "Invalid request" };

  await markRead(user.id, id.data);
  revalidatePath("/notifications");
  return { ok: true };
}

export async function markAllReadAction(): Promise<NotificationActionState> {
  const user = await requireUser();
  await markAllRead(user.id);
  revalidatePath("/notifications");
  return { ok: true };
}
