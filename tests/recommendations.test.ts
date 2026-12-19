import assert from "node:assert/strict";
import test from "node:test";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import { QUALITY_TIER_RANK } from "@/lib/model-tiers";
import {
  computeCombinedRecommendations,
  recommendModelsForWorkload,
} from "@/lib/recommendations";

function evaluateWorkload(overrides: {
  id?: string;
  provider?: WorkloadResult["provider"];
  model?: string;
  monthlyRequests?: string;
  inputTokens?: string;
  outputTokens?: string;
  taskType?: WorkloadResult["taskType"];
  qualityRequirement?: WorkloadResult["qualityRequirement"];
  repeatedPrefixPercentage?: string;
  batchEligiblePercentage?: string;
  index?: number;
}): WorkloadResult {
  const w = createDefaultWorkload(overrides.id ?? "1");
  if (overrides.provider) w.provider = overrides.provider;
  if (overrides.model) w.model = overrides.model;
  w.monthlyRequests = overrides.monthlyRequests ?? "40000";
  w.inputTokens = overrides.inputTokens ?? "500";
  w.outputTokens = overrides.outputTokens ?? "200";
  if (overrides.taskType) w.taskType = overrides.taskType;
  if (overrides.qualityRequirement) {
    w.qualityRequirement = overrides.qualityRequirement;
  }
  if (overrides.repeatedPrefixPercentage !== undefined) {
    w.repeatedPrefixPercentage = overrides.repeatedPrefixPercentage;
  }
  if (overrides.batchEligiblePercentage !== undefined) {
    w.batchEligiblePercentage = overrides.batchEligiblePercentage;
  }

  const { result } = validateAndCalculateWorkload(w, overrides.index ?? 0);
  assert.ok(result, "Expected valid workload result");
  return result;
}

test("filters recommendations strictly by task-specific quality tier", () => {
  // Chat + "Must stay frontier" from OpenAI GPT-6.3 Astra ($8 / $40)
  // 20M input + 8M output => Astra is $480.00/mo
  const frontierChat = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
  });
  const frontierRec = recommendModelsForWorkload(frontierChat);

  assert.equal(frontierRec.hasCheaperAlternative, true);
  assert.ok(frontierRec.alternatives.length > 0 && frontierRec.alternatives.length <= 3);
  assert.ok(
    frontierRec.alternatives.every((alt) => alt.taskQualityTier === "Frontier"),
    "Only Frontier Chat models should be recommended",
  );
  // Cheapest Frontier Chat model is DeepSeek V4 Pro ($1.32/$3.96 -> $26.40 + $31.68 = $58.08/mo)
  assert.equal(frontierRec.recommendedAlternative?.modelId, "deepseek-v4-pro");
  assert.ok(Math.abs((frontierRec.optimizedMonthlyCost ?? 0) - 58.08) < 1e-9);
  assert.ok(Math.abs(frontierRec.monthlySavings - 421.92) < 1e-9);

  // Chat + "Good enough is fine" excludes ministral-3-3b-25-12 (which is Basic for Chat)
  const goodChat = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
  });
  const goodChatRec = recommendModelsForWorkload(goodChat);
  assert.ok(
    goodChatRec.alternatives.every(
      (alt) =>
        QUALITY_TIER_RANK[alt.taskQualityTier] >= QUALITY_TIER_RANK.Good &&
        alt.modelId !== "ministral-3-3b-25-12",
    ),
  );
  // Cheapest Good Chat model is Ministral 3 (14B) at $0.20/$0.20 ($5.60/mo)
  assert.ok(Math.abs((goodChatRec.optimizedMonthlyCost ?? 0) - 5.6) < 1e-9);

  // Classification / Extraction + "Good enough is fine" allows ministral-3-3b-25-12 (Good for Classification / Extraction)
  const goodExtraction = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
  });
  const goodExtractionRec = recommendModelsForWorkload(goodExtraction);
  assert.equal(
    goodExtractionRec.recommendedAlternative?.modelId,
    "ministral-3-3b-25-12",
  );
  // 20M * $0.10 + 8M * $0.10 = $2.80/mo
  assert.ok(Math.abs((goodExtractionRec.optimizedMonthlyCost ?? 0) - 2.8) < 1e-9);
});

test("selects up to 3 cheaper eligible alternatives ranked lowest-to-highest monthly cost and respects capability bounds", () => {
  const workload = evaluateWorkload({
    provider: "Anthropic",
    model: "claude-opus-5-5",
    monthlyRequests: "1000",
    inputTokens: "300000",
    outputTokens: "50000",
    taskType: "Summarisation",
    qualityRequirement: "Good enough is fine",
  });

  const rec = recommendModelsForWorkload(workload);
  assert.equal(rec.hasCheaperAlternative, true);
  assert.equal(rec.alternatives.length, 3);

  // Per-request tokens = 350,000 > 256,000, so Mistral Small 4 (256K) must be excluded
  assert.ok(
    rec.alternatives.every((alt) => alt.modelId !== "mistral-small-4-0-26-03"),
    "256K models must be excluded for 350K per-request tokens",
  );

  // Verify ascending cost ranking and metadata completeness
  for (let i = 0; i < rec.alternatives.length; i++) {
    const alt = rec.alternatives[i];
    assert.equal(alt.rank, i + 1);
    assert.equal(alt.isRecommended, i === 0);
    assert.ok(alt.reason.length > 0);
    assert.ok(alt.tradeOffs.length > 0);
    assert.ok(alt.monthlySavings > 0);
    assert.ok(Math.abs(alt.annualSavings - alt.monthlySavings * 12) < 1e-9);
    assert.ok(alt.savingsPercentage > 0 && alt.savingsPercentage < 100);
    if (i > 0) {
      assert.ok(
        alt.estimatedMonthlyCost >= rec.alternatives[i - 1].estimatedMonthlyCost - 1e-9,
      );
    }
  }
});

test("retains current model with explanation when no cheaper eligible alternative exists", () => {
  // Already on the cheapest Good Classification / Extraction model ($0.10 / $0.10)
  const alreadyCheapest = evaluateWorkload({
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
  });

  const rec = recommendModelsForWorkload(alreadyCheapest);
  assert.equal(rec.hasCheaperAlternative, false);
  assert.equal(rec.recommendedAlternative, null);
  assert.equal(rec.alternatives.length, 0);
  assert.equal(rec.optimizedMonthlyCost, rec.currentMonthlyCost);
  assert.equal(rec.monthlySavings, 0);
  assert.equal(rec.annualSavings, 0);
  assert.equal(rec.savingsPercentage, 0);
  assert.ok(
    rec.noAlternativeReason?.includes("No suitable cheaper alternative"),
  );

  // Zero-spend workload should retain current model with 0 savings and no NaN%
  const zeroRequests = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    monthlyRequests: "0",
    inputTokens: "500",
    outputTokens: "200",
    taskType: "Chat",
    qualityRequirement: "Cheapest that works",
  });
  const zeroRec = recommendModelsForWorkload(zeroRequests);
  assert.equal(zeroRec.hasCheaperAlternative, false);
  assert.equal(zeroRec.savingsPercentage, 0);
});

test("calculates combined model-switching savings across multiple workloads without caching or batch discounts", () => {
  // Workload 1: GPT-6.3 Astra ($8/$40), 40k * 500 in (20M) + 40k * 200 out (8M) => $480.00/mo
  // Prefix 80% and Batch 50% must NOT alter model-switching savings calculation
  const w1 = evaluateWorkload({
    id: "1",
    index: 0,
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    monthlyRequests: "40000",
    inputTokens: "500",
    outputTokens: "200",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    repeatedPrefixPercentage: "80",
    batchEligiblePercentage: "50",
  });

  // Workload 2: Ministral 3 ($0.10/$0.10), 10k * 1000 in (10M) + 10k * 500 out (5M) => $1.50/mo
  // No cheaper Good model for Classification / Extraction -> retains $1.50/mo
  const w2 = evaluateWorkload({
    id: "2",
    index: 1,
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
  });

  const combinedResults = combineWorkloadResults([w1, w2]);
  const summary = computeCombinedRecommendations(combinedResults);

  assert.equal(summary.pricedCount, 2);
  assert.equal(summary.unavailableCount, 0);
  assert.equal(summary.optimizedWorkloadCount, 1);

  // Current = $480.00 + $1.50 = $481.50
  // Optimized = $58.08 (deepseek-v4-pro) + $1.50 (retained) = $59.58
  // Monthly savings = $421.92; Annual savings = $5,063.04; Savings % = (421.92 / 481.5) * 100
  assert.ok(Math.abs(summary.currentMonthlyCost - 481.5) < 1e-9);
  assert.ok(Math.abs(summary.optimizedMonthlyCost - 59.58) < 1e-9);
  assert.ok(Math.abs(summary.monthlySavings - 421.92) < 1e-9);
  assert.ok(Math.abs(summary.annualSavings - 5063.04) < 1e-9);
  assert.ok(
    Math.abs(summary.savingsPercentage - (421.92 / 481.5) * 100) < 1e-9,
  );
});
