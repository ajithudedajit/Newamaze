import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/server/auth";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request-ip";
import { listOpportunities } from "@/server/services/opportunity.service";
import { opportunityQuerySchema } from "@/server/validation/opportunity";

// Prisma requires the Node.js runtime.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/opportunities — public, server-filtered, cursor-paginated search.
export async function GET(req: NextRequest) {
  // Rate limit by user when authenticated, otherwise by IP.
  const session = await auth();
  const identifier = session?.user?.id ?? `ip:${getClientIp(req)}`;

  try {
    await enforceRateLimit("search", identifier);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } },
      );
    }
    throw error;
  }

  const { searchParams } = new URL(req.url);
  const parsed = opportunityQuerySchema.safeParse({
    q: searchParams.get("q") ?? undefined,
    type: searchParams.get("type") ?? undefined,
    cursor: searchParams.get("cursor") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const result = await listOpportunities(parsed.data);
  return NextResponse.json(result);
}
