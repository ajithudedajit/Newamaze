import { Redis } from "@upstash/redis";

// HTTP-based Redis client, safe for Vercel serverless (no persistent sockets).
export const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});
