import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "@/lib/redis";

// Sliding-window limiters with separate buckets per concern. Analytics is
// disabled to avoid extra round-trips on the hot path. All limiters share the
// same Redis instance but use distinct prefixes so buckets never collide.
export const rateLimiters = {
  auth: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "60 s"),
    prefix: "rl:auth",
    analytics: false,
  }),
  content: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(10, "60 s"),
    prefix: "rl:content",
    analytics: false,
  }),
  upload: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "60 s"),
    prefix: "rl:upload",
    analytics: false,
  }),
  search: new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(30, "60 s"),
    prefix: "rl:search",
    analytics: false,
  }),
} as const;

export type RateLimitBucket = keyof typeof rateLimiters;

export class RateLimitError extends Error {
  constructor(public readonly retryAfterSeconds: number) {
    super("Rate limit exceeded");
    this.name = "RateLimitError";
  }
}

/**
 * Enforces a rate limit for the given bucket and identifier. Throws
 * RateLimitError when the caller is over the limit.
 */
export async function enforceRateLimit(
  bucket: RateLimitBucket,
  identifier: string,
): Promise<void> {
  const { success, reset } = await rateLimiters[bucket].limit(identifier);
  if (!success) {
    const retryAfter = Math.max(1, Math.ceil((reset - Date.now()) / 1000));
    throw new RateLimitError(retryAfter);
  }
}
