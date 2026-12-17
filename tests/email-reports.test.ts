import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  sendSavingsReportEmail,
  type SendEmailAdapterParams,
} from "@/lib/email-service";
import { renderSavingsReportEmail } from "@/lib/email-template";
import type { PersistedSavingsReport } from "@/lib/reports-service";

const SAMPLE_REPORT: PersistedSavingsReport = {
  leadId: "11111111-1111-4111-8111-111111111111",
  reportId: "22222222-2222-4222-8222-222222222222",
  shareId: "3063f8fc-d51a-42b8-be6d-7e9d721179f4",
  createdAt: "2026-12-17T11:07:58.235592+00:00",
  summary: {
    currentMonthlyCost: 360,
    optimizedMonthlyCost: 67.5,
    monthlySavings: 292.5,
    annualSavings: 3510,
    savingsPercentage: 81.25,
  },
};

const SAMPLE_DEDUP_WORKLOADS = [
  {
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    monthlyRequests: "10000",
    inputTokens: "2000",
    outputTokens: "500",
    taskType: "Chat",
    qualityRequirement: "Must stay frontier",
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
  },
];

const TEST_RESEND_CONFIG = {
  apiKey: "re_test_key_placeholder",
  fromEmail: "TokenMeter <reports@tokenmeter.example>",
};

test("renders responsive HTML and text email with server-calculated savings and View Full Report CTA", () => {
  const rendered = renderSavingsReportEmail({
    shareId: SAMPLE_REPORT.shareId,
    shareUrl: `https://tokenmeter.example/report/${SAMPLE_REPORT.shareId}`,
    ...SAMPLE_REPORT.summary,
  });

  assert.ok(rendered.subject.includes("$292.50/mo"));
  assert.ok(rendered.subject.includes("81.3%"));
  assert.ok(rendered.html.includes("TokenMeter"));
  assert.ok(rendered.html.includes("$360.00"));
  assert.ok(rendered.html.includes("$67.50"));
  assert.ok(rendered.html.includes("$292.50"));
  assert.ok(rendered.html.includes("$3,510.00"));
  assert.ok(rendered.html.includes("81.3%"));
  assert.ok(rendered.html.includes("View Full Report"));
  assert.ok(
    rendered.html.includes(
      `https://tokenmeter.example/report/${SAMPLE_REPORT.shareId}`,
    ),
  );
  assert.ok(rendered.text.includes("View Full Report:"));
});

test("sends transactional email via Resend on valid save and returns accepted status", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tokenmeter-email-"));
  const statePath = path.join(tempDir, "guard.json");
  const sentPayloads: SendEmailAdapterParams[] = [];

  try {
    const result = await sendSavingsReportEmail(
      {
        recipientEmail: "alice@example.com",
        report: SAMPLE_REPORT,
        dedupPayload: {
          workloads: SAMPLE_DEDUP_WORKLOADS,
          simpleRoutingPercentage: 70,
          committedCapacityEnabled: false,
        },
        requestUrl: "https://app.tokenmeter.example/api/reports",
      },
      {
        config: TEST_RESEND_CONFIG,
        guardStatePath: statePath,
        nowMs: 1_700_000_000_000,
        sendEmailFn: async (params) => {
          sentPayloads.push(params);
          return { data: { id: "email_12345" }, error: null };
        },
      },
    );

    assert.equal(result.status, "accepted");
    assert.equal(result.emailId, "email_12345");
    assert.equal(sentPayloads.length, 1);
    assert.equal(sentPayloads[0].to, "alice@example.com");
    assert.equal(sentPayloads[0].from, TEST_RESEND_CONFIG.fromEmail);
    assert.equal(
      sentPayloads[0].idempotencyKey,
      `tokenmeter-report-${SAMPLE_REPORT.shareId}`,
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("handles missing Resend configuration gracefully without blocking saved reports", async () => {
  let called = false;
  const result = await sendSavingsReportEmail(
    {
      recipientEmail: "alice@example.com",
      report: SAMPLE_REPORT,
      dedupPayload: {
        workloads: SAMPLE_DEDUP_WORKLOADS,
        simpleRoutingPercentage: 70,
        committedCapacityEnabled: false,
      },
    },
    {
      config: null,
      sendEmailFn: async () => {
        called = true;
        return { data: { id: "unexpected" }, error: null };
      },
    },
  );

  assert.equal(called, false);
  assert.equal(result.status, "skipped");
  assert.equal(result.reason, "missing_config");
});

test("handles email delivery failures safely and allows subsequent retry", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tokenmeter-email-"));
  const statePath = path.join(tempDir, "guard.json");
  let attempts = 0;

  try {
    const failed = await sendSavingsReportEmail(
      {
        recipientEmail: "alice@example.com",
        report: SAMPLE_REPORT,
        dedupPayload: {
          workloads: SAMPLE_DEDUP_WORKLOADS,
          simpleRoutingPercentage: 70,
          committedCapacityEnabled: false,
        },
      },
      {
        config: TEST_RESEND_CONFIG,
        guardStatePath: statePath,
        nowMs: 1_700_000_000_000,
        sendEmailFn: async () => {
          attempts += 1;
          return {
            data: null,
            error: {
              name: "validation_error",
              message: "Domain not verified",
              statusCode: 403,
            },
          };
        },
      },
    );

    assert.equal(failed.status, "failed");
    assert.equal(failed.reason, "provider_error");
    assert.equal(failed.message.includes("saved"), true);
    assert.equal(attempts, 1);

    // Failed send must NOT poison deduplication lock — retry succeeds cleanly
    const retried = await sendSavingsReportEmail(
      {
        recipientEmail: "alice@example.com",
        report: SAMPLE_REPORT,
        dedupPayload: {
          workloads: SAMPLE_DEDUP_WORKLOADS,
          simpleRoutingPercentage: 70,
          committedCapacityEnabled: false,
        },
      },
      {
        config: TEST_RESEND_CONFIG,
        guardStatePath: statePath,
        nowMs: 1_700_000_005_000,
        sendEmailFn: async () => {
          attempts += 1;
          return { data: { id: "email_retry_ok" }, error: null };
        },
      },
    );

    assert.equal(retried.status, "accepted");
    assert.equal(retried.emailId, "email_retry_ok");
    assert.equal(attempts, 2);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});

test("suppresses duplicate transactional emails for repeated identical submissions", async () => {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tokenmeter-email-"));
  const statePath = path.join(tempDir, "guard.json");
  let callCount = 0;

  try {
    const first = await sendSavingsReportEmail(
      {
        recipientEmail: "alice@example.com",
        report: SAMPLE_REPORT,
        dedupPayload: {
          workloads: SAMPLE_DEDUP_WORKLOADS,
          simpleRoutingPercentage: 70,
          committedCapacityEnabled: false,
        },
      },
      {
        config: TEST_RESEND_CONFIG,
        guardStatePath: statePath,
        nowMs: 1_700_000_000_000,
        sendEmailFn: async () => {
          callCount += 1;
          return { data: { id: "email_first" }, error: null };
        },
      },
    );
    assert.equal(first.status, "accepted");
    assert.equal(callCount, 1);

    const duplicate = await sendSavingsReportEmail(
      {
        recipientEmail: "alice@example.com",
        report: SAMPLE_REPORT,
        dedupPayload: {
          workloads: SAMPLE_DEDUP_WORKLOADS,
          simpleRoutingPercentage: 70,
          committedCapacityEnabled: false,
        },
      },
      {
        config: TEST_RESEND_CONFIG,
        guardStatePath: statePath,
        nowMs: 1_700_000_010_000,
        sendEmailFn: async () => {
          callCount += 1;
          return { data: { id: "email_duplicate_should_not_send" }, error: null };
        },
      },
    );
    assert.equal(duplicate.status, "duplicate_suppressed");
    assert.equal(callCount, 1);
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
});
