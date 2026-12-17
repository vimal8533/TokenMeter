import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  ConsultationRequestSchema,
  PriceAlertRequestSchema,
} from "@/lib/conversions-schema";
import {
  createConsultationRequest,
  createPriceDropAlert,
} from "@/lib/conversions-service";
import {
  MAX_REPORT_REQUESTS_PER_IP,
  reserveReportRateLimit,
} from "@/lib/reports-guard";
import { buildSpendTrajectoryData } from "@/lib/spend-trajectory";

function buildSampleWorkload(overrides?: { model?: string; requests?: string }) {
  return {
    id: "1",
    name: "Customer Support",
    provider: "OpenAI" as const,
    model: overrides?.model ?? "gpt-6.3-astra",
    monthlyRequests: overrides?.requests ?? "100000",
    inputTokens: "2000",
    outputTokens: "500",
    taskType: "Chat" as const,
    qualityRequirement: "Must stay frontier" as const,
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
  };
}

test("builds 12-month cumulative and monthly spend trajectory projections", () => {
  const cumulative = buildSpendTrajectoryData(1000, 300, "cumulative");
  assert.equal(cumulative.points.length, 12);
  assert.equal(cumulative.points[0].baselineSpend, 1000);
  assert.equal(cumulative.points[0].optimizedSpend, 300);
  assert.equal(cumulative.points[0].projectedSavings, 700);
  assert.equal(cumulative.points[11].baselineSpend, 12000);
  assert.equal(cumulative.points[11].optimizedSpend, 3600);
  assert.equal(cumulative.finalSavingsTotal, 8400);

  const monthly = buildSpendTrajectoryData(1000, 300, "monthly");
  assert.equal(monthly.points[0].projectedSavings, 700);
  assert.equal(monthly.points[11].baselineSpend, 1000);
  assert.equal(monthly.finalSavingsTotal, 700);
});

test("validates consultation requests, recalculates server-side, and suppresses duplicate submissions", async () => {
  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "tokenmeter-consult-"),
  );
  const guardPath = path.join(tempDir, "guard.json");

  try {
    const parsed = ConsultationRequestSchema.parse({
      email: "Lead@Example.com",
      company: " Acme Labs ",
      role: " CTO ",
      preferredWindow: "Next week",
      notes: "Evaluating multi-region rollout",
      workloads: [buildSampleWorkload()],
      simpleRoutingPercentage: 70,
      committedCapacityEnabled: false,
      // Attempted client tampering must be ignored cleanly
      estimatedMonthlySavings: 9999999,
      baselineMonthlyCost: 1,
    });

    assert.equal(parsed.email, "lead@example.com");
    assert.equal(parsed.company, "Acme Labs");
    assert.equal(parsed.preferredWindow, "Next week");
    assert.equal("estimatedMonthlySavings" in parsed, false);

    let persistCalls = 0;
    let persistedBaseline = 0;
    let persistedMonthlySavings = 0;

    const first = await createConsultationRequest(parsed, {
      guardStatePath: guardPath,
      nowMs: 1_700_000_000_000,
      persistFn: async (row) => {
        persistCalls += 1;
        persistedBaseline = row.baseline_monthly_cost;
        persistedMonthlySavings = row.estimated_monthly_savings;
        return {
          data: {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            created_at: "2026-12-17T12:00:00.000Z",
          },
          error: null,
        };
      },
      emailFn: async () => ({
        status: "accepted",
        message: "Confirmation email queued.",
      }),
    });

    assert.equal(first.ok, true);
    assert.equal(persistCalls, 1);
    // 100k req * 2k in ($8/1M = $1,600) + 500 out ($40/1M = $2,000) = $3,600 baseline -> Gemini 4 Hydrogen ($675) => $2,925 savings
    assert.equal(persistedBaseline, 3600);
    assert.equal(persistedMonthlySavings, 2925);

    // Duplicate identical submission within window is blocked before Supabase insert
    const duplicate = await createConsultationRequest(parsed, {
      guardStatePath: guardPath,
      nowMs: 1_700_000_010_000,
      persistFn: async () => {
        persistCalls += 1;
        return {
          data: {
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            created_at: "2026-12-17T12:00:10.000Z",
          },
          error: null,
        };
      },
    });

    assert.equal(duplicate.ok, false);
    assert.equal(persistCalls, 1);
    if (!duplicate.ok) {
      assert.equal(duplicate.status, 409);
      assert.equal(duplicate.duplicateSuppressed, true);
      assert.equal(
        duplicate.existingRequestId,
        "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      );
    }
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("releases consultation lock after DB error so subsequent retry succeeds", async () => {
  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "tokenmeter-consult-retry-"),
  );
  const guardPath = path.join(tempDir, "guard.json");

  try {
    const parsed = ConsultationRequestSchema.parse({
      email: "ops@example.com",
      workloads: [buildSampleWorkload()],
    });

    const failed = await createConsultationRequest(parsed, {
      guardStatePath: guardPath,
      nowMs: 1_700_000_000_000,
      persistFn: async () => ({
        data: null,
        error: {
          code: "PGRST205",
          message: "Could not find the table public.consultation_requests",
        },
      }),
    });

    assert.equal(failed.ok, false);
    if (!failed.ok) {
      assert.equal(failed.status, 503);
      assert.ok(failed.error.includes("SQL migration"));
    }

    const retried = await createConsultationRequest(parsed, {
      guardStatePath: guardPath,
      nowMs: 1_700_000_005_000,
      persistFn: async () => ({
        data: {
          id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
          created_at: "2026-12-17T12:00:05.000Z",
        },
        error: null,
      }),
      emailFn: async () => ({
        status: "skipped",
        message: "Resend skipped.",
      }),
    });

    assert.equal(retried.ok, true);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("validates price-drop alert signups, recalculates server-side, and suppresses duplicate alerts", async () => {
  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "tokenmeter-alerts-"),
  );
  const guardPath = path.join(tempDir, "guard.json");

  try {
    const parsed = PriceAlertRequestSchema.parse({
      email: "alerts@example.com",
      company: "Beta Co",
      workloads: [
        buildSampleWorkload({ model: "gpt-6-luna", requests: "10000" }),
        buildSampleWorkload({ model: "gpt-6-luna", requests: "20000" }),
      ],
    });

    let persistCalls = 0;
    let savedWatchedCount = 0;

    const first = await createPriceDropAlert(parsed, {
      guardStatePath: guardPath,
      nowMs: 1_700_000_000_000,
      persistFn: async (row) => {
        persistCalls += 1;
        savedWatchedCount = row.watched_models.length;
        return {
          data: {
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            created_at: "2026-12-17T12:00:00.000Z",
          },
          error: null,
        };
      },
      emailFn: async () => ({
        status: "skipped",
        message: "Resend skipped.",
      }),
    });

    assert.equal(first.ok, true);
    assert.equal(persistCalls, 1);
    assert.equal(savedWatchedCount, 1);

    const duplicate = await createPriceDropAlert(parsed, {
      guardStatePath: guardPath,
      nowMs: 1_700_000_010_000,
      persistFn: async () => {
        persistCalls += 1;
        return {
          data: {
            id: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
            created_at: "2026-12-17T12:00:10.000Z",
          },
          error: null,
        };
      },
    });

    assert.equal(duplicate.ok, false);
    assert.equal(persistCalls, 1);
    if (!duplicate.ok) {
      assert.equal(duplicate.status, 409);
      assert.equal(duplicate.duplicateSuppressed, true);
    }

    const invalid = PriceAlertRequestSchema.safeParse({
      email: "bad-email",
      workloads: [buildSampleWorkload()],
    });
    assert.equal(invalid.success, false);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("enforces persistent IP rate limits independently for consultations and price alerts", async () => {
  const tempDir = await fs.mkdtemp(
    path.join(os.tmpdir(), "tokenmeter-conv-rate-"),
  );
  const guardPath = path.join(tempDir, "guard.json");

  try {
    for (let i = 0; i < MAX_REPORT_REQUESTS_PER_IP; i += 1) {
      const res = await reserveReportRateLimit({
        clientIp: "consult:203.0.113.5",
        nowMs: 1_700_000_000_000 + i * 1000,
        statePath: guardPath,
      });
      assert.equal(res.allowed, true);
    }

    const blockedConsult = await reserveReportRateLimit({
      clientIp: "consult:203.0.113.5",
      nowMs: 1_700_000_020_000,
      statePath: guardPath,
    });
    assert.equal(blockedConsult.allowed, false);
    assert.equal(blockedConsult.reason, "rate_limit");

    const allowedAlert = await reserveReportRateLimit({
      clientIp: "alert:203.0.113.5",
      nowMs: 1_700_000_020_000,
      statePath: guardPath,
    });
    assert.equal(allowedAlert.allowed, true);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
