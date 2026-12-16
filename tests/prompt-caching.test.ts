import assert from "node:assert/strict";
import test from "node:test";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import {
  ASSUMED_CACHE_HIT_RATE,
  computeCombinedOptimization,
  optimizeWorkloadPromptCaching,
} from "@/lib/prompt-caching";
import { recommendModelsForWorkload } from "@/lib/recommendations";

function evaluateWorkload(overrides: {
  id?: string;
  index?: number;
  provider?: WorkloadResult["provider"];
  model?: string;
  monthlyRequests?: string;
  inputTokens?: string;
  outputTokens?: string;
  taskType?: WorkloadResult["taskType"];
  qualityRequirement?: WorkloadResult["qualityRequirement"];
  repeatedPrefixPercentage?: string;
}): WorkloadResult {
  const w = createDefaultWorkload(overrides.id ?? "1");
  if (overrides.provider) w.provider = overrides.provider;
  if (overrides.model) w.model = overrides.model;
  w.monthlyRequests = overrides.monthlyRequests ?? "10000";
  w.inputTokens = overrides.inputTokens ?? "2000";
  w.outputTokens = overrides.outputTokens ?? "500";
  if (overrides.taskType) w.taskType = overrides.taskType;
  if (overrides.qualityRequirement) {
    w.qualityRequirement = overrides.qualityRequirement;
  }
  w.repeatedPrefixPercentage = overrides.repeatedPrefixPercentage ?? "0";

  const { result } = validateAndCalculateWorkload(w, overrides.index ?? 0);
  assert.ok(result, "Expected valid workload result");
  return result;
}

test("returns zero caching savings with explanation when repeated prefix percentage is zero", () => {
  const workload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "5000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
  });

  const rec = recommendModelsForWorkload(workload);
  const caching = optimizeWorkloadPromptCaching(workload, rec);

  assert.equal(caching.isCachingApplied, false);
  assert.equal(caching.eligibleRepeatedInputTokens, 0);
  assert.equal(caching.estimatedCachedInputTokens, 0);
  assert.equal(caching.regularInputTokens, caching.totalMonthlyInputTokens);
  assert.equal(caching.monthlyCachingSavings, 0);
  assert.equal(caching.annualCachingSavings, 0);
  assert.equal(caching.optimizedInputCost, caching.originalInputCost);
  assert.ok(caching.reasonOrCondition.includes("0%"));
});

test("returns zero caching savings when selected model does not support cached input pricing", () => {
  // Mistral Small 4 and Ministral 3 do not list cached input pricing
  const workload = evaluateWorkload({
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
  });

  const rec = recommendModelsForWorkload(workload);
  assert.equal(rec.hasCheaperAlternative, false);

  const caching = optimizeWorkloadPromptCaching(workload, rec);
  assert.equal(caching.selectedModelId, "ministral-3-3b-25-12");
  assert.equal(caching.isCachingApplied, false);
  assert.equal(caching.cachedInputRatePerMillion, null);
  assert.equal(caching.eligibleRepeatedInputTokens, 0);
  assert.equal(caching.estimatedCachedInputTokens, 0);
  assert.equal(caching.monthlyCachingSavings, 0);
  assert.equal(caching.annualCachingSavings, 0);
  assert.ok(
    caching.reasonOrCondition.includes("does not have official cached input"),
  );
});

test("enforces model-specific minimum cacheable prefix lengths", () => {
  // Claude Haiku 5.5 has a 512-token minimum prefix; 1000 * 40% = 400 tokens < 512
  const haikuTooShort = evaluateWorkload({
    provider: "Anthropic",
    model: "claude-haiku-5-5",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "200",
    repeatedPrefixPercentage: "40",
  });
  const haikuTooShortRec = recommendModelsForWorkload(haikuTooShort);
  const haikuTooShortCaching = optimizeWorkloadPromptCaching(
    haikuTooShort,
    haikuTooShortRec,
  );
  assert.equal(haikuTooShortCaching.isCachingApplied, false);
  assert.equal(haikuTooShortCaching.monthlyCachingSavings, 0);
  assert.ok(haikuTooShortCaching.reasonOrCondition.includes("512"));

  // Gemini 4 Carbon has a 4,096-token minimum prefix; 5000 * 50% = 2,500 tokens < 4,096
  // When it switches to Gemini 4 Hydrogen (also 4,096 min) or stays, 2,500 < 4,096
  const geminiTooShort = evaluateWorkload({
    provider: "Google Gemini",
    model: "gemini-4-hydrogen",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "5000",
    outputTokens: "500",
    repeatedPrefixPercentage: "50",
  });
  const geminiTooShortRec = recommendModelsForWorkload(geminiTooShort);
  const geminiTooShortCaching = optimizeWorkloadPromptCaching(
    geminiTooShort,
    geminiTooShortRec,
  );
  assert.equal(geminiTooShortCaching.isCachingApplied, false);
  assert.equal(geminiTooShortCaching.monthlyCachingSavings, 0);
  assert.ok(geminiTooShortCaching.reasonOrCondition.includes("4,096"));
});

test("calculates valid prompt caching tokens, write surcharges, input costs, and keeps output costs unchanged", () => {
  // Anthropic Claude Opus 5.5 retained as Frontier Coding? No, DeepSeek V4 Pro ($1.32/$3.96) is cheaper Frontier Code.
  // Use DeepSeek V4 Pro directly ($1.32 in, $3.96 out, $0.044 cached, 64-token min, 1.0x write)
  // 10,000 req * 2,000 in = 20,000,000 input tokens; 10,000 req * 500 out = 5,000,000 output tokens
  // Repeated prefix = 50% (1,000 tokens/req >= 64)
  // Eligible = 10,000,000; Cached reads (80%) = 8,000,000; Cache writes (20%) = 2,000,000
  // Regular input tokens = 20,000,000 - 8,000,000 = 12,000,000 (10M non-repeated + 2M cache write at 1.0x)
  // Original input cost = 20 * $1.32 = $26.40
  // Optimized input cost = 12 * $1.32 + 8 * $0.044 = $15.84 + $0.352 = $16.192
  // Monthly savings = $26.40 - $16.192 = $10.208; Output cost stays 5 * $3.96 = $19.80
  const deepseekWorkload = evaluateWorkload({
    provider: "DeepSeek",
    model: "deepseek-v4-pro",
    taskType: "Code Generation",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "50",
  });
  const rec = recommendModelsForWorkload(deepseekWorkload);
  assert.equal(rec.hasCheaperAlternative, false);

  const caching = optimizeWorkloadPromptCaching(deepseekWorkload, rec);
  assert.equal(caching.isCachingApplied, true);
  assert.equal(caching.assumedCacheHitRate, ASSUMED_CACHE_HIT_RATE);
  assert.equal(caching.totalMonthlyInputTokens, 20_000_000);
  assert.equal(caching.eligibleRepeatedInputTokens, 10_000_000);
  assert.equal(caching.estimatedCachedInputTokens, 8_000_000);
  assert.equal(caching.regularInputTokens, 12_000_000);
  assert.ok(Math.abs((caching.originalInputCost ?? 0) - 26.4) < 1e-9);
  assert.ok(Math.abs((caching.optimizedInputCost ?? 0) - 16.192) < 1e-9);
  assert.ok(Math.abs(caching.monthlyCachingSavings - 10.208) < 1e-9);
  assert.ok(Math.abs(caching.annualCachingSavings - 10.208 * 12) < 1e-9);
  assert.ok(Math.abs((caching.outputCost ?? 0) - 19.8) < 1e-9);

  // Also test OpenAI 1.25x cache write multiplier: GPT-6 Luna ($0.10 in, $0.50 out, $0.01 cached, 1,024-token min)
  // 10,000 req * 2,000 in = 20,000,000; 80% prefix => 1,600 tokens/req (>= 1,024)
  // Eligible = 16,000,000; Cached (80%) = 12,800,000; Writes (20%) = 3,200,000 at 1.25x ($0.125/1M); Non-repeated = 4,000,000 ($0.10/1M)
  // Original input cost = 20 * $0.10 = $2.00
  // Optimized input cost = 4 * $0.10 + 3.2 * $0.125 + 12.8 * $0.01 = $0.40 + $0.40 + $0.128 = $0.928
  // Savings = $2.00 - $0.928 = $1.072 / mo
  const lunaWorkload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6-luna",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
  });
  const lunaRec = recommendModelsForWorkload(lunaWorkload);
  const lunaCaching = optimizeWorkloadPromptCaching(lunaWorkload, lunaRec);
  assert.equal(lunaCaching.isCachingApplied, true);
  assert.equal(lunaCaching.cacheWriteMultiplier, 1.25);
  assert.ok(Math.abs((lunaCaching.originalInputCost ?? 0) - 2.0) < 1e-9);
  assert.ok(Math.abs((lunaCaching.optimizedInputCost ?? 0) - 0.928) < 1e-9);
  assert.ok(Math.abs(lunaCaching.monthlyCachingSavings - 1.072) < 1e-9);
});

test("applies model switching first then prompt caching without double-counting across multiple workloads", () => {
  // Workload 1: OpenAI GPT-6.3 Astra ($8/$40), Chat, Must stay frontier
  // 10,000 req * 10,000 in (100M) + 10,000 * 1,000 out (10M), 50% repeated prefix (5,000 tokens/req)
  // Baseline = 100 * $8 + 10 * $40 = $800 + $400 = $1,200.00/mo
  // Step 1 Model Switch -> Gemini 4 Hydrogen ($1.50/$7.50, $0.075 cached, 4,096 min, 1.25x write)
  //   Post-switch cost = 100 * $1.50 + 10 * $7.50 = $150 + $75 = $225.00/mo (Model switch savings = $975.00/mo)
  // Step 2 Prompt Caching on Gemini 4 Hydrogen (prefix = 5,000 >= 4,096):
  //   Original input cost (post-switch) = $150.00
  //   Eligible = 50M; Cached (80%) = 40M @ $0.075 ($3.00); Write (20%) = 10M @ 1.25 * $1.50 ($18.75); Non-repeated = 50M @ $1.50 ($75.00)
  //   Optimized input cost = $75.00 + $18.75 + $3.00 = $96.75
  //   Caching savings = $150.00 - $96.75 = $53.25/mo (Output stays $75.00)
  //   Final monthly cost = $96.75 + $75.00 = $171.75/mo
  //   Notice: $975.00 + $53.25 = $1,028.25 = $1,200.00 - $171.75 (zero double-counting!)
  const w1 = evaluateWorkload({
    id: "1",
    index: 0,
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "10000",
    outputTokens: "1000",
    repeatedPrefixPercentage: "50",
  });

  // Workload 2: Mistral Ministral 3 ($0.10/$0.10), Classification / Extraction, Good enough is fine
  // 10,000 req * 1,000 in (10M) + 500 out (5M), 80% repeated prefix
  // Baseline = $1.00 + $0.50 = $1.50/mo; no cheaper model AND no caching support => final = $1.50/mo
  const w2 = evaluateWorkload({
    id: "2",
    index: 1,
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
  });

  const combined = combineWorkloadResults([w1, w2]);
  const summary = computeCombinedOptimization(combined);

  // Baseline stays unchanged
  assert.ok(Math.abs(summary.baselineMonthlyCost - 1201.5) < 1e-9);
  assert.ok(Math.abs(summary.postModelSwitchMonthlyCost - 226.5) < 1e-9);
  assert.ok(Math.abs(summary.finalOptimizedMonthlyCost - 173.25) < 1e-9);

  // Separate savings contributions
  assert.ok(Math.abs(summary.modelSwitchingMonthlySavings - 975.0) < 1e-9);
  assert.ok(Math.abs(summary.promptCachingMonthlySavings - 53.25) < 1e-9);
  assert.ok(Math.abs(summary.totalMonthlySavings - 1028.25) < 1e-9);
  assert.ok(
    Math.abs(
      summary.modelSwitchingMonthlySavings +
        summary.promptCachingMonthlySavings -
        summary.totalMonthlySavings,
    ) < 1e-9,
  );
  assert.ok(
    Math.abs(
      summary.baselineMonthlyCost -
        summary.finalOptimizedMonthlyCost -
        summary.totalMonthlySavings,
    ) < 1e-9,
  );

  // Token totals preserve workload separation
  assert.equal(summary.cachedWorkloadCount, 1);
  assert.equal(summary.totalMonthlyInputTokens, 110_000_000);
  assert.equal(summary.totalEligibleRepeatedInputTokens, 50_000_000);
  assert.equal(summary.totalEstimatedCachedInputTokens, 40_000_000);
  assert.equal(summary.totalRegularInputTokens, 70_000_000);
});
