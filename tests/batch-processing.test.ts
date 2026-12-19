import assert from "node:assert/strict";
import test from "node:test";
import {
  computeCombinedBatchOptimization,
  optimizeWorkloadBatchProcessing,
  supportsCachingAndBatchStacking,
} from "@/lib/batch-processing";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import {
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
  batchEligiblePercentage?: string;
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
  w.batchEligiblePercentage = overrides.batchEligiblePercentage ?? "0";

  const { result } = validateAndCalculateWorkload(w, overrides.index ?? 0);
  assert.ok(result, "Expected valid workload result");
  return result;
}

test("evaluates batch processing on the recommended post-switch model", () => {
  // OpenAI GPT-6.3 Astra ($8/$40), Classification / Extraction, Good enough is fine
  // Model switching recommends Mistral Ministral 3 (3B) ($0.10/$0.10 -> batch $0.05/$0.05)
  // 10,000 req * 1,000 in (10M) + 500 out (5M), 0% caching, 100% batch eligible
  // Post-switch cost = 10 * $0.10 + 5 * $0.10 = $1.50/mo
  // Full batch cost on Ministral 3 = 10 * $0.05 + 5 * $0.05 = $0.75/mo (batch savings = $0.75/mo)
  const workload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "100",
  });

  const rec = recommendModelsForWorkload(workload);
  assert.equal(rec.recommendedAlternative?.modelId, "ministral-3-3b-25-12");

  const caching = optimizeWorkloadPromptCaching(workload, rec);
  const batch = optimizeWorkloadBatchProcessing(workload, caching);

  assert.equal(batch.selectedModelId, "ministral-3-3b-25-12");
  assert.equal(batch.switchedFromModelSwitching, true);
  assert.equal(batch.totalMonthlyRequests, 10_000);
  assert.equal(batch.batchEligibleRequests, 10_000);
  assert.equal(batch.regularRequests, 0);
  assert.equal(batch.isBatchApplied, true);
  assert.ok(Math.abs((batch.costBeforeBatch ?? 0) - 1.5) < 1e-9);
  assert.ok(Math.abs((batch.costAfterBatch ?? 0) - 0.75) < 1e-9);
  assert.ok(Math.abs(batch.monthlyBatchSavings - 0.75) < 1e-9);
  assert.ok(Math.abs(batch.annualBatchSavings - 9.0) < 1e-9);
});

test("returns zero batch savings with clear reason for unsupported or standard-rate batch models", () => {
  // DeepSeek V4.1 Flash does not offer a Batch API (batch rates are null)
  const deepseek = evaluateWorkload({
    provider: "DeepSeek",
    model: "deepseek-flash",
    taskType: "Code Generation",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    batchEligiblePercentage: "100",
  });
  const deepseekRec = recommendModelsForWorkload(deepseek);
  const deepseekCaching = optimizeWorkloadPromptCaching(deepseek, deepseekRec);
  const deepseekBatch = optimizeWorkloadBatchProcessing(
    deepseek,
    deepseekCaching,
  );

  assert.equal(deepseekBatch.isBatchApplied, false);
  assert.equal(deepseekBatch.monthlyBatchSavings, 0);
  assert.equal(deepseekBatch.annualBatchSavings, 0);
  assert.equal(deepseekBatch.costAfterBatch, deepseekBatch.costBeforeBatch);
  assert.ok(deepseekBatch.reasonOrCondition.includes("does not offer a Batch"));

  // Together AI serverless text models run batch at standard rates (0% discount)
  const together = evaluateWorkload({
    provider: "Together AI",
    model: "MiniMaxAI/MiniMax-M3.1-Flash",
    taskType: "Chat",
    qualityRequirement: "Cheapest that works",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    batchEligiblePercentage: "100",
  });
  // Retained if already among cheapest or test directly against Together AI workload caching
  const togetherRec = recommendModelsForWorkload(together);
  if (together.modelId === "MiniMaxAI/MiniMax-M3.1-Flash" && !togetherRec.hasCheaperAlternative) {
    const togetherCaching = optimizeWorkloadPromptCaching(together, togetherRec);
    const togetherBatch = optimizeWorkloadBatchProcessing(
      together,
      togetherCaching,
    );
    assert.equal(togetherBatch.isBatchApplied, false);
    assert.equal(togetherBatch.monthlyBatchSavings, 0);
  } else {
    // Directly evaluate caching + batch on GLM-5.3 as retained model
    const glmWorkload = evaluateWorkload({
      provider: "Together AI",
      model: "zai-org/GLM-5.3",
      taskType: "Chat",
      qualityRequirement: "Good enough is fine",
      batchEligiblePercentage: "100",
    });
    const glmBatch = optimizeWorkloadBatchProcessing(glmWorkload, {
      workloadId: glmWorkload.id,
      workloadIndex: glmWorkload.index,
      selectedProvider: "Together AI",
      selectedModelId: "zai-org/GLM-5.3",
      selectedModelDisplayName: "GLM-5.3",
      switchedFromModelSwitching: false,
      repeatedPrefixPercentage: 0,
      repeatedPrefixTokensPerRequest: 0,
      minPrefixTokens: null,
      cacheWriteMultiplier: 1,
      assumedCacheHitRate: 0.8,
      cachedInputRatePerMillion: 0.234,
      standardInputRatePerMillion: 1.26,
      totalMonthlyInputTokens: glmWorkload.totalInputTokens,
      eligibleRepeatedInputTokens: 0,
      estimatedCachedInputTokens: 0,
      cacheWriteTokens: 0,
      regularInputTokens: glmWorkload.totalInputTokens,
      baselineMonthlyCost: glmWorkload.costs?.monthlyCost ?? 0,
      postSwitchMonthlyCost: glmWorkload.costs?.monthlyCost ?? 0,
      modelSwitchingSavings: 0,
      originalInputCost: glmWorkload.costs?.inputCost ?? 0,
      optimizedInputCost: glmWorkload.costs?.inputCost ?? 0,
      outputCost: glmWorkload.costs?.outputCost ?? 0,
      finalMonthlyCost: glmWorkload.costs?.monthlyCost ?? 0,
      monthlyCachingSavings: 0,
      annualCachingSavings: 0,
      isCachingApplied: false,
      reasonOrCondition: "Repeated Prefix Percentage is 0%",
    });
    assert.equal(glmBatch.isBatchApplied, false);
    assert.equal(glmBatch.monthlyBatchSavings, 0);
    assert.ok(glmBatch.reasonOrCondition.includes("standard rates"));
  }
});

test("handles 0% and 100% batch eligibility accurately", () => {
  const zeroBatch = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6-luna",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
  });
  const zeroRec = recommendModelsForWorkload(zeroBatch);
  const zeroCaching = optimizeWorkloadPromptCaching(zeroBatch, zeroRec);
  const zeroResult = optimizeWorkloadBatchProcessing(zeroBatch, zeroCaching);

  assert.equal(zeroResult.isBatchApplied, false);
  assert.equal(zeroResult.batchEligibleRequests, 0);
  assert.equal(zeroResult.regularRequests, 10_000);
  assert.equal(zeroResult.monthlyBatchSavings, 0);
  assert.equal(zeroResult.costAfterBatch, zeroResult.costBeforeBatch);

  // Full 100% batch on OpenAI GPT-6 Luna ($0.10/$0.50 -> batch $0.05/$0.25)
  // 20M in + 5M out => standard = $2.00 + $2.50 = $4.50; batch = $1.00 + $1.25 = $2.25
  const fullBatch = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6-luna",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "100",
  });
  const fullRec = recommendModelsForWorkload(fullBatch);
  const fullCaching = optimizeWorkloadPromptCaching(fullBatch, fullRec);
  const fullResult = optimizeWorkloadBatchProcessing(fullBatch, fullCaching);

  assert.equal(fullResult.isBatchApplied, true);
  assert.equal(fullResult.batchEligibleRequests, 10_000);
  assert.equal(fullResult.regularRequests, 0);
  assert.ok(Math.abs((fullResult.costBeforeBatch ?? 0) - 4.5) < 1e-9);
  assert.ok(Math.abs((fullResult.costAfterBatch ?? 0) - 2.25) < 1e-9);
  assert.ok(Math.abs(fullResult.monthlyBatchSavings - 2.25) < 1e-9);
});

test("prevents double-counting between prompt caching and batch processing according to official provider stacking rules", () => {
  assert.equal(supportsCachingAndBatchStacking("Anthropic"), true);
  assert.equal(supportsCachingAndBatchStacking("OpenAI"), false);
  assert.equal(supportsCachingAndBatchStacking("Google Gemini"), false);
  assert.equal(supportsCachingAndBatchStacking("Mistral AI"), false);

  // 1. Non-stacking OpenAI GPT-6 Luna with 80% repeated prefix AND 50% batch eligible:
  // Baseline = $2.00 in + $2.50 out = $4.50/mo
  // After Prompt Caching = $0.928 in + $2.50 out = $3.428/mo (caching savings = $1.072/mo)
  // Non-stacking Batch on 50% slice:
  //   50% regular stays on caching => 0.5 * $3.428 = $1.714
  //   50% batch uses batch rates without caching => 0.5 * ($1.00 + $1.25) = $1.125
  //   Cost after batch = $1.714 + $1.125 = $2.839 (batch savings = $3.428 - $2.839 = $0.589)
  //   Check no double-counting: $1.072 + $0.589 = $1.661 === $4.50 - $2.839!
  const luna = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6-luna",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
    batchEligiblePercentage: "50",
  });
  const lunaRec = recommendModelsForWorkload(luna);
  assert.equal(lunaRec.hasCheaperAlternative, false);
  const lunaCaching = optimizeWorkloadPromptCaching(luna, lunaRec);
  const lunaBatch = optimizeWorkloadBatchProcessing(luna, lunaCaching);

  assert.equal(lunaBatch.isBatchApplied, true);
  assert.ok(Math.abs((lunaBatch.costBeforeBatch ?? 0) - 3.428) < 1e-9);
  assert.ok(Math.abs((lunaBatch.costAfterBatch ?? 0) - 2.839) < 1e-9);
  assert.ok(Math.abs(lunaBatch.monthlyBatchSavings - 0.589) < 1e-9);

  // 2. Non-stacking mutually exclusive protection: input-heavy 90% prefix where caching beats 50% batch
  // OpenAI GPT-6 Luna: 10,000 req * 10,000 in (100M, $10.00) + 100 out (1M, $0.50) => $10.50 baseline
  // 90% caching => non-rep 10M ($1.00) + 18M write ($2.25) + 72M cached ($0.72) = $3.97 in + $0.50 out = $4.47/mo
  // Full 50% batch without caching = $5.00 in + $0.25 out = $5.25/mo > $4.47/mo!
  // Must retain caching ($0.00 batch savings) instead of raising cost!
  const cachingWins = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6-luna",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "10000",
    outputTokens: "100",
    repeatedPrefixPercentage: "90",
    batchEligiblePercentage: "100",
  });
  const cwRec = recommendModelsForWorkload(cachingWins);
  const cwCaching = optimizeWorkloadPromptCaching(cachingWins, cwRec);
  const cwBatch = optimizeWorkloadBatchProcessing(cachingWins, cwCaching);

  assert.equal(cwBatch.isBatchApplied, false);
  assert.equal(cwBatch.monthlyBatchSavings, 0);
  assert.equal(cwBatch.costAfterBatch, cwBatch.costBeforeBatch);

  // 3. Anthropic official stacking (Claude Haiku 5.5, $0.10/$0.50, $0.01 cached, $0.05/$0.25 batch):
  // Simulate Haiku caching + 100% batch evaluated directly:
  // Baseline = $2.00 + $2.50 = $4.50; Post-caching = $0.928 + $2.50 = $3.428
  // Anthropic stacks 50% batch on top of post-caching => $3.428 * 0.5 = $1.714 (batch savings = $1.714)
  const haiku = evaluateWorkload({
    provider: "Anthropic",
    model: "claude-haiku-5-5",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
    batchEligiblePercentage: "100",
  });
  const haikuCaching = optimizeWorkloadPromptCaching(haiku, {
    workloadId: haiku.id,
    workloadIndex: haiku.index,
    taskType: haiku.taskType,
    qualityRequirement: haiku.qualityRequirement,
    minimumRequiredTier: "Good",
    currentProvider: "Anthropic",
    currentModelId: "claude-haiku-5-5",
    currentModelDisplayName: "Claude Haiku 5.5",
    currentTaskQualityTier: "Good",
    currentMonthlyCost: 4.5,
    currentYearlyCost: 54,
    optimizedMonthlyCost: 4.5,
    optimizedYearlyCost: 54,
    monthlySavings: 0,
    annualSavings: 0,
    savingsPercentage: 0,
    hasCheaperAlternative: false,
    recommendedAlternative: null,
    alternatives: [],
  });
  const haikuBatch = optimizeWorkloadBatchProcessing(haiku, haikuCaching);
  assert.equal(haikuBatch.isBatchApplied, true);
  assert.equal(haikuBatch.stacksWithPromptCaching, true);
  assert.ok(Math.abs((haikuBatch.costBeforeBatch ?? 0) - 3.428) < 1e-9);
  assert.ok(Math.abs((haikuBatch.costAfterBatch ?? 0) - 1.714) < 1e-9);
  assert.ok(Math.abs(haikuBatch.monthlyBatchSavings - 1.714) < 1e-9);
});

test("combines model switching, prompt caching, and batch processing accurately across multiple workloads", () => {
  // Workload 1: OpenAI GPT-6.3 Astra ($8/$40), Chat, Must stay frontier
  // 10,000 req * 10,000 in + 1,000 out, 50% repeated prefix, 40% batch eligible
  // Switches to Gemini 4 Hydrogen ($1.50/$7.50 -> batch $0.75/$3.75)
  // Baseline = $1,200.00
  // Step 1 Switch -> $225.00 (switching savings = $975.00)
  // Step 2 Caching -> $93.00 in + $75.00 out = $168.00 (caching savings = $57.00)
  // Step 3 Non-stacking Batch (40%):
  //   60% regular stays cached => 0.60 * $168.00 = $100.80
  //   40% batch uses Gemini 4 Hydrogen batch ($0.75/$3.75) => 0.40 * ($75.00 + $37.50) = $45.00
  //   Final = $145.80 (batch savings = $168.00 - $145.80 = $22.20)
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
    batchEligiblePercentage: "40",
  });

  // Workload 2: Mistral Ministral 3 ($0.10/$0.10), Classification / Extraction, Good enough is fine
  // 20,000 req * 1,000 in (20M) + 500 out (10M), 80% prefix (unsupported caching), 50% batch eligible
  // Baseline = $2.00 + $1.00 = $3.00; Switch = $0; Caching = $0
  // Batch 50% @ $0.05/$0.05: 50% regular ($1.50) + 50% batch ($0.75) = $2.25 (batch savings = $0.75)
  const w2 = evaluateWorkload({
    id: "2",
    index: 1,
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "20000",
    inputTokens: "1000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
    batchEligiblePercentage: "50",
  });

  const combined = combineWorkloadResults([w1, w2]);
  const cachingSummary = computeCombinedOptimization(combined);
  const summary = computeCombinedBatchOptimization(combined, cachingSummary);

  assert.equal(summary.batchedWorkloadCount, 1);
  assert.equal(summary.totalMonthlyRequests, 30_000);
  assert.equal(summary.totalBatchEligibleRequests, 10_000); // ministral only (deepseek-v4-pro has no batch API)
  assert.equal(summary.totalRegularRequests, 20_000);

  // w1: 100M in + 10M out -> DeepSeek V4 Pro ($1.32/$3.96, $0.044 cached, 64 min, no batch):
  //   Baseline = $1200; Post-switch = $132 + $39.60 = $171.60 (switch savings = $1028.40)
  //   Caching (50% prefix, 80% hit): 40M*$0.044 ($1.76) + 10M*$1.32 ($13.20) + 50M*$1.32 ($66.00) = $80.96 input
  //   Caching savings = $132 - $80.96 = $51.04; Final w1 = $80.96 + $39.60 = $120.56
  // w2: ministral-3-3b-25-12 ($3.00 baseline, $0.75 batch savings, $2.25 final)
  assert.ok(Math.abs(summary.baselineMonthlyCost - 1203.0) < 1e-9);
  assert.ok(Math.abs(summary.modelSwitchingMonthlySavings - 1028.4) < 1e-9);
  assert.ok(Math.abs(summary.promptCachingMonthlySavings - 51.04) < 1e-9);
  assert.ok(Math.abs(summary.batchMonthlySavings - 0.75) < 1e-9);
  assert.ok(Math.abs(summary.finalOptimizedMonthlyCost - 122.81) < 1e-9); // $120.56 + $2.25
  assert.ok(Math.abs(summary.totalMonthlySavings - 1080.19) < 1e-9);

  // Critical invariant: total savings === sum of individual strategies === baseline - final optimized
  assert.ok(
    Math.abs(
      summary.modelSwitchingMonthlySavings +
        summary.promptCachingMonthlySavings +
        summary.batchMonthlySavings -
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
});
