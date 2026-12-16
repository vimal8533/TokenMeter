import assert from "node:assert/strict";
import test from "node:test";
import { createDefaultWorkload } from "@/lib/calculator";
import {
  WORKLOADS_STORAGE_KEY,
  clearWorkloads,
  getNextWorkloadId,
  loadWorkloads,
  parseStoredWorkloads,
  saveWorkloads,
  serializeWorkloads,
  type StorageLike,
} from "@/lib/storage";

function createMemoryStorage(): StorageLike {
  const store = new Map<string, string>();
  return {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

test("saves and restores multiple workloads with all 9 fields preserved", () => {
  const storage = createMemoryStorage();

  const w1 = createDefaultWorkload("1");
  w1.provider = "OpenAI";
  w1.model = "gpt-6-luna";
  w1.monthlyRequests = "25000";
  w1.inputTokens = "800";
  w1.outputTokens = "300";
  w1.taskType = "Classification / Extraction";
  w1.qualityRequirement = "Cheapest that works";
  w1.repeatedPrefixPercentage = "40";
  w1.batchEligiblePercentage = "75";
  w1.errors.monthlyRequests = "transient error should not persist";

  const w2 = createDefaultWorkload("4");
  w2.provider = "Anthropic";
  w2.model = "claude-sonnet-5-5";
  w2.monthlyRequests = "5000";
  w2.inputTokens = "1200";
  w2.outputTokens = "600";
  w2.taskType = "Code Generation";
  w2.qualityRequirement = "Must stay frontier";
  w2.repeatedPrefixPercentage = "15";
  w2.batchEligiblePercentage = "0";

  assert.equal(saveWorkloads([w1, w2], storage), true);

  const restored = loadWorkloads(storage);
  assert.ok(restored);
  assert.equal(restored.length, 2);

  assert.equal(restored[0].id, "1");
  assert.equal(restored[0].provider, "OpenAI");
  assert.equal(restored[0].model, "gpt-6-luna");
  assert.equal(restored[0].monthlyRequests, "25000");
  assert.equal(restored[0].inputTokens, "800");
  assert.equal(restored[0].outputTokens, "300");
  assert.equal(restored[0].taskType, "Classification / Extraction");
  assert.equal(restored[0].qualityRequirement, "Cheapest that works");
  assert.equal(restored[0].repeatedPrefixPercentage, "40");
  assert.equal(restored[0].batchEligiblePercentage, "75");
  assert.equal(restored[0].errors.monthlyRequests, "");

  assert.equal(restored[1].id, "4");
  assert.equal(restored[1].provider, "Anthropic");
  assert.equal(restored[1].model, "claude-sonnet-5-5");
  assert.equal(restored[1].taskType, "Code Generation");
  assert.equal(restored[1].qualityRequirement, "Must stay frontier");
  assert.equal(getNextWorkloadId(restored), 5);
});

test("preserves workload removal and clears cleanly on reset", () => {
  const storage = createMemoryStorage();
  const w1 = createDefaultWorkload("1");
  const w2 = createDefaultWorkload("2");
  saveWorkloads([w1, w2], storage);
  saveWorkloads([w2], storage);

  const restored = loadWorkloads(storage);
  assert.ok(restored);
  assert.equal(restored.length, 1);
  assert.equal(restored[0].id, "2");

  assert.equal(clearWorkloads(storage), true);
  assert.equal(loadWorkloads(storage), null);
});

test("handles corrupted JSON and invalid stored structures safely", () => {
  assert.equal(parseStoredWorkloads("{not valid json"), null);
  assert.equal(parseStoredWorkloads("null"), null);
  assert.equal(parseStoredWorkloads("123"), null);
  assert.equal(parseStoredWorkloads("{}"), null);
  assert.equal(parseStoredWorkloads('{"version":1,"workloads":[]}'), null);
  assert.equal(parseStoredWorkloads('{"version":1,"workloads":["bad"]}'), null);
});

test("sanitizes invalid or legacy field values without crashing", () => {
  const raw = JSON.stringify({
    version: 1,
    workloads: [
      {
        id: "1",
        provider: "UnknownProvider",
        model: "NonExistentModel",
        monthlyRequests: "-50",
        inputTokens: "abc",
        outputTokens: 250,
        taskType: "InvalidTask",
        qualityRequirement: "InvalidQuality",
        repeatedPrefixPercentage: "150",
        batchEligiblePercentage: "-10",
      },
      {
        id: "1",
        provider: "Google",
        model: "GPT-4o",
        monthlyRequests: "1000",
        inputTokens: "400",
        outputTokens: "100",
        taskType: "RAG / Q&A",
        qualityRequirement: "Good enough is fine",
        repeatedPrefixPercentage: "010",
        batchEligiblePercentage: "018",
      },
    ],
  });

  const restored = parseStoredWorkloads(raw);
  assert.ok(restored);
  assert.equal(restored.length, 2);

  assert.equal(restored[0].provider, "OpenAI");
  assert.equal(restored[0].model, "gpt-6.3-astra");
  assert.equal(restored[0].monthlyRequests, "");
  assert.equal(restored[0].inputTokens, "");
  assert.equal(restored[0].outputTokens, "250");
  assert.equal(restored[0].taskType, "Chat");
  assert.equal(restored[0].qualityRequirement, "Must stay frontier");
  assert.equal(restored[0].repeatedPrefixPercentage, "0");
  assert.equal(restored[0].batchEligiblePercentage, "0");

  assert.equal(restored[1].id, "2");
  assert.equal(restored[1].provider, "Google Gemini");
  assert.equal(restored[1].model, "gemini-4-carbon");
  assert.equal(restored[1].taskType, "RAG / Q&A");
  assert.equal(restored[1].repeatedPrefixPercentage, "10");
  assert.equal(restored[1].batchEligiblePercentage, "18");
});

test("handles storage errors gracefully and excludes sensitive fields", () => {
  const failingStorage: StorageLike = {
    getItem() {
      throw new Error("SecurityError");
    },
    setItem() {
      throw new Error("QuotaExceededError");
    },
    removeItem() {
      throw new Error("SecurityError");
    },
  };

  const w = createDefaultWorkload("1");
  assert.equal(loadWorkloads(failingStorage), null);
  assert.equal(saveWorkloads([w], failingStorage), false);
  assert.equal(clearWorkloads(failingStorage), false);

  const json = serializeWorkloads([w]);
  assert.equal(json.includes("apiKey"), false);
  assert.equal(json.includes("errors"), false);
  assert.equal(WORKLOADS_STORAGE_KEY, "tokenmeter_workloads_v1");
});

test("preserves unavailableRequestedModel and unresolved model state across storage round-trip", () => {
  const storage = createMemoryStorage();
  const w = createDefaultWorkload("1");
  w.provider = "OpenAI";
  w.model = "";
  w.unavailableRequestedModel = "GPT-4o";
  w.monthlyRequests = "10000";
  w.inputTokens = "500";
  w.outputTokens = "200";
  w.aiInferredFields = ["taskType"];

  assert.equal(saveWorkloads([w], storage), true);
  const restored = loadWorkloads(storage);
  assert.ok(restored);
  assert.equal(restored[0].model, "");
  assert.equal(restored[0].unavailableRequestedModel, "GPT-4o");
  assert.deepEqual(restored[0].aiInferredFields, ["taskType"]);
});
