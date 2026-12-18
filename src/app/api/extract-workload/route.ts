import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  MAX_OUTPUT_TOKENS_BOUND,
  reconcileExtractionCost,
  reserveExtractionBudget,
} from "@/lib/extraction-guard";
import {
  ExtractRequestSchema,
  ExtractedWorkloadsPayloadSchema,
  buildExtractionSystemInstruction,
  toCalculatorWorkloads,
} from "@/lib/extraction-schema";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 15_000;
const ALLOWED_GEMINI_MODELS = new Set(["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-2.5-flash-lite"]);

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

function isAbortOrTimeoutError(error: unknown, signal: AbortSignal): boolean {
  if (signal.aborted) {
    return true;
  }
  if (error instanceof Error) {
    return error.name === "AbortError" || error.message === "REQUEST_TIMEOUT";
  }
  return false;
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "AI extraction is not configured on the server. Add GEMINI_API_KEY to .env.local or use Manual input below.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > 16_384) {
      return NextResponse.json({ error: "Request body is too large. Please use a shorter description or Manual input." }, { status: 413 });
    }
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsedRequest = ExtractRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    const message =
      parsedRequest.error.issues[0]?.message ??
      "Please enter a valid workload description.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const { description } = parsedRequest.data;
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  if (!ALLOWED_GEMINI_MODELS.has(model)) {
    return NextResponse.json({ error: "Configured Gemini model is not in the approved cost catalog. Use Manual input below." }, { status: 503 });
  }
  const systemInstruction = buildExtractionSystemInstruction();
  const promptChars = systemInstruction.length + description.length;

  const reservation = await reserveExtractionBudget({
    clientIp: getClientIp(request),
    model,
    promptChars,
    maxOutputTokens: MAX_OUTPUT_TOKENS_BOUND,
  });

  if (!reservation.allowed) {
    if (reservation.reason === "rate_limit") {
      return NextResponse.json(
        {
          error:
            "Too many extraction requests from your IP. Please wait a few minutes or use Manual input below.",
        },
        {
          status: 429,
          headers: reservation.retryAfterSeconds
            ? { "Retry-After": String(reservation.retryAfterSeconds) }
            : undefined,
        },
      );
    }

    if (reservation.reason === "daily_cap") {
      return NextResponse.json(
        {
          error:
            "Daily AI extraction spending limit reached. You can continue using Manual input below.",
        },
        { status: 429 },
      );
    }

    return NextResponse.json(
      {
        error:
          "Unable to verify extraction limits right now. Please use Manual input below.",
      },
      { status: 503 },
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const ai = new GoogleGenAI({ apiKey });
    const responseJsonSchema = z.toJSONSchema(
      ExtractedWorkloadsPayloadSchema,
    ) as Record<string, unknown>;

    const timeoutPromise = new Promise<never>((_, reject) => {
      controller.signal.addEventListener(
        "abort",
        () => reject(new Error("REQUEST_TIMEOUT")),
        { once: true },
      );
    });

    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: description,
        config: {
          systemInstruction,
          temperature: 0.1,
          maxOutputTokens: MAX_OUTPUT_TOKENS_BOUND,
          responseMimeType: "application/json",
          responseJsonSchema,
          abortSignal: controller.signal,
        },
      }),
      timeoutPromise,
    ]);

    if (response.usageMetadata) {
      const actualInputTokens = response.usageMetadata.promptTokenCount ?? 0;
      const actualOutputTokens =
        (response.usageMetadata.candidatesTokenCount ?? 0) +
        (response.usageMetadata.thoughtsTokenCount ?? 0);

      await reconcileExtractionCost({
        dateKey: reservation.dateKey,
        reservedCostUsd: reservation.reservedCostUsd,
        reservationId: reservation.reservationId,
        actualInputTokens,
        actualOutputTokens,
        model,
      });
    }

    const rawText = response.text?.trim();
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "The AI service returned an empty response. Please try again or use Manual input below.",
        },
        { status: 502 },
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return NextResponse.json(
        {
          error:
            "The AI service returned invalid JSON. Please try again or use Manual input below.",
        },
        { status: 502 },
      );
    }

    const validatedPayload = ExtractedWorkloadsPayloadSchema.safeParse(parsedJson);
    if (!validatedPayload.success) {
      return NextResponse.json(
        {
          error:
            "The extracted response did not match the workload format. Please refine your description or use Manual input below.",
        },
        { status: 502 },
      );
    }

    const workloads = toCalculatorWorkloads(validatedPayload.data, 1);

    return NextResponse.json({
      workloads,
    });
  } catch (error) {
    if (isAbortOrTimeoutError(error, controller.signal)) {
      return NextResponse.json(
        {
          error:
            "Workload extraction timed out. Please try again or use Manual input below.",
        },
        { status: 504 },
      );
    }

    const safeName = error instanceof Error ? error.name : "UnknownError";
    console.error(`Workload extraction error (${safeName})`);

    return NextResponse.json(
      {
        error:
          "Unable to extract workloads right now. You can continue using Manual input below.",
      },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
