import { Receiver } from "@upstash/qstash";
import { redis } from "@/lib/redis";

// Verifies QStash request signatures, the message timestamp, and protects
// against replay by recording processed message ids in Redis.
const receiver = new Receiver({
  currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY!,
  nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY!,
});

export class JobVerificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JobVerificationError";
  }
}

// Max age of an accepted job request; older requests are rejected as stale.
const MAX_AGE_MS = 5 * 60 * 1000;
const REPLAY_TTL_SECONDS = 24 * 60 * 60;

export interface VerifiedJob<T = unknown> {
  body: string;
  json: T;
  messageId: string;
  // Number of prior retries reported by QStash (0 on first delivery).
  retried: number;
}

/**
 * Verifies an incoming QStash request. Throws JobVerificationError on bad
 * signature, stale timestamp, or replay. Reads the body exactly once and
 * returns it both raw and parsed as JSON.
 */
export async function verifyJobRequest<T = unknown>(
  req: Request,
): Promise<VerifiedJob<T>> {
  const signature = req.headers.get("Upstash-Signature");
  if (!signature) {
    throw new JobVerificationError("Missing signature");
  }

  const body = await req.text();

  const valid = await receiver.verify({ signature, body }).catch(() => false);
  if (!valid) {
    throw new JobVerificationError("Invalid signature");
  }

  // Timestamp check (QStash sets Upstash-Message-Id and a timestamp header).
  const timestampHeader = req.headers.get("Upstash-Message-Timestamp");
  if (timestampHeader) {
    const ts = Number(timestampHeader) * 1000;
    if (!Number.isFinite(ts) || Date.now() - ts > MAX_AGE_MS) {
      throw new JobVerificationError("Stale request");
    }
  }

  const messageId = req.headers.get("Upstash-Message-Id") ?? "";
  if (!messageId) {
    throw new JobVerificationError("Missing message id");
  }

  // Replay protection: SET NX on the message id.
  const key = `job:seen:${messageId}`;
  const firstSeen = await redis.set(key, "1", { nx: true, ex: REPLAY_TTL_SECONDS });
  if (firstSeen === null) {
    throw new JobVerificationError("Replay detected");
  }

  let json: T;
  try {
    json = JSON.parse(body) as T;
  } catch {
    throw new JobVerificationError("Invalid JSON body");
  }

  const retriedHeader = req.headers.get("Upstash-Retried");
  const retried = retriedHeader ? Number(retriedHeader) || 0 : 0;

  return { body, json, messageId, retried };
}
