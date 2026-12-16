import assert from "node:assert/strict";
import test from "node:test";
import { computeCombinedBatchOptimization } from "@/lib/batch-processing";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import {
  DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
  computeCombinedDynamicRouting,
  evaluateWorkloadDynamicRouting,
} from "@/lib/dynamic-routing";
import { computeCombinedOptimization } from "@/lib/prompt-caching";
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

test("applies default 70/30 and custom routing splits while respecting task quality restrictions", () => {
  // Chat + "Must stay frontier" on GPT-6.3 Astra ($8/$40) must NOT silently route to a small non-Frontier model
  const frontierChat = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
  });

  const combined = combineWorkloadResults([frontierChat]);
  const defaultSummary = computeCombinedDynamicRouting(combined);

  assert.equal(
    defaultSummary.simplePercentage,
    DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
  );
  assert.equal(defaultSummary.complexPercentage, 30);
  const wDefault = defaultSummary.workloads[0];
  assert.equal(wDefault.simpleRequestCount, 7_000);
  assert.equal(wDefault.complexRequestCount, 3_000);
  assert.equal(wDefault.hasSuitableCheaperModel, true);
  assert.equal(wDefault.simpleModel?.modelId, "gemini-4-hydrogen");
  assert.equal(wDefault.simpleModel?.taskQualityTier, "Frontier");
  assert.equal(wDefault.complexModel.modelId, "gpt-6.3-astra");

  // Because Full Model Switching puts 100% on gemini-4-hydrogen ($67.50) vs 70/30 split ($47.25 + $108.00 = $155.25),
  // Full Model Switching is cheaper so Dynamic Routing is rejected without increasing cost
  assert.ok(Math.abs((wDefault.fullSwitchFinalCost ?? 0) - 67.5) < 1e-9);
  assert.ok(Math.abs((wDefault.totalRoutingFinalCost ?? 0) - 155.25) < 1e-9);
  assert.equal(wDefault.isRoutingSelected, false);
  assert.equal(wDefault.selectedStrategy, "full-model-switching");
  assert.equal(wDefault.incrementalRoutingSavings, 0);

  // Configurable 80/20 split updates counts and routed cost
  const customSummary = computeCombinedDynamicRouting(combined, 80);
  const wCustom = customSummary.workloads[0];
  assert.equal(wCustom.simpleRequestCount, 8_000);
  assert.equal(wCustom.complexRequestCount, 2_000);
  assert.ok(
    (wCustom.totalRoutingFinalCost ?? 0) < (wDefault.totalRoutingFinalCost ?? 0),
  );
});

test("recalculates prompt caching and batch processing separately for simple and complex portions when both are active", () => {
  // OpenAI GPT-6.3 Astra ($8/$40), Chat, "Good enough is fine"
  // 10,000 req * 2,000 in (20M) + 500 out (5M)
  // Both Prompt Caching (80% prefix -> 1,600 tokens >= 1,024 & >= 512) AND Batch Processing (50%) active!
  // Routing sends 70% (7,000 req) to Claude Haiku 5.5 ($0.10/$0.50, $0.01 cached, $0.05/$0.25 batch - stacks caching+batch!)
  // and keeps 30% (3,000 req) on OpenAI GPT-6.3 Astra ($8/$40, $0.40 cached, $4/$20 batch - non-stacking!)
  const workload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "80",
    batchEligiblePercentage: "50",
  });

  const combined = combineWorkloadResults([workload]);
  const summary = computeCombinedDynamicRouting(combined, 70);
  const r = summary.workloads[0];

  assert.equal(r.simpleModel?.modelId, "claude-haiku-5-5");
  assert.equal(r.complexModel.modelId, "gpt-6.3-astra");
  assert.ok(r.simplePortion && r.complexPortion);

  // Simple 70% on Claude Haiku 5.5 (14M in, 3.5M out):
  // Standard input = $1.40, output = $1.75
  // Caching = $0.7504 (post-caching = $2.3996); Anthropic 50% batch stacked = $1.1998 batch savings => $1.1998? No, 50% batch share * 50% = $0.5999 batch savings => $1.7997 final
  assert.ok(Math.abs(r.simplePortion.standardInputCost - 1.4) < 1e-9);
  assert.ok(Math.abs(r.simplePortion.standardOutputCost - 1.75) < 1e-9);
  assert.ok(Math.abs(r.simplePortion.cachingSavings - 0.7504) < 1e-9);
  assert.ok(Math.abs(r.simplePortion.batchSavings - 0.5999) < 1e-9);
  assert.ok(Math.abs(r.simplePortion.finalOptimizedCost - 1.7997) < 1e-9);

  // Complex 30% on OpenAI GPT-6.3 Astra (6M in, 1.5M out):
  // Standard input = $48.00, output = $60.00
  // Caching = 6M * 80% = 4.8M eligible -> 3.84M @ $0.40 ($1.536) + 0.96M @ $10 ($9.60) + 1.2M @ $8 ($9.60) = $20.736
  //   cachingSavings = $48.00 - $20.736 = $27.264; post-caching total = $80.736
  // Non-stacking 50% batch: 50% sync cached ($40.368) + 50% batch @ $4/$20 (3M*$4 + 0.75M*$20 = $27.00) = $67.368
  //   batchSavings = $80.736 - $67.368 = $13.368
  assert.ok(Math.abs(r.complexPortion.standardInputCost - 48.0) < 1e-9);
  assert.ok(Math.abs(r.complexPortion.standardOutputCost - 60.0) < 1e-9);
  assert.ok(Math.abs(r.complexPortion.cachingSavings - 27.264) < 1e-9);
  assert.ok(Math.abs(r.complexPortion.batchSavings - 13.368) < 1e-9);
  assert.ok(Math.abs(r.complexPortion.finalOptimizedCost - 67.368) < 1e-9);

  assert.ok(
    Math.abs((r.totalRoutingFinalCost ?? 0) - (1.7997 + 67.368)) < 1e-9,
  );
  // Full Model Switching puts 100% on Claude Haiku 5.5 ($2.571), beating 70/30 ($69.1677)
  assert.equal(r.isRoutingSelected, false);
  assert.equal(r.selectedStrategy, "full-model-switching");
  assert.equal(r.incrementalRoutingSavings, 0);
});

test("selects dynamic routing and avoids double-counting when it beats the alternative strategy", () => {
  const workload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
  });

  // Scenario where full model switching is retained (e.g., complex model cannot be fully retired)
  const retainedRec = {
    ...recommendModelsForWorkload(workload),
    hasCheaperAlternative: false,
    recommendedAlternative: null,
    optimizedMonthlyCost: workload.costs?.monthlyCost ?? 0,
    monthlySavings: 0,
  };
  const caching = computeCombinedOptimization(
    combineWorkloadResults([workload]),
    {
      workloads: [retainedRec],
      currentMonthlyCost: workload.costs?.monthlyCost ?? 0,
      optimizedMonthlyCost: workload.costs?.monthlyCost ?? 0,
      currentYearlyCost: (workload.costs?.monthlyCost ?? 0) * 12,
      optimizedYearlyCost: (workload.costs?.monthlyCost ?? 0) * 12,
      monthlySavings: 0,
      annualSavings: 0,
      savingsPercentage: 0,
      pricedCount: 1,
      unavailableCount: 0,
      optimizedWorkloadCount: 0,
    },
  ).workloads[0];
  const batch = computeCombinedBatchOptimization(
    combineWorkloadResults([workload]),
  ).workloads[0];

  const routing = evaluateWorkloadDynamicRouting(
    workload,
    retainedRec,
    caching,
    {
      ...batch,
      selectedProvider: workload.provider,
      selectedModelId: workload.modelId,
      selectedModelDisplayName: workload.modelDisplayName,
      switchedFromModelSwitching: false,
      costBeforeBatch: workload.costs?.monthlyCost ?? 0,
      costAfterBatch: workload.costs?.monthlyCost ?? 0,
      monthlyBatchSavings: 0,
      annualBatchSavings: 0,
      isBatchApplied: false,
    },
    70,
  );

  // Baseline = $360/mo; 70% Claude Haiku 5.5 ($3.15) + 30% Astra ($108.00) = $111.15/mo (savings $248.85/mo)
  assert.equal(routing.isRoutingSelected, true);
  assert.equal(routing.selectedStrategy, "dynamic-routing");
  assert.equal(routing.modelSwitchingContribution, 0);
  assert.ok(Math.abs(routing.dynamicRoutingContribution - 248.85) < 1e-9);
  assert.ok(Math.abs((routing.finalOptimizedMonthlyCost ?? 0) - 111.15) < 1e-9);
});

test("returns zero routing savings for 0% split and unsupported/cheapest models, and reconciles multi-workload totals", () => {
  // Workload 1: Already cheapest Good Extraction model -> no cheaper eligible model exists
  const w1 = evaluateWorkload({
    id: "1",
    index: 0,
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "20000",
    inputTokens: "1000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "50",
  });

  // Workload 2: GPT-6.3 Astra -> switches to Gemini 4 Hydrogen with caching + batch
  const w2 = evaluateWorkload({
    id: "2",
    index: 1,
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

  const combined = combineWorkloadResults([w1, w2]);
  const summaryDefault = computeCombinedDynamicRouting(combined, 70);

  assert.equal(summaryDefault.workloads[0].hasSuitableCheaperModel, false);
  assert.equal(
    summaryDefault.workloads[0].routingMonthlySavingsVsBaseline,
    0,
  );
  assert.equal(summaryDefault.workloads[0].selectedStrategy, "retain-current");
  assert.equal(
    summaryDefault.workloads[1].selectedStrategy,
    "full-model-switching",
  );

  // Critical reconciliation invariant across all strategies
  const summedContributions =
    summaryDefault.modelSwitchingMonthlySavings +
    summaryDefault.dynamicRoutingMonthlySavings +
    summaryDefault.promptCachingMonthlySavings +
    summaryDefault.batchMonthlySavings;

  assert.ok(
    Math.abs(summedContributions - summaryDefault.totalMonthlySavings) < 1e-9,
  );
  assert.ok(
    Math.abs(
      summaryDefault.baselineMonthlyCost -
        summaryDefault.finalOptimizedMonthlyCost -
        summaryDefault.totalMonthlySavings,
    ) < 1e-9,
  );

  // 0% simple split yields $0.00 routing savings everywhere
  const zeroSplit = computeCombinedDynamicRouting(combined, 0);
  assert.equal(zeroSplit.totalSimpleRequests, 0);
  assert.equal(zeroSplit.totalRoutingMonthlySavingsVsBaseline, 0);
  assert.equal(zeroSplit.dynamicRoutingMonthlySavings, 0);
});
