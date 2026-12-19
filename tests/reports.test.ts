import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  MAX_REPORT_REQUESTS_PER_IP,
  reserveReportRateLimit,
} from "@/lib/reports-guard";
import {
  MAX_REPORT_WORKLOADS,
  SaveReportRequestSchema,
} from "@/lib/reports-schema";
import {
  createAndPersistSavingsReport,
  generateShareId,
  recalculateReportFromPayload,
  type AtomicReportRpcParams,
} from "@/lib/reports-service";

function buildValidRawPayload(overrides?: {
  email?: string;
  model?: string;
  extraTamperedCost?: number;
}) {
  return {
    lead: {
      email: overrides?.email ?? "Alice@Example.com",
      company: " Acme Corp ",
      role: " CTO ",
      monthlySpendBand: "$1,000 - $10,000/mo",
    },
    workloads: [
      {
        id: "1",
        provider: "OpenAI",
        model: overrides?.model ?? "gpt-6.3-astra",
        monthlyRequests: "10000",
        inputTokens: "2000",
        outputTokens: "500",
        taskType: "Chat",
        qualityRequirement: "Must stay frontier",
        repeatedPrefixPercentage: "0",
        batchEligiblePercentage: "0",
        // Tampered client totals must be stripped/ignored cleanly
        monthlyCost: overrides?.extraTamperedCost ?? 999999,
      },
    ],
    simpleRoutingPercentage: 70,
    committedCapacityEnabled: false,
  };
}

test("validates lead email, optional fields, catalog models, and workload limits", () => {
  const valid = SaveReportRequestSchema.safeParse(buildValidRawPayload());
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.lead.email, "alice@example.com");
    assert.equal(valid.data.lead.company, "Acme Corp");
    assert.equal(valid.data.lead.role, "CTO");
    assert.equal(valid.data.lead.monthlySpendBand, "$1,000 - $10,000/mo");
    assert.equal("monthlyCost" in valid.data.workloads[0], false);
  }

  const invalidEmail = SaveReportRequestSchema.safeParse(
    buildValidRawPayload({ email: "not-an-email" }),
  );
  assert.equal(invalidEmail.success, false);

  const invalidModel = SaveReportRequestSchema.safeParse(
    buildValidRawPayload({ model: "retired-gpt-4o" }),
  );
  assert.equal(invalidModel.success, false);

  const baseWorkload = buildValidRawPayload().workloads[0];
  const tooManyWorkloads = SaveReportRequestSchema.safeParse({
    lead: { email: "ops@example.com" },
    workloads: Array.from(
      { length: MAX_REPORT_WORKLOADS + 1 },
      () => baseWorkload,
    ),
  });
  assert.equal(tooManyWorkloads.success, false);
});

test("recalculates savings deterministically server-side and ignores tampered client totals", () => {
  const parsed = SaveReportRequestSchema.parse(
    buildValidRawPayload({ extraTamperedCost: 999999 }),
  );

  // OpenAI GPT-6.3 Astra ($8/$40), 10k * 2000 in (20M) + 500 out (5M) = $360.00/mo baseline
  // Switches to DeepSeek V4 Pro ($1.32/$3.96) = $46.20/mo -> savings $313.80/mo ($3,765.60/yr)
  const recalculated = recalculateReportFromPayload(parsed);
  assert.equal(recalculated.summary.currentMonthlyCost, 360);
  assert.equal(recalculated.summary.optimizedMonthlyCost, 46.2);
  assert.equal(recalculated.summary.monthlySavings, 313.8);
  assert.equal(recalculated.summary.annualSavings, 3765.6);
  assert.equal(recalculated.summary.savingsPercentage, 87.17);
});

test("generates RFC 4122 UUID share_id compatible with public.reports.share_id uuid column", () => {
  const id = generateShareId();
  assert.match(
    id,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  );
});

test("persists lead and report atomically and returns share_id only on success", async () => {
  const parsed = SaveReportRequestSchema.parse(buildValidRawPayload());
  const captured: AtomicReportRpcParams[] = [];

  const outcome = await createAndPersistSavingsReport(parsed, {
    shareIdGenerator: () => "share_abc123",
    persistFn: async (params) => {
      captured.push(params);
      return {
        data: [
          {
            lead_id: "11111111-1111-4111-8111-111111111111",
            report_id: "22222222-2222-4222-8222-222222222222",
            share_id: params.p_share_id,
            created_at: "2026-12-17T10:00:00.000Z",
          },
        ],
        error: null,
      };
    },
  });

  assert.equal(outcome.ok, true);
  if (outcome.ok) {
    assert.equal(outcome.data.shareId, "share_abc123");
    assert.equal(
      outcome.data.leadId,
      "11111111-1111-4111-8111-111111111111",
    );
    assert.equal(
      outcome.data.reportId,
      "22222222-2222-4222-8222-222222222222",
    );
    assert.equal(outcome.data.summary.monthlySavings, 313.8);
  }
  assert.equal(captured.length, 1);
  assert.equal(captured[0].p_email, "alice@example.com");
  assert.equal(captured[0].p_monthly_savings, 313.8);
});

test("returns failure without share_id when atomic database persistence fails", async () => {
  const parsed = SaveReportRequestSchema.parse(buildValidRawPayload());

  const dbErrorOutcome = await createAndPersistSavingsReport(parsed, {
    shareIdGenerator: () => "should_not_return",
    persistFn: async () => ({
      data: null,
      error: { message: "constraint violation" },
    }),
  });
  assert.equal(dbErrorOutcome.ok, false);
  if (!dbErrorOutcome.ok) {
    assert.equal(dbErrorOutcome.status, 502);
    assert.equal("data" in dbErrorOutcome, false);
  }

  const missingRpcOutcome = await createAndPersistSavingsReport(parsed, {
    persistFn: async () => ({
      data: null,
      error: {
        code: "PGRST202",
        message: "Could not find the function public.create_lead_and_report",
      },
    }),
  });
  assert.equal(missingRpcOutcome.ok, false);
  if (!missingRpcOutcome.ok) {
    assert.equal(missingRpcOutcome.status, 502);
    assert.ok(missingRpcOutcome.error.includes("Database migration"));
  }

  const missingShareIdOutcome = await createAndPersistSavingsReport(parsed, {
    persistFn: async () => ({
      data: [],
      error: null,
    }),
  });
  assert.equal(missingShareIdOutcome.ok, false);
  if (!missingShareIdOutcome.ok) {
    assert.equal(missingShareIdOutcome.status, 502);
  }

  const thrownOutcome = await createAndPersistSavingsReport(parsed, {
    persistFn: async () => {
      throw new Error("ECONNREFUSED");
    },
  });
  assert.equal(thrownOutcome.ok, false);
  if (!thrownOutcome.ok) {
    assert.equal(thrownOutcome.status, 502);
    assert.equal(thrownOutcome.error.includes("ECONNREFUSED"), false);
  }
});

test("enforces persistent IP rate limit for report creation", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tokenmeter-rep-"));
  const statePath = path.join(tempDir, "reports-guard.json");

  try {
    const now = Date.UTC(2026, 11, 17, 10, 0, 0);
    for (let i = 0; i < MAX_REPORT_REQUESTS_PER_IP; i++) {
      const res = await reserveReportRateLimit({
        clientIp: "198.51.100.42",
        nowMs: now + i,
        statePath,
      });
      assert.equal(res.allowed, true);
    }

    const blocked = await reserveReportRateLimit({
      clientIp: "198.51.100.42",
      nowMs: now + 50,
      statePath,
    });
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.reason, "rate_limit");
    assert.ok((blocked.retryAfterSeconds ?? 0) > 0);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
