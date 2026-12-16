import assert from "node:assert/strict";
import test from "node:test";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import { computeCombinedCommittedCapacity } from "@/lib/committed-capacity";
import { buildSavingsChartData } from "@/lib/savings-chart";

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

test("builds monthly and annual chart bars matching total combined savings without double-counting", () => {
  const w1 = evaluateWorkload({
    id: "1",
    index: 0,
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
  });
  const w2 = evaluateWorkload({
    id: "2",
    index: 1,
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

  const combined = combineWorkloadResults([w1, w2]);
  const summary = computeCombinedCommittedCapacity(combined, true);

  const monthlyChart = buildSavingsChartData(
    {
      modelSwitchingMonthly: summary.modelSwitchingMonthlySavings,
      promptCachingMonthly: summary.promptCachingMonthlySavings,
      batchProcessingMonthly: summary.batchMonthlySavings,
      dynamicRoutingMonthly: summary.dynamicRoutingMonthlySavings,
      committedCapacityMonthly: summary.committedCapacityMonthlySavings,
      totalMonthlySavings: summary.totalMonthlySavings,
    },
    "monthly",
  );

  assert.equal(monthlyChart.period, "monthly");
  assert.deepEqual(
    monthlyChart.bars.map((b) => b.label),
    [
      "Model Switching",
      "Prompt Caching",
      "Batch Processing",
      "Dynamic Routing",
      "Committed Capacity",
    ],
  );
  assert.equal(monthlyChart.hasAnySavings, true);
  assert.ok(
    Math.abs(
      monthlyChart.sumOfContributions - monthlyChart.totalSavings,
    ) < 1e-9,
  );
  assert.ok(
    Math.abs(monthlyChart.totalSavings - summary.totalMonthlySavings) < 1e-9,
  );

  const annualChart = buildSavingsChartData(
    {
      modelSwitchingMonthly: summary.modelSwitchingMonthlySavings,
      promptCachingMonthly: summary.promptCachingMonthlySavings,
      batchProcessingMonthly: summary.batchMonthlySavings,
      dynamicRoutingMonthly: summary.dynamicRoutingMonthlySavings,
      committedCapacityMonthly: summary.committedCapacityMonthlySavings,
      totalMonthlySavings: summary.totalMonthlySavings,
    },
    "annual",
  );

  assert.equal(annualChart.period, "annual");
  assert.ok(
    Math.abs(annualChart.totalSavings - monthlyChart.totalSavings * 12) < 1e-9,
  );
  for (let i = 0; i < monthlyChart.bars.length; i++) {
    assert.ok(
      Math.abs(annualChart.bars[i].amount - monthlyChart.bars[i].amount * 12) <
        1e-9,
    );
  }
});

test("displays zero savings cleanly across all five strategies", () => {
  const wZero = evaluateWorkload({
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

  const combined = combineWorkloadResults([wZero]);
  const summary = computeCombinedCommittedCapacity(combined, false);

  const chart = buildSavingsChartData(
    {
      modelSwitchingMonthly: summary.modelSwitchingMonthlySavings,
      promptCachingMonthly: summary.promptCachingMonthlySavings,
      batchProcessingMonthly: summary.batchMonthlySavings,
      dynamicRoutingMonthly: summary.dynamicRoutingMonthlySavings,
      committedCapacityMonthly: summary.committedCapacityMonthlySavings,
      totalMonthlySavings: summary.totalMonthlySavings,
    },
    "monthly",
  );

  assert.equal(chart.hasAnySavings, false);
  assert.equal(chart.totalSavings, 0);
  assert.equal(chart.formattedTotalSavings, "$0.00");
  assert.ok(
    chart.bars.every(
      (b) =>
        b.amount === 0 &&
        b.formattedAmount === "$0.00" &&
        b.sharePercent === 0,
    ),
  );
});
