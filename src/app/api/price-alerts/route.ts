import { NextResponse } from "next/server";
import {
  MAX_CONVERSION_BODY_BYTES,
  PriceAlertRequestSchema,
} from "@/lib/conversions-schema";
import { createPriceDropAlert } from "@/lib/conversions-service";
import { reserveReportRateLimit } from "@/lib/reports-guard";
import { getSupabaseServerConfig } from "@/lib/supabase-server";

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  return request.headers.get("x-real-ip")?.trim() || "local";
}

export async function POST(request: Request) {
  if (!getSupabaseServerConfig()) {
    return NextResponse.json(
      {
        error:
          "Price-drop alert persistence is not configured on the server. Add SUPABASE_URL and SUPABASE_SECRET_KEY to .env.local.",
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

  if (Buffer.byteLength(rawText, "utf8") > MAX_CONVERSION_BODY_BYTES) {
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

  const parsed = PriceAlertRequestSchema.safeParse(rawJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request payload." },
      { status: 400 },
    );
  }

  const rateLimit = await reserveReportRateLimit({
    clientIp: `alert:${getClientIp(request)}`,
  });

  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          rateLimit.reason === "rate_limit"
            ? "Too many alert requests from your IP. Please wait a few minutes."
            : "Unable to verify request limits right now. Please try again.",
      },
      {
        status: rateLimit.reason === "rate_limit" ? 429 : 503,
        headers: rateLimit.retryAfterSeconds
          ? { "Retry-After": String(rateLimit.retryAfterSeconds) }
          : undefined,
      },
    );
  }

  const outcome = await createPriceDropAlert(parsed.data);
  if (!outcome.ok) {
    return NextResponse.json(
      {
        error: outcome.error,
        ...(outcome.duplicateSuppressed ? { duplicateSuppressed: true } : {}),
        ...(outcome.existingRequestId
          ? { existingRequestId: outcome.existingRequestId }
          : {}),
      },
      { status: outcome.status },
    );
  }

  return NextResponse.json(outcome.data, { status: 201 });
}
