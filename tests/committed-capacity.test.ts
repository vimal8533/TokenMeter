import assert from "node:assert/strict";
import test from "node:test";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  formatUsd,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import {
  COMMITTED_CAPACITY_DISCOUNT_RATE,
  computeCombinedCommittedCapacity,
} from "@/lib/committed-capacity";
import { computeCombinedDynamicRouting } from "@/lib/dynamic-routing";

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

test("formats USD consistently at 2 decimals for standard values, preserves tiny nonzero precision, and never shows negative zero", () => {
  assert.equal(formatUsd(76.825), "$76.83");
  assert.equal(formatUsd(76.824), "$76.82");
  assert.equal(formatUsd(1.7997), "$1.80");
  assert.equal(formatUsd(360), "$360.00");

  // Very small nonzero amounts retain extended precision rather than rounding to $0.00
  assert.equal(formatUsd(0.0042), "$0.0042");
  assert.equal(formatUsd(0.0075), "$0.0075");
  assert.equal(formatUsd(0.000045), "$0.000045");

  // Never display negative zero
  assert.equal(formatUsd(-0), "$0.00");
  assert.equal(formatUsd(-1e-10), "$0.00");
  assert.equal(formatUsd(-0.0000001), "$0.00");
  assert.equal(formatUsd(0), "$0.00");
});

test("keeps committed capacity disabled by default and applies flat 20% list discount when enabled", () => {
  // OpenAI GPT-6.3 Astra -> switches to DeepSeek V4 Pro ($1.32/$3.96)
  // 10,000 req * 2,000 in (20M) + 500 out (5M)
  // Baseline = $360.00/mo; switched list cost = $46.20/mo (0% caching, 0% batch)
  const w = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
  });
  const combined = combineWorkloadResults([w]);

  const disabledSummary = computeCombinedCommittedCapacity(combined, false);
  assert.equal(disabledSummary.enabled, false);
  assert.equal(
    disabledSummary.assumedDiscountRate,
    COMMITTED_CAPACITY_DISCOUNT_RATE,
  );
  assert.equal(disabledSummary.committedCapacityMonthlySavings, 0);
  assert.equal(disabledSummary.workloads[0].decisionStatus, "disabled");
  assert.ok(Math.abs(disabledSummary.finalOptimizedMonthlyCost - 46.2) < 1e-9);

  const enabledSummary = computeCombinedCommittedCapacity(combined, true);
  assert.equal(enabledSummary.enabled, true);
  assert.equal(enabledSummary.selectedCommitmentCount, 1);
  assert.equal(enabledSummary.workloads[0].decisionStatus, "selected");
  // 20% off $46.20 list cost => $9.24/mo additional savings, final = $36.96/mo
  assert.ok(
    Math.abs(enabledSummary.committedCapacityMonthlySavings - 9.24) < 1e-9,
  );
  assert.ok(
    Math.abs(enabledSummary.committedCapacityAnnualSavings - 110.88) < 1e-9,
  );
  assert.ok(Math.abs(enabledSummary.finalOptimizedMonthlyCost - 36.96) < 1e-9);
  assert.ok(
    Math.abs(
      enabledSummary.modelSwitchingMonthlySavings +
        enabledSummary.committedCapacityMonthlySavings -
        enabledSummary.totalMonthlySavings,
    ) < 1e-9,
  );
});

test("rejects non-stacking commitment when simultaneous caching and batch discounts already outperform 20% off list", () => {
  // OpenAI GPT-6.3 Astra -> switches to Claude Haiku 5.5 ($0.10/$0.50, $0.01 cached, $0.05/$0.25 batch)
  // 10,000 req * 2,000 in (20M) + 500 out (5M), 80% prefix AND 50% batch
  // List cost on Claude Haiku 5.5 = $4.50/mo -> 20% commitment on list = $3.60/mo
  // Existing caching + stacked batch reduces spend to $2.571/mo (< $3.60/mo)!
  // Commitment must be REJECTED so final cost never increases and savings never double-count.
  const w = evaluateWorkload({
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
  const combined = combineWorkloadResults([w]);
  const summary = computeCombinedCommittedCapacity(combined, true);

  const wc = summary.workloads[0];
  assert.equal(wc.decisionStatus, "rejected");
  assert.equal(wc.isCommitmentApplied, false);
  assert.equal(wc.additionalMonthlySavings, 0);
  assert.ok(Math.abs((wc.costBeforeCommitment ?? 0) - 2.571) < 1e-9);
  assert.equal(wc.estimatedCostAfterCommitment, wc.costBeforeCommitment);

  // Hypothetical stacked scenario is exposed separately but NEVER added to verified totals
  assert.ok(
    wc.hypotheticalStackedMonthlyCost !== null &&
      wc.hypotheticalStackedMonthlyCost < wc.costBeforeCommitment!,
  );
  assert.ok(Math.abs(summary.finalOptimizedMonthlyCost - 2.571) < 1e-9);
  assert.equal(summary.committedCapacityMonthlySavings, 0);
});

test("handles zero usage and reconciles multi-workload commitments alongside small caching/batch strategies", () => {
  // Workload 1: Zero monthly requests -> $0.00 savings, rejected
  const wZero = evaluateWorkload({
    id: "1",
    index: 0,
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    monthlyRequests: "0",
    inputTokens: "2000",
    outputTokens: "500",
  });

  // Workload 2: GPT-6.3 Astra -> Gemini 4 Hydrogen ($67.50 list) with 0% caching & 20% batch ($67.50 * 0.90 = $60.75)
  // Non-stacking 20% commitment on list ($54.00) beats 10% effective batch ($60.75) -> net +$6.75/mo!
  const wPartialBatch = evaluateWorkload({
    id: "2",
    index: 1,
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "20",
  });

  // Workload 3: Ministral 3 (3B), Classification / Extraction, 0% caching, 0% batch ($1.50 list -> $1.20 committed)
  const wSmall = evaluateWorkload({
    id: "3",
    index: 2,
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
  });

  const combined = combineWorkloadResults([wZero, wPartialBatch, wSmall]);
  const summary = computeCombinedCommittedCapacity(combined, true);

  assert.equal(summary.workloads[0].decisionStatus, "rejected");
  assert.equal(summary.workloads[0].additionalMonthlySavings, 0);

  assert.equal(summary.workloads[1].decisionStatus, "selected");
  assert.ok(
    Math.abs(summary.workloads[1].additionalMonthlySavings - 9.24) < 1e-9,
  );
  assert.ok(
    Math.abs(
      (summary.workloads[1].estimatedCostAfterCommitment ?? 0) - 36.96,
    ) < 1e-9,
  );

  assert.equal(summary.workloads[2].decisionStatus, "selected");
  assert.ok(
    Math.abs(summary.workloads[2].additionalMonthlySavings - 0.3) < 1e-9,
  );
  assert.ok(
    Math.abs((summary.workloads[2].estimatedCostAfterCommitment ?? 0) - 1.2) <
      1e-9,
  );

  // Check exact 5-strategy reconciliation invariant across all workloads
  const contributionSum =
    summary.modelSwitchingMonthlySavings +
    summary.dynamicRoutingMonthlySavings +
    summary.promptCachingMonthlySavings +
    summary.batchMonthlySavings +
    summary.committedCapacityMonthlySavings;

  assert.ok(Math.abs(contributionSum - summary.totalMonthlySavings) < 1e-9);
  assert.ok(
    Math.abs(
      summary.baselineMonthlyCost -
        summary.finalOptimizedMonthlyCost -
        summary.totalMonthlySavings,
    ) < 1e-9,
  );
});

test("verifies dynamic routing splits at 0%, 70%, and 100% cleanly before committed capacity", () => {
  const w = evaluateWorkload({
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
  const combined = combineWorkloadResults([w]);

  const split0 = computeCombinedDynamicRouting(combined, 0);
  assert.equal(split0.simplePercentage, 0);
  assert.equal(split0.complexPercentage, 100);
  assert.equal(split0.totalSimpleRequests, 0);
  assert.equal(split0.totalComplexRequests, 10_000);
  assert.equal(split0.totalRoutingMonthlySavingsVsBaseline, 0);

  const split70 = computeCombinedDynamicRouting(combined, 70);
  assert.equal(split70.simplePercentage, 70);
  assert.equal(split70.complexPercentage, 30);
  assert.equal(split70.totalSimpleRequests, 7_000);
  assert.equal(split70.totalComplexRequests, 3_000);
  assert.ok(
    Math.abs(split70.totalEstimatedRoutingCost - 69.1677) < 1e-9,
  );

  const split100 = computeCombinedDynamicRouting(combined, 100);
  assert.equal(split100.simplePercentage, 100);
  assert.equal(split100.complexPercentage, 0);
  assert.equal(split100.totalSimpleRequests, 10_000);
  assert.equal(split100.totalComplexRequests, 0);
  // At 100% simple traffic, routing matches Full Model Switching ($2.571)
  assert.ok(Math.abs(split100.totalEstimatedRoutingCost - 2.571) < 1e-9);
  assert.equal(split100.dynamicRoutingMonthlySavings, 0);

  // Commitment respects full 5-strategy pipeline across all three routing splits
  for (const routingSplit of [split0, split70, split100]) {
    const committed = computeCombinedCommittedCapacity(
      combined,
      true,
      routingSplit,
    );
    assert.ok(Math.abs(committed.finalOptimizedMonthlyCost - 2.571) < 1e-9);
    assert.equal(committed.committedCapacityMonthlySavings, 0);
  }
});
