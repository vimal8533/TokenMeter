import assert from "node:assert/strict";
import test from "node:test";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  validateAndCalculateWorkload,
  type WorkloadResult,
} from "@/lib/calculator";
import { computeCombinedCommittedCapacity } from "@/lib/committed-capacity";
import {
  CTA_HIGH_SAVINGS_THRESHOLD_USD,
  CTA_LOW_SAVINGS_THRESHOLD_USD,
  resolveSavingsCta,
} from "@/lib/savings-cta";

function evaluateWorkload(overrides: {
  id?: string;
  provider?: WorkloadResult["provider"];
  model?: string;
  monthlyRequests?: string;
  inputTokens?: string;
  outputTokens?: string;
  taskType?: WorkloadResult["taskType"];
  qualityRequirement?: WorkloadResult["qualityRequirement"];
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

  const { result } = validateAndCalculateWorkload(w, 0);
  assert.ok(result, "Expected valid workload result");
  return result;
}

test("resolves exact CTA threshold boundaries cleanly", () => {
  assert.equal(CTA_LOW_SAVINGS_THRESHOLD_USD, 50);
  assert.equal(CTA_HIGH_SAVINGS_THRESHOLD_USD, 1_000);

  // $0.00 / already optimized -> Notify Me When Prices Drop
  const zeroCta = resolveSavingsCta({
    finalMonthlySavings: 0,
    finalAnnualSavings: 0,
    baselineMonthlyCost: 50,
    optimizedMonthlyCost: 50,
  });
  assert.equal(zeroCta.variant, "notify-price-drop");
  assert.equal(zeroCta.ctaLabel, "Notify Me When Prices Drop");
  assert.equal(zeroCta.isProminent, false);
  assert.ok(zeroCta.headline.includes("already optimized"));

  // $49.99 (< $50) -> Notify Me When Prices Drop
  const below50 = resolveSavingsCta({
    finalMonthlySavings: 49.99,
    finalAnnualSavings: 49.99 * 12,
    baselineMonthlyCost: 200,
    optimizedMonthlyCost: 150.01,
  });
  assert.equal(below50.variant, "notify-price-drop");
  assert.equal(below50.ctaLabel, "Notify Me When Prices Drop");
  assert.ok(below50.pendingIntegrationNotice.includes("not connected"));

  // Exact $50.00 (not below $50) -> Save Your Savings Report
  const exact50 = resolveSavingsCta({
    finalMonthlySavings: 50,
    finalAnnualSavings: 600,
    baselineMonthlyCost: 200,
    optimizedMonthlyCost: 150,
  });
  assert.equal(exact50.variant, "save-report");
  assert.equal(exact50.ctaLabel, "Save Your Savings Report");
  assert.equal(exact50.isProminent, false);

  // Exact $1,000.00 (not above $1,000) -> Save Your Savings Report
  const exact1000 = resolveSavingsCta({
    finalMonthlySavings: 1000,
    finalAnnualSavings: 12000,
    baselineMonthlyCost: 1200,
    optimizedMonthlyCost: 200,
  });
  assert.equal(exact1000.variant, "save-report");
  assert.equal(exact1000.ctaLabel, "Save Your Savings Report");
  assert.equal(exact1000.isProminent, false);

  // $1,000.01 (> $1,000) -> prominent Book a Call with Meterline
  const above1000 = resolveSavingsCta({
    finalMonthlySavings: 1000.01,
    finalAnnualSavings: 1000.01 * 12,
    baselineMonthlyCost: 1500,
    optimizedMonthlyCost: 499.99,
  });
  assert.equal(above1000.variant, "book-call");
  assert.equal(above1000.ctaLabel, "Book a Call with Meterline");
  assert.equal(above1000.isProminent, true);
  assert.ok(above1000.pendingIntegrationNotice.includes("not connected"));
});

test("uses final optimized monthly savings from the existing calculation engine", () => {
  // High savings workload (> $1,000/mo): 100,000 req * 2,000 in + 500 out on GPT-6.3 Astra
  const highWorkload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "100000",
    inputTokens: "2000",
    outputTokens: "500",
  });
  const highSummary = computeCombinedCommittedCapacity(
    combineWorkloadResults([highWorkload]),
    false,
  );
  assert.ok(highSummary.totalMonthlySavings > 1000);
  const highCta = resolveSavingsCta({
    finalMonthlySavings: highSummary.totalMonthlySavings,
    finalAnnualSavings: highSummary.totalAnnualSavings,
    baselineMonthlyCost: highSummary.baselineMonthlyCost,
    optimizedMonthlyCost: highSummary.finalOptimizedMonthlyCost,
  });
  assert.equal(highCta.variant, "book-call");
  assert.equal(highCta.ctaLabel, "Book a Call with Meterline");

  // Mid savings workload ($50 to $1,000/mo): 10,000 req * 2,000 in + 500 out on GPT-6.3 Astra ($292.50/mo)
  const midWorkload = evaluateWorkload({
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
  });
  const midSummary = computeCombinedCommittedCapacity(
    combineWorkloadResults([midWorkload]),
    false,
  );
  assert.ok(
    midSummary.totalMonthlySavings >= 50 &&
      midSummary.totalMonthlySavings <= 1000,
  );
  const midCta = resolveSavingsCta({
    finalMonthlySavings: midSummary.totalMonthlySavings,
    finalAnnualSavings: midSummary.totalAnnualSavings,
    baselineMonthlyCost: midSummary.baselineMonthlyCost,
    optimizedMonthlyCost: midSummary.finalOptimizedMonthlyCost,
  });
  assert.equal(midCta.variant, "save-report");
  assert.equal(midCta.ctaLabel, "Save Your Savings Report");

  // Already optimized workload ($0/mo): Ministral 3 (3B) for Extraction
  const lowWorkload = evaluateWorkload({
    provider: "Mistral AI",
    model: "ministral-3-3b-25-12",
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
    monthlyRequests: "10000",
    inputTokens: "1000",
    outputTokens: "500",
  });
  const lowSummary = computeCombinedCommittedCapacity(
    combineWorkloadResults([lowWorkload]),
    false,
  );
  assert.equal(lowSummary.totalMonthlySavings, 0);
  const lowCta = resolveSavingsCta({
    finalMonthlySavings: lowSummary.totalMonthlySavings,
    finalAnnualSavings: lowSummary.totalAnnualSavings,
    baselineMonthlyCost: lowSummary.baselineMonthlyCost,
    optimizedMonthlyCost: lowSummary.finalOptimizedMonthlyCost,
  });
  assert.equal(lowCta.variant, "notify-price-drop");
  assert.equal(lowCta.ctaLabel, "Notify Me When Prices Drop");
});
