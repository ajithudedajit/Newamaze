import { Client } from "@upstash/qstash";

// QStash client for enqueuing background jobs. HTTP-based, serverless-native;
// provides retries, delays, and scheduling out of the box.
export const qstash = new Client({ token: process.env.QSTASH_TOKEN! });

function baseUrl(): string {
  // Prefer an explicit app URL; fall back to the Vercel-provided host.
  const url =
    process.env.APP_URL ??
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null);
  if (!url) {
    throw new Error("APP_URL or VERCEL_URL must be set to enqueue jobs");
  }
  return url;
}

export interface EnqueueOptions {
  // Delay in seconds before delivery.
  delaySeconds?: number;
  // Deduplication id; QStash drops duplicates with the same id.
  deduplicationId?: string;
  // Max retry attempts before the message is considered failed.
  retries?: number;
}

/**
 * Publishes a JSON job to an internal /api/jobs/* endpoint. QStash will POST it
 * back to us (with a signed header) and retry on non-2xx responses.
 */
export async function enqueueJob(
  path: string,
  body: unknown,
  options: EnqueueOptions = {},
): Promise<void> {
  await qstash.publishJSON({
    url: `${baseUrl()}${path}`,
    body,
    ...(options.delaySeconds ? { delay: options.delaySeconds } : {}),
    ...(options.deduplicationId
      ? { deduplicationId: options.deduplicationId }
      : {}),
    retries: options.retries ?? 3,
  });
}
