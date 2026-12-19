import assert from "node:assert/strict";
import test from "node:test";
import {
  MODEL_CATALOG,
  PROVIDERS,
  findModelPricing,
  getDefaultModelId,
  getModelsByProvider,
} from "@/data/pricing";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  normalizeNumericInput,
  parsePercentage,
  validateAndCalculateWorkload,
} from "@/lib/calculator";

test("supports six providers with complete metadata and verified source URLs", () => {
  assert.equal(PROVIDERS.length, 6);

  for (const provider of PROVIDERS) {
    const models = getModelsByProvider(provider);
    assert.ok(models.length >= 2, `${provider} should have active models`);

    const categories = new Set(models.map((m) => m.category));
    if (provider !== "DeepSeek") {
      assert.ok(categories.has("flagship"), `${provider} missing flagship`);
    }
    assert.ok(categories.has("small"), `${provider} missing small`);

    if (provider !== "DeepSeek") {
      assert.ok(categories.has("mid-range"), `${provider} missing mid-range`);
    }

    for (const model of models) {
      assert.ok(model.modelId.length > 0);
      assert.ok(model.displayName.length > 0);
      assert.ok(model.sourceUrl.startsWith("https://"));
      assert.equal(model.verifiedDate, "2026-12-19");
      assert.ok(
        model.inputPerMillion === null
          ? Boolean(model.unavailableReason)
          : model.inputPerMillion >= 0,
        `${model.modelId} must have a verified price or an explicit unavailable reason`,
      );
      assert.ok(
        model.outputPerMillion === null
          ? Boolean(model.unavailableReason)
          : model.outputPerMillion >= 0,
        `${model.modelId} must have a verified price or an explicit unavailable reason`,
      );
    }
  }
});

test("calculates accurate monthly and yearly costs across all catalog models", () => {
  for (const entry of MODEL_CATALOG) {
    const workload = createDefaultWorkload("1");
    workload.provider = entry.provider;
    workload.model = entry.modelId;
    workload.monthlyRequests = "1000";
    workload.inputTokens = "1000";
    workload.outputTokens = "1000";

    const { result } = validateAndCalculateWorkload(workload, 0);
    assert.ok(result, `Expected valid result for ${entry.modelId}`);
    if (entry.unavailableReason) {
      assert.equal(result.costs, null);
      assert.ok(result.pricingMessage?.includes(entry.unavailableReason));
      continue;
    }
    assert.ok(result.costs, `Expected calculated costs for ${entry.modelId}`);
    assert.equal(result.totalInputTokens, 1_000_000);
    assert.equal(result.totalOutputTokens, 1_000_000);

    const expectedMonthly =
      (entry.inputPerMillion ?? 0) + (entry.outputPerMillion ?? 0);
    assert.ok(Math.abs(result.costs.monthlyCost - expectedMonthly) < 1e-9);
    assert.ok(Math.abs(result.costs.yearlyCost - expectedMonthly * 12) < 1e-9);
  }
});

test("preserves null for unsupported caching or batch rates and surfaces conditional notes", () => {
  const mistralSmall = findModelPricing("Mistral AI", "mistral-small-4-0-26-03");
  assert.ok(mistralSmall);
  assert.equal(mistralSmall.cachedInputPerMillion, null);
  assert.ok(mistralSmall.conditionalPricingNote);

  const deepseekPro = findModelPricing("DeepSeek", "deepseek-v4-pro");
  assert.ok(deepseekPro);
  assert.equal(deepseekPro.inputPerMillion, 1.32);
  assert.equal(deepseekPro.outputPerMillion, 3.96);
  assert.equal(deepseekPro.cachedInputPerMillion, 0.044);
  assert.equal(deepseekPro.unavailableReason, undefined);
  assert.equal(deepseekPro.batchInputPerMillion, null);
  assert.equal(deepseekPro.batchOutputPerMillion, null);
  assert.ok(deepseekPro.conditionalPricingNote?.includes("Off-peak hours"));

  const haiku = findModelPricing("Anthropic", "claude-haiku-5-5");
  assert.ok(haiku);
  assert.ok(haiku.conditionalPricingNote?.includes("100,000 tokens"));
});

test("combines multi-provider workloads accurately", () => {
  const w1 = createDefaultWorkload("1");
  w1.provider = "OpenAI";
  w1.model = getDefaultModelId("OpenAI"); // gpt-6.3-astra ($8 / $40)
  w1.monthlyRequests = "1000";
  w1.inputTokens = "1000";
  w1.outputTokens = "1000";

  const w2 = createDefaultWorkload("2");
  w2.provider = "Mistral AI";
  w2.model = "ministral-3-3b-25-12"; // ($0.10 / $0.10)
  w2.monthlyRequests = "2000";
  w2.inputTokens = "1000";
  w2.outputTokens = "1000";

  const r1 = validateAndCalculateWorkload(w1, 0).result;
  const r2 = validateAndCalculateWorkload(w2, 1).result;
  assert.ok(r1 && r2);

  const combined = combineWorkloadResults([r1, r2]);
  assert.equal(combined.pricedCount, 2);
  assert.equal(combined.unavailableCount, 0);
  assert.equal(combined.totalInputTokens, 3_000_000);
  assert.equal(combined.totalOutputTokens, 3_000_000);
  assert.ok(Math.abs(combined.combinedMonthlyCost - 48.4) < 1e-9);
  assert.ok(Math.abs(combined.combinedYearlyCost - 580.8) < 1e-9);
});

test("normalizes leading zeros while allowing cleared fields during editing", () => {
  assert.equal(normalizeNumericInput("010"), "10");
  assert.equal(normalizeNumericInput("018"), "18");
  assert.equal(normalizeNumericInput("00"), "0");
  assert.equal(normalizeNumericInput("0"), "0");
  assert.equal(normalizeNumericInput(""), "");
  assert.equal(normalizeNumericInput("0.5"), "0.5");
  assert.equal(normalizeNumericInput("00.5"), "0.5");
  assert.equal(normalizeNumericInput("-05"), "-5");
});

test("validates percentage fields between 0 and 100 including cleared inputs", () => {
  assert.equal(parsePercentage(""), null);
  assert.equal(parsePercentage("-1"), null);
  assert.equal(parsePercentage("101"), null);
  assert.equal(parsePercentage("abc"), null);
  assert.equal(parsePercentage("0"), 0);
  assert.equal(parsePercentage("10"), 10);
  assert.equal(parsePercentage("18"), 18);
  assert.equal(parsePercentage("100"), 100);

  const clearedWorkload = createDefaultWorkload("1");
  clearedWorkload.monthlyRequests = "1000";
  clearedWorkload.inputTokens = "500";
  clearedWorkload.outputTokens = "200";
  clearedWorkload.repeatedPrefixPercentage = "";
  clearedWorkload.batchEligiblePercentage = "105";

  const invalid = validateAndCalculateWorkload(clearedWorkload, 0);
  assert.equal(invalid.result, null);
  assert.ok(invalid.errors.repeatedPrefixPercentage.includes("0 and 100"));
  assert.ok(invalid.errors.batchEligiblePercentage.includes("0 and 100"));
});

test("enables DeepSeek V4 Pro with confirmed peak pricing and verifies 19 distinct priced models", () => {
  const uniqueIds = new Set(MODEL_CATALOG.map((m) => m.modelId));
  assert.equal(uniqueIds.size, 19);
  const pricedModels = MODEL_CATALOG.filter(
    (m) => m.inputPerMillion !== null && m.outputPerMillion !== null,
  );
  assert.equal(pricedModels.length, 19);

  const v4Pro = MODEL_CATALOG.find((m) => m.modelId === "deepseek-v4-pro");
  assert.ok(v4Pro);
  assert.equal(v4Pro.provider, "DeepSeek");
  assert.equal(v4Pro.displayName, "DeepSeek V4 Pro");
  assert.equal(v4Pro.category, "flagship");
  assert.equal(v4Pro.inputPerMillion, 1.32);
  assert.equal(v4Pro.outputPerMillion, 3.96);
  assert.equal(v4Pro.cachedInputPerMillion, 0.044);
  assert.equal(v4Pro.batchInputPerMillion, null);
  assert.equal(v4Pro.batchOutputPerMillion, null);
  assert.equal(v4Pro.unavailableReason, undefined);

  const w = createDefaultWorkload("deepseek-v4-pro-test");
  w.provider = "DeepSeek";
  w.model = "deepseek-v4-pro";
  w.monthlyRequests = "1000";
  w.inputTokens = "1000";
  w.outputTokens = "1000";
  const { result } = validateAndCalculateWorkload(w, 0);
  assert.ok(result);
  const combined = combineWorkloadResults([result]);
  assert.equal(combined.pricedCount, 1);
  assert.equal(combined.unavailableCount, 0);
  // 1M input ($1.32) + 1M output ($3.96) = $5.28/mo
  assert.ok(Math.abs(combined.combinedMonthlyCost - 5.28) < 1e-9);
});
