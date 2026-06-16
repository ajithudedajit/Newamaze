import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/server/auth";
import { enforceRateLimit, RateLimitError } from "@/lib/rate-limit";
import { createSignedUploadParams } from "@/lib/cloudinary";
import { uploadSignRequestSchema } from "@/server/validation/document";

export const runtime = "nodejs";

// POST /api/upload/sign — issues short-lived signed Cloudinary upload params.
// Auth-required, rate limited (upload bucket, per-user), and the requested file
// metadata is validated (PDF only, <=10MB) before any signature is issued.
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await enforceRateLimit("upload", session.user.id);
  } catch (error) {
    if (error instanceof RateLimitError) {
      return NextResponse.json(
        { error: "Too many uploads. Please slow down." },
        { status: 429, headers: { "Retry-After": String(error.retryAfterSeconds) } },
      );
    }
    throw error;
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = uploadSignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid file", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  const params = createSignedUploadParams();
  return NextResponse.json(params);
}
