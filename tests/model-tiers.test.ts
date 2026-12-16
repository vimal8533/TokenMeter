import assert from "node:assert/strict";
import test from "node:test";
import { MODEL_CATALOG } from "@/data/pricing";
import { TASK_TYPES } from "@/lib/calculator";
import {
  MODEL_QUALITY_PROFILES,
  QUALITY_TIERS,
  findEligibleAlternativeModels,
  getMinimumTierForRequirement,
  getModelTaskTier,
  supportsTaskCapabilities,
} from "@/lib/model-tiers";

test("assigns valid quality tiers for every catalog model across all 6 task types", () => {
  for (const entry of MODEL_CATALOG) {
    const profile = MODEL_QUALITY_PROFILES[entry.modelId];
    assert.ok(profile, `Missing quality profile for ${entry.modelId}`);

    for (const taskType of TASK_TYPES) {
      const tier = profile.taskTiers[taskType];
      assert.ok(
        (QUALITY_TIERS as readonly string[]).includes(tier),
        `Invalid tier ${String(tier)} for ${entry.modelId} on ${taskType}`,
      );
    }
  }
});

test("maps user quality requirements to minimum acceptable task tiers", () => {
  assert.equal(getMinimumTierForRequirement("Must stay frontier"), "Frontier");
  assert.equal(getMinimumTierForRequirement("Good enough is fine"), "Good");
  assert.equal(getMinimumTierForRequirement("Cheapest that works"), "Basic");
});

test("keeps task quality tiers distinct from provider pricing tiers", () => {
  assert.equal(
    getModelTaskTier("ministral-3-3b-25-12", "Classification / Extraction"),
    "Good",
  );
  assert.equal(
    getModelTaskTier("ministral-3-3b-25-12", "Code Generation"),
    "Basic",
  );
  assert.equal(getModelTaskTier("mistral-large-4-0", "RAG / Q&A"), "Frontier");
  assert.equal(
    getModelTaskTier("mistral-large-4-0", "Code Generation"),
    "Good",
  );
});

test("enforces task capability requirements and context window bounds", () => {
  assert.equal(
    supportsTaskCapabilities(
      {
        contextWindowTokens: 128_000,
        supportsToolCalling: false,
        supportsStructuredOutput: true,
        supportsReasoning: true,
      },
      "Agentic / Multi-step",
    ),
    false,
  );

  assert.equal(
    supportsTaskCapabilities(
      {
        contextWindowTokens: 64_000,
        supportsToolCalling: true,
        supportsStructuredOutput: false,
        supportsReasoning: false,
      },
      "Classification / Extraction",
    ),
    false,
  );

  assert.equal(
    supportsTaskCapabilities(
      {
        contextWindowTokens: 256_000,
        supportsToolCalling: true,
        supportsStructuredOutput: true,
        supportsReasoning: true,
      },
      "Summarisation",
      500_000,
    ),
    false,
  );
});

test("filters eligible alternative models by task, quality, capabilities, and pricing", () => {
  const frontierCode = findEligibleAlternativeModels({
    taskType: "Code Generation",
    qualityRequirement: "Must stay frontier",
    excludeModelId: "gpt-6.3-astra",
  });

  assert.ok(frontierCode.length >= 2);
  assert.ok(
    frontierCode.every(
      (c) =>
        c.taskQualityTier === "Frontier" &&
        c.pricing.modelId !== "gpt-6.3-astra" &&
        c.pricing.inputPerMillion !== null &&
        c.pricing.outputPerMillion !== null,
    ),
  );
  assert.ok(
    frontierCode.some((c) => c.pricing.modelId === "claude-opus-5-5"),
  );
  assert.ok(
    !frontierCode.some((c) => c.pricing.modelId === "gpt-6-luna"),
  );

  const goodExtraction = findEligibleAlternativeModels({
    taskType: "Classification / Extraction",
    qualityRequirement: "Good enough is fine",
  });
  assert.ok(
    goodExtraction.some((c) => c.pricing.modelId === "claude-haiku-5-5"),
  );
  assert.ok(
    goodExtraction.some((c) => c.pricing.modelId === "ministral-3-3b-25-12"),
  );

  // Context requirement >256K excludes 256K Mistral models
  const longContextRag = findEligibleAlternativeModels({
    taskType: "RAG / Q&A",
    qualityRequirement: "Cheapest that works",
    minRequiredContextTokens: 500_000,
  });
  assert.ok(
    !longContextRag.some((c) => c.pricing.modelId === "ministral-3-3b-25-12"),
  );
  assert.ok(
    longContextRag.some((c) => c.pricing.modelId === "gpt-6-luna"),
  );
});
