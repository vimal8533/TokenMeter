import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { hashClientIp } from "@/lib/database-guards";
import {
  HARD_DAILY_SPEND_CAP_USD,
  MAX_REQUESTS_PER_IP,
  estimateMaxRequestCostUsd,
  reconcileExtractionCost,
  reserveExtractionBudget,
} from "@/lib/extraction-guard";
import {
  createDefaultWorkload,
  validateAndCalculateWorkload,
} from "@/lib/calculator";
import {
  ExtractRequestSchema,
  ExtractedWorkloadsPayloadSchema,
  MAX_DESCRIPTION_LENGTH,
  buildExtractionSystemInstruction,
  matchCatalogModel,
  toCalculatorWorkloads,
} from "@/lib/extraction-schema";

test("validates description bounds up to 3,000 characters", () => {
  assert.equal(ExtractRequestSchema.safeParse({ description: "" }).success, false);
  assert.equal(
    ExtractRequestSchema.safeParse({ description: "   " }).success,
    false,
  );
  assert.equal(
    ExtractRequestSchema.safeParse({
      description: "a".repeat(MAX_DESCRIPTION_LENGTH + 1),
    }).success,
    false,
  );
  assert.equal(
    ExtractRequestSchema.safeParse({
      description: "Customer support chatbot with 10,000 requests/mo",
    }).success,
    true,
  );
});

test("hashes client IP keys deterministically without retaining the raw address", () => {
  const first = hashClientIp("203.0.113.8");
  assert.equal(first, hashClientIp("203.0.113.8"));
  assert.notEqual(first, hashClientIp("203.0.113.9"));
  assert.equal(first.includes("203.0.113.8"), false);
});

test("maps extracted workloads without inventing missing numbers or replacing unavailable models", () => {
  const payload = ExtractedWorkloadsPayloadSchema.parse({
    workloads: [
      {
        provider: "OpenAI",
        requestedModelName: "GPT-6.2 Sol",
        modelId: "gpt-6.2-sol",
        monthlyRequests: 40000,
        inputTokensPerRequest: 500,
        outputTokensPerRequest: 200,
        taskType: "Chat",
        qualityRequirement: "Good enough is fine",
        repeatedPrefixPercentage: 25,
        batchEligiblePercentage: null,
        inferredFields: ["taskType", "qualityRequirement", "batchEligiblePercentage"],
      },
      {
        provider: "Anthropic",
        requestedModelName: "Claude 3.7 Sonnet",
        modelId: "claude-sonnet-5-5",
        monthlyRequests: 15000,
        inputTokensPerRequest: 600,
        outputTokensPerRequest: 250,
        taskType: "Summarisation",
        qualityRequirement: "Good enough is fine",
        repeatedPrefixPercentage: 10,
        batchEligiblePercentage: 50,
        inferredFields: ["taskType", "qualityRequirement"],
      },
      {
        provider: null,
        requestedModelName: null,
        modelId: null,
        monthlyRequests: null,
        inputTokensPerRequest: null,
        outputTokensPerRequest: null,
        taskType: "Summarisation",
        qualityRequirement: null,
        repeatedPrefixPercentage: null,
        batchEligiblePercentage: 80,
        inferredFields: ["monthlyRequests", "taskType"],
      },
    ],
  });

  const result = toCalculatorWorkloads(payload, 1);
  assert.equal(result.length, 3);

  // 1. Supported model matches cleanly
  assert.equal(result[0].provider, "OpenAI");
  assert.equal(result[0].model, "gpt-6.2-sol");
  assert.equal(result[0].unavailableRequestedModel, undefined);
  assert.equal(result[0].monthlyRequests, "40000");
  assert.equal(result[0].inputTokens, "500");
  assert.equal(result[0].outputTokens, "200");
  assert.equal(result[0].repeatedPrefixPercentage, "25");
  assert.equal(result[0].batchEligiblePercentage, "0");
  assert.deepEqual(result[0].aiInferredFields, [
    "taskType",
    "qualityRequirement",
  ]);
  assert.deepEqual(result[0].missingFields, ["batchEligiblePercentage"]);

  // 2. Unavailable requested model is preserved and NOT silently replaced, even if modelId was suggested
  assert.equal(result[1].provider, "Anthropic");
  assert.equal(result[1].model, "");
  assert.equal(result[1].unavailableRequestedModel, "Claude 3.7 Sonnet");
  assert.equal(result[1].monthlyRequests, "15000");
  assert.equal(result[1].inputTokens, "600");
  assert.equal(result[1].outputTokens, "250");
  assert.equal(result[1].repeatedPrefixPercentage, "10");
  assert.equal(result[1].batchEligiblePercentage, "50");
  assert.deepEqual(result[1].aiInferredFields, [
    "taskType",
    "qualityRequirement",
  ]);

  // Calculation is blocked until user selects a valid supported model
  const blockedCheck = validateAndCalculateWorkload(result[1], 1);
  assert.equal(blockedCheck.result, null);
  assert.ok(blockedCheck.errors.model.includes("Claude 3.7 Sonnet"));

  // Once user picks a supported model manually, calculation succeeds
  const resolved = {
    ...result[1],
    model: "claude-sonnet-5-5",
    unavailableRequestedModel: undefined,
  };
  const resolvedCheck = validateAndCalculateWorkload(resolved, 1);
  assert.ok(resolvedCheck.result);
  assert.ok(resolvedCheck.result.costs);
  assert.equal(resolvedCheck.errors.model, "");

  // 3. Workload with no model mentioned leaves missing numeric fields blank
  assert.equal(result[2].provider, "OpenAI");
  assert.equal(result[2].model, "gpt-6.3-astra");
  assert.equal(result[2].unavailableRequestedModel, undefined);
  assert.equal(result[2].monthlyRequests, "");
  assert.equal(result[2].inputTokens, "");
  assert.equal(result[2].outputTokens, "");
  assert.equal(result[2].batchEligiblePercentage, "80");
  assert.deepEqual(result[2].aiInferredFields, ["taskType"]);
  assert.ok(result[2].missingFields?.includes("monthlyRequests"));
  assert.ok(result[2].missingFields?.includes("inputTokens"));
  assert.ok(result[2].missingFields?.includes("outputTokens"));
  assert.ok(result[2].missingFields?.includes("model"));
});

test("matches catalog models by display name or model ID and rejects unavailable names", () => {
  assert.equal(
    matchCatalogModel("GPT-6.2 Sol", "OpenAI")?.modelId,
    "gpt-6.2-sol",
  );
  assert.equal(
    matchCatalogModel("Claude Sonnet 5.5", null)?.modelId,
    "claude-sonnet-5-5",
  );
  assert.equal(matchCatalogModel("GPT-4o", "OpenAI"), undefined);
  assert.equal(matchCatalogModel("Llama 3.3 70B", null), undefined);

  const fallbackWorkload = createDefaultWorkload("1");
  fallbackWorkload.model = "";
  fallbackWorkload.monthlyRequests = "1000";
  fallbackWorkload.inputTokens = "500";
  fallbackWorkload.outputTokens = "200";
  const check = validateAndCalculateWorkload(fallbackWorkload, 0);
  assert.equal(check.result, null);
  assert.ok(check.errors.model.includes("select a supported model"));
});

test("system instruction includes all supported catalog models", () => {
  const instruction = buildExtractionSystemInstruction();
  assert.ok(instruction.includes("gpt-6.3-astra"));
  assert.ok(instruction.includes("claude-haiku-5-5"));
  assert.ok(instruction.includes("gemini-4-carbon"));
  assert.ok(instruction.includes("mistral-large-4-0"));
  assert.ok(instruction.includes("deepseek-flash"));
  assert.ok(instruction.includes("moonshotai/Kimi-K3.1-Pro"));
});

test("enforces persistent IP rate limit and concurrency-safe daily spending cap", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tokenmeter-guard-"));
  const statePath = path.join(tempDir, "guard.json");

  try {
    const now = Date.UTC(2026, 11, 16, 10, 0, 0);

    // 1. Concurrent requests from the same IP should never exceed MAX_REQUESTS_PER_IP
    const concurrentCalls = Array.from(
      { length: MAX_REQUESTS_PER_IP + 3 },
      () =>
        reserveExtractionBudget({
          clientIp: "203.0.113.10",
          model: "gemini-3.5-flash-lite",
          promptChars: 2400,
          nowMs: now,
          statePath,
        }),
    );

    const outcomes = await Promise.all(concurrentCalls);
    const allowedCount = outcomes.filter((o) => o.allowed).length;
    const rateLimitedCount = outcomes.filter(
      (o) => !o.allowed && o.reason === "rate_limit",
    ).length;

    assert.equal(allowedCount, MAX_REQUESTS_PER_IP);
    assert.equal(rateLimitedCount, 3);

    // 2. Reconcile actual cost downward and verify state persists on disk
    const firstAllowed = outcomes.find((o) => o.allowed);
    assert.ok(firstAllowed);
    await reconcileExtractionCost({
      dateKey: firstAllowed.dateKey,
      reservedCostUsd: firstAllowed.reservedCostUsd,
      actualInputTokens: 600,
      actualOutputTokens: 150,
      model: "gemini-3.5-flash-lite",
      statePath,
    });

    const persistedRaw = await fs.readFile(statePath, "utf8");
    const persisted = JSON.parse(persistedRaw) as {
      spentUsd: number;
      dateKey: string;
    };
    assert.equal(persisted.dateKey, "2026-12-16");
    assert.ok(persisted.spentUsd > 0);
    assert.ok(persisted.spentUsd < HARD_DAILY_SPEND_CAP_USD);

    // 3. Simulate near-cap state and confirm daily_cap blocks over-budget requests
    await fs.writeFile(
      statePath,
      JSON.stringify({
        dateKey: "2026-12-16",
        spentUsd: HARD_DAILY_SPEND_CAP_USD - 0.0001,
        ipRequests: {},
      }),
      "utf8",
    );

    const overCap = await reserveExtractionBudget({
      clientIp: "203.0.113.99",
      model: "gemini-3.5-flash-lite",
      promptChars: 3000,
      nowMs: now,
      statePath,
    });
    assert.equal(overCap.allowed, false);
    assert.equal(overCap.reason, "daily_cap");

    // 4. Rolling to the next UTC day resets daily spend
    const nextDay = Date.UTC(2026, 11, 17, 0, 1, 0);
    const afterMidnight = await reserveExtractionBudget({
      clientIp: "203.0.113.99",
      model: "gemini-3.5-flash-lite",
      promptChars: 3000,
      nowMs: nextDay,
      statePath,
    });
    assert.equal(afterMidnight.allowed, true);
    assert.equal(afterMidnight.dateKey, "2026-12-17");

    // 5. Verify cost reservation estimate bounds
    const est = estimateMaxRequestCostUsd("gemini-3.5-flash-lite", 6000, 1200);
    assert.equal(est.estimatedInputTokens, 4500);
    assert.ok(est.reservedCostUsd > 0 && est.reservedCostUsd < 0.01);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
