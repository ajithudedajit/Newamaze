import type { NextRequest } from "next/server";

/**
 * Resolves the client IP from proxy headers set by Vercel's edge network.
 * Falls back to a sentinel so rate limiting still applies when the IP is
 * unavailable.
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
