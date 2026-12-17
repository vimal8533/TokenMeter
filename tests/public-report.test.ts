import assert from "node:assert/strict";
import test from "node:test";
import {
  PUBLIC_REPORT_SELECT_COLUMNS,
  getPublicReportByShareId,
  isValidShareId,
  sanitizePublicReportRow,
  type RawPublicReportRow,
} from "@/lib/public-reports";

const VALID_SHARE_ID = "3063f8fc-d51a-42b8-be6d-7e9d721179f4";

function buildMockRawRowWithPrivateFields(): RawPublicReportRow {
  return {
    id: "99999999-9999-4999-8999-999999999999",
    lead_id: "88888888-8888-4888-8888-888888888888",
    email: "secret-user@privatecompany.com",
    company: "Confidential Acme Corp",
    role: "VP Engineering",
    monthly_spend_band: "$10,000 - $50,000/mo",
    share_id: VALID_SHARE_ID,
    workloads: [
      {
        index: 0,
        provider: "OpenAI",
        model: "gpt-6.3-astra",
        monthlyRequests: 10000,
        inputTokens: 1000,
        outputTokens: 250,
        taskType: "Chat",
        qualityRequirement: "Must stay frontier",
        repeatedPrefixPercentage: 0,
        batchEligiblePercentage: 0,
      },
    ],
    optimization_results: {
      settings: {
        simpleRoutingPercentage: 70,
        complexRoutingPercentage: 30,
        committedCapacityEnabled: false,
      },
      strategyContributions: {
        modelSwitchingMonthly: 97.5,
        dynamicRoutingMonthly: 0,
        promptCachingMonthly: 0,
        batchProcessingMonthly: 0,
        committedCapacityMonthly: 0,
      },
      workloads: [
        {
          workloadIndex: 0,
          baseSelectedStrategy: "full-model-switching",
          commitmentDecision: "disabled",
          costBeforeCommitment: 22.5,
          finalOptimizedMonthlyCost: 22.5,
          recommendedModelId: "gemini-4-hydrogen",
        },
      ],
    },
    current_monthly_cost: 120,
    optimized_monthly_cost: 22.5,
    monthly_savings: 97.5,
    annual_savings: 1170,
    savings_percentage: 81.25,
    created_at: "2026-12-17T11:07:58.235592+00:00",
  };
}

test("explicit SQL projection excludes all personal and lead identifiers", () => {
  const columns = PUBLIC_REPORT_SELECT_COLUMNS.split(",").map((c) => c.trim());
  assert.equal(columns.includes("email"), false);
  assert.equal(columns.includes("company"), false);
  assert.equal(columns.includes("role"), false);
  assert.equal(columns.includes("monthly_spend_band"), false);
  assert.equal(columns.includes("lead_id"), false);
  assert.equal(columns.includes("id"), false);
  assert.ok(columns.includes("share_id"));
  assert.ok(columns.includes("optimization_results"));
});

test("validates share_id UUID format and skips DB lookup for invalid IDs", async () => {
  assert.equal(isValidShareId(VALID_SHARE_ID), true);
  assert.equal(isValidShareId("not-a-uuid"), false);
  assert.equal(isValidShareId(""), false);
  assert.equal(isValidShareId("../admin"), false);

  let fetchCalled = false;
  const result = await getPublicReportByShareId("invalid-share-id", async () => {
    fetchCalled = true;
    return { data: null, error: null };
  });

  assert.equal(fetchCalled, false);
  assert.equal(result, null);
});

test("sanitizes DB rows using an explicit allowlist and strips all private fields", () => {
  const raw = buildMockRawRowWithPrivateFields();
  const sanitized = sanitizePublicReportRow(raw);
  assert.ok(sanitized);

  const serialized = JSON.stringify(sanitized);
  assert.equal(serialized.includes("secret-user@privatecompany.com"), false);
  assert.equal(serialized.includes("Confidential Acme Corp"), false);
  assert.equal(serialized.includes("VP Engineering"), false);
  assert.equal(serialized.includes("$10,000 - $50,000/mo"), false);
  assert.equal(
    serialized.includes("88888888-8888-4888-8888-888888888888"),
    false,
  );
  assert.equal(
    serialized.includes("99999999-9999-4999-8999-999999999999"),
    false,
  );
  assert.equal("email" in sanitized, false);
  assert.equal("lead_id" in sanitized, false);

  assert.equal(sanitized.shareId, VALID_SHARE_ID);
  assert.equal(sanitized.summary.currentMonthlyCost, 120);
  assert.equal(sanitized.summary.optimizedMonthlyCost, 22.5);
  assert.equal(sanitized.summary.monthlySavings, 97.5);
  assert.equal(sanitized.summary.annualSavings, 1170);
  assert.equal(sanitized.summary.savingsPercentage, 81.25);
  assert.equal(sanitized.strategyContributions.modelSwitchingMonthly, 97.5);
  assert.equal(sanitized.workloads.length, 1);
  assert.equal(sanitized.workloads[0].modelDisplayName, "GPT-6.3 Astra");
  assert.equal(
    sanitized.workloads[0].recommendedModelDisplayName,
    "Gemini 4 Hydrogen",
  );
});

test("returns null cleanly for nonexistent share_id or database retrieval failure", async () => {
  const missing = await getPublicReportByShareId(VALID_SHARE_ID, async () => ({
    data: null,
    error: null,
  }));
  assert.equal(missing, null);

  const dbFailure = await getPublicReportByShareId(
    VALID_SHARE_ID,
    async () => ({
      data: null,
      error: { code: "PGRST000", message: "connection failure" },
    }),
  );
  assert.equal(dbFailure, null);
});
