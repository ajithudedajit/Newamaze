import { NextResponse } from "next/server";
import { ContentStatus, NotificationType, OpportunityType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyJobRequest, JobVerificationError } from "@/server/jobs/verify";
import { enqueueJob } from "@/lib/qstash";
import {
  REMINDER_WINDOWS_HOURS,
  deadlineDedupeKey,
} from "@/server/notifications/dedupe";

export const runtime = "nodejs";

// Scheduled job (QStash schedule, e.g. hourly). For each reminder window finds
// PUBLISHED opportunities whose deadline falls in that window and enqueues a
// fan-out job. Dedupe keys ensure each (content, window) reminder is sent once.
export async function POST(req: Request) {
  try {
    await verifyJobRequest(req);
  } catch (error) {
    if (error instanceof JobVerificationError) {
      return NextResponse.json({ error: error.message }, { status: 401 });
    }
    throw error;
  }

  const now = Date.now();
  void now;
  let enqueued = 0;

  for (const windowHours of REMINDER_WINDOWS_HOURS) {
    // Target the hour-wide slice ending at exactly `windowHours` from now, so an
    // hourly schedule covers each deadline once per window.
    const windowEnd = new Date(now + windowHours * 3600 * 1000);
    const windowStart = new Date(windowEnd.getTime() - 3600 * 1000);

    const opportunities = await prisma.opportunity.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        deadline: { gt: windowStart, lte: windowEnd },
      },
      select: { id: true, title: true, type: true, deadline: true },
      take: 500,
    });

    for (const opp of opportunities) {
      const type =
        opp.type === OpportunityType.HACKATHON
          ? NotificationType.HACKATHON_DEADLINE
          : NotificationType.INTERNSHIP_DEADLINE;

      await enqueueJob(
        "/api/jobs/fanout",
        {
          notificationType: type,
          title: `Deadline approaching: ${opp.title}`,
          body: `"${opp.title}" closes on ${opp.deadline.toISOString().slice(0, 10)}.`,
          data: { opportunityId: opp.id, windowHours },
          dedupeKey: deadlineDedupeKey(opp.id, windowHours),
          cursor: null,
        },
        { deduplicationId: `scan:${deadlineDedupeKey(opp.id, windowHours)}` },
      );
      enqueued += 1;
    }
  }

  return NextResponse.json({ ok: true, enqueued });
}
