import { Resend } from "resend";
import { renderSavingsReportEmail } from "@/lib/email-template";
import {
  buildEmailDedupKey,
  completeEmailDispatch,
  reserveEmailDispatch,
} from "@/lib/reports-guard";
import type { PersistedSavingsReport } from "@/lib/reports-service";

export interface ResendServerConfig {
  apiKey: string;
  fromEmail: string;
}

export type EmailDeliveryStatus =
  | "accepted"
  | "failed"
  | "skipped"
  | "duplicate_suppressed";

export interface EmailDeliveryResult {
  status: EmailDeliveryStatus;
  message: string;
  emailId?: string;
  reason?: string;
}

export interface SendEmailAdapterParams {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
}

export type SendEmailFn = (params: SendEmailAdapterParams) => Promise<{
  data: { id: string } | null;
  error: { name?: string; message?: string; statusCode?: number | null } | null;
}>;

export function getResendServerConfig(): ResendServerConfig | null {
  if (typeof window !== "undefined") {
    throw new Error("getResendServerConfig must only be called on the server.");
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey || !fromEmail) {
    return null;
  }

  return { apiKey, fromEmail };
}

export function resolvePublicReportUrl(
  shareId: string,
  requestUrl?: string,
): string {
  const configuredBase = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configuredBase) {
    try {
      const parsed = new URL(configuredBase);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return `${parsed.origin}/report/${shareId}`;
      }
    } catch {
      // Fall back below if env URL is malformed
    }
  }

  if (requestUrl) {
    try {
      const parsed = new URL(requestUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return `${parsed.origin}/report/${shareId}`;
      }
    } catch {
      // Fall back below
    }
  }

  return `http://localhost:3000/report/${shareId}`;
}

function logSanitizedEmailError(
  stage: string,
  error: { name?: string; message?: string; statusCode?: number | null } | unknown,
): void {
  if (error && typeof error === "object" && !(error instanceof Error)) {
    const e = error as {
      name?: string;
      message?: string;
      statusCode?: number | null;
    };
    console.error("[email] Resend delivery request failed", {
      stage,
      name: e.name ?? "ResendError",
      statusCode: e.statusCode ?? null,
      message: e.message ?? "Unknown provider error",
    });
    return;
  }

  console.error("[email] Resend delivery exception", {
    stage,
    name: error instanceof Error ? error.name : "UnknownError",
    message: error instanceof Error ? error.message : String(error),
  });
}

async function defaultSendEmail(
  apiKey: string,
  params: SendEmailAdapterParams,
): ReturnType<SendEmailFn> {
  const resend = new Resend(apiKey);
  const response = await resend.emails.send(
    {
      from: params.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    },
    { idempotencyKey: params.idempotencyKey },
  );

  return {
    data: response.data ? { id: response.data.id } : null,
    error: response.error
      ? {
          name: response.error.name,
          message: response.error.message,
          statusCode: response.error.statusCode,
        }
      : null,
  };
}

/**
 * Sends a transactional savings report email via Resend ONLY after the report
 * has been saved in Supabase, enforcing duplicate suppression and safe failure.
 */
export async function sendSavingsReportEmail(
  params: {
    recipientEmail: string;
    report: PersistedSavingsReport;
    dedupPayload: {
      workloads: unknown;
      simpleRoutingPercentage: number;
      committedCapacityEnabled: boolean;
    };
    requestUrl?: string;
  },
  deps?: {
    config?: ResendServerConfig | null;
    sendEmailFn?: SendEmailFn;
    guardStatePath?: string;
    nowMs?: number;
  },
): Promise<EmailDeliveryResult> {
  if (typeof window !== "undefined") {
    throw new Error("sendSavingsReportEmail must only run on the server.");
  }

  const config =
    deps && "config" in deps ? deps.config : getResendServerConfig();

  if (!config) {
    console.warn("[email] Resend is not configured; skipping email dispatch.");
    return {
      status: "skipped",
      reason: "missing_config",
      message:
        "Report saved cleanly, but transactional email is not configured on the server.",
    };
  }

  const dedupKey = buildEmailDedupKey({
    email: params.recipientEmail,
    workloads: params.dedupPayload.workloads,
    simpleRoutingPercentage: params.dedupPayload.simpleRoutingPercentage,
    committedCapacityEnabled: params.dedupPayload.committedCapacityEnabled,
  });

  const reservation = await reserveEmailDispatch({
    dedupKey,
    shareId: params.report.shareId,
    nowMs: deps?.nowMs,
    statePath: deps?.guardStatePath,
  });

  if (!reservation.allowed) {
    if (reservation.reason === "duplicate_submission") {
      return {
        status: "duplicate_suppressed",
        reason: "duplicate_submission",
        message:
          "An email request for this report configuration was already queued recently. No duplicate email was sent.",
      };
    }

    return {
      status: "failed",
      reason: "guard_error",
      message:
        "Your report was saved, but duplicate-send protection could not verify email state right now.",
    };
  }

  const shareUrl = resolvePublicReportUrl(
    params.report.shareId,
    params.requestUrl,
  );
  const rendered = renderSavingsReportEmail({
    shareId: params.report.shareId,
    shareUrl,
    currentMonthlyCost: params.report.summary.currentMonthlyCost,
    optimizedMonthlyCost: params.report.summary.optimizedMonthlyCost,
    monthlySavings: params.report.summary.monthlySavings,
    annualSavings: params.report.summary.annualSavings,
    savingsPercentage: params.report.summary.savingsPercentage,
  });

  const sendFn: SendEmailFn =
    deps?.sendEmailFn ?? ((p) => defaultSendEmail(config.apiKey, p));

  try {
    const response = await sendFn({
      from: config.fromEmail,
      to: params.recipientEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      idempotencyKey: `tokenmeter-report-${params.report.shareId}`,
    });

    if (response.error || !response.data?.id) {
      logSanitizedEmailError(
        "resend_emails_send",
        response.error ?? { message: "Resend returned no email ID" },
      );
      await completeEmailDispatch({
        dedupKey,
        sent: false,
        shareId: params.report.shareId,
        nowMs: deps?.nowMs,
        statePath: deps?.guardStatePath,
      });
      return {
        status: "failed",
        reason: "provider_error",
        message:
          "Your report was saved and is accessible via the link below, but the email request failed.",
      };
    }

    await completeEmailDispatch({
      dedupKey,
      sent: true,
      shareId: params.report.shareId,
      nowMs: deps?.nowMs,
      statePath: deps?.guardStatePath,
    });

    return {
      status: "accepted",
      emailId: response.data.id,
      message:
        "Report saved. Email request accepted and queued by the delivery provider (inbox arrival depends on downstream mail processing).",
    };
  } catch (error) {
    logSanitizedEmailError("resend_exception", error);
    await completeEmailDispatch({
      dedupKey,
      sent: false,
      shareId: params.report.shareId,
      nowMs: deps?.nowMs,
      statePath: deps?.guardStatePath,
    });
    return {
      status: "failed",
      reason: "exception",
      message:
        "Your report was saved and is accessible via the link below, but sending the email encountered a network error.",
    };
  }
}
