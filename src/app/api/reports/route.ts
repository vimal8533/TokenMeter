import { NextResponse } from "next/server";
import { sendSavingsReportEmail } from "@/lib/email-service";
import { reserveReportRateLimit } from "@/lib/reports-guard";
import {
  MAX_REPORT_BODY_BYTES,
  SaveReportRequestSchema,
} from "@/lib/reports-schema";
import { createAndPersistSavingsReport } from "@/lib/reports-service";
import { getSupabaseServerConfig } from "@/lib/supabase-server";

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "local";
}

export async function POST(request: Request) {
  if (!getSupabaseServerConfig()) {
    return NextResponse.json(
      {
        error:
          "Report saving is not configured on the server. Add SUPABASE_URL and SUPABASE_SECRET_KEY to .env.local.",
      },
      { status: 503 },
    );
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 },
    );
  }

  if (Buffer.byteLength(rawText, "utf8") > MAX_REPORT_BODY_BYTES) {
    return NextResponse.json(
      { error: "Request payload exceeds the maximum allowed size." },
      { status: 413 },
    );
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = SaveReportRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid report submission payload.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const rateLimit = await reserveReportRateLimit({
    clientIp: getClientIp(request),
  });

  if (!rateLimit.allowed) {
    if (rateLimit.reason === "rate_limit") {
      return NextResponse.json(
        {
          error:
            "Too many save attempts from your IP. Please wait a few minutes before trying again.",
        },
        {
          status: 429,
          headers: rateLimit.retryAfterSeconds
            ? { "Retry-After": String(rateLimit.retryAfterSeconds) }
            : undefined,
        },
      );
    }

    return NextResponse.json(
      { error: "Unable to verify request limits right now. Please try again." },
      { status: 503 },
    );
  }

  const outcome = await createAndPersistSavingsReport(parsed.data);

  if (!outcome.ok) {
    return NextResponse.json(
      { error: outcome.error },
      { status: outcome.status },
    );
  }

  const emailDelivery = await sendSavingsReportEmail({
    recipientEmail: parsed.data.lead.email,
    report: outcome.data,
    dedupPayload: {
      workloads: parsed.data.workloads,
      simpleRoutingPercentage: parsed.data.simpleRoutingPercentage,
      committedCapacityEnabled: parsed.data.committedCapacityEnabled,
    },
    requestUrl: request.url,
  });

  return NextResponse.json(
    {
      ...outcome.data,
      emailDelivery,
    },
    { status: 201 },
  );
}
