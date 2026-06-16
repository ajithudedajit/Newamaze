import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

// Records a job that exhausted retries / failed permanently, so it can be
// inspected and replayed from an admin view later. This is the dead-letter
// handling strategy: failures are never silently dropped.
export async function deadLetter(
  jobType: string,
  payload: Prisma.InputJsonValue,
  error: string,
  messageId?: string,
): Promise<void> {
  await prisma.deadLetterJob.create({
    data: { jobType, payload, error: error.slice(0, 8000), messageId },
  });
}
