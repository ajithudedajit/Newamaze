"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/auth/session";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import {
  OpportunityNotFoundError,
  saveOpportunity,
  unsaveOpportunity,
} from "@/server/services/save.service";
import { z } from "zod";

const inputSchema = z.object({
  opportunityId: z.string().cuid(),
  saved: z.boolean(),
});

export interface SaveActionState {
  ok: boolean;
  saved?: boolean;
  error?: string;
}

/**
 * Toggles the saved state of an opportunity for the current user.
 * Auth-guarded, rate limited (content bucket, per-user), and validated.
 */
export async function toggleSaveAction(
  _prev: SaveActionState,
  formData: FormData,
): Promise<SaveActionState> {
  const user = await requireUser();

  const parsed = inputSchema.safeParse({
    opportunityId: formData.get("opportunityId"),
    saved: formData.get("saved") === "true",
  });
  if (!parsed.success) {
    return { ok: false, error: "Invalid request" };
  }

  try {
    await enforceRateLimit("content", user.id);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return { ok: false, error: "Too many requests. Please slow down." };
    }
    throw error;
  }

  try {
    // `saved` reflects the CURRENT state; toggle to the opposite.
    if (parsed.data.saved) {
      await unsaveOpportunity(user.id, parsed.data.opportunityId);
    } else {
      await saveOpportunity(user.id, parsed.data.opportunityId);
    }
  } catch (error) {
    if (error instanceof OpportunityNotFoundError) {
      return { ok: false, error: "Opportunity not found" };
    }
    throw error;
  }

  revalidatePath(`/opportunities/${parsed.data.opportunityId}`);
  return { ok: true, saved: !parsed.data.saved };
}
