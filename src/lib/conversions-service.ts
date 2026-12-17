import { Resend } from "resend";
import { findModelPricing } from "@/data/pricing";
import type {
  ConsultationRequestPayload,
  PriceAlertRequestPayload,
} from "@/lib/conversions-schema";
import { formatUsd } from "@/lib/calculator";
import {
  getResendServerConfig,
  type EmailDeliveryStatus,
} from "@/lib/email-service";
import {
  buildEmailDedupKey,
  completeEmailDispatch,
  reserveEmailDispatch,
} from "@/lib/reports-guard";
import { recalculateReportFromPayload } from "@/lib/reports-service";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export interface ConsultationPersistRow {
  id: string;
  created_at: string;
}

export interface PriceAlertPersistRow {
  id: string;
  created_at: string;
}

export type PersistConsultationFn = (row: {
  email: string;
  company: string | null;
  role: string | null;
  preferred_window: string;
  notes: string | null;
  baseline_monthly_cost: number;
  optimized_monthly_cost: number;
  estimated_monthly_savings: number;
  estimated_annual_savings: number;
  workload_count: number;
  workloads: unknown;
}) => Promise<{
  data: ConsultationPersistRow | null;
  error: { code?: string; message?: string; details?: string } | null;
}>;

export type PersistPriceAlertFn = (row: {
  email: string;
  company: string | null;
  watched_models: Array<{
    provider: string;
    modelId: string;
    modelDisplayName: string;
  }>;
  baseline_monthly_cost: number;
  optimized_monthly_cost: number;
  estimated_monthly_savings: number;
}) => Promise<{
  data: PriceAlertPersistRow | null;
  error: { code?: string; message?: string; details?: string } | null;
}>;

export interface ConversionOutcome {
  ok: true;
  data: {
    requestId: string;
    createdAt: string;
    baselineMonthlyCost: number;
    optimizedMonthlyCost: number;
    estimatedMonthlySavings: number;
    estimatedAnnualSavings: number;
    calendarUrl?: string;
    emailDelivery: {
      status: EmailDeliveryStatus;
      message: string;
    };
  };
}

export type ConversionServiceResult =
  | ConversionOutcome
  | {
      ok: false;
      status: number;
      error: string;
      duplicateSuppressed?: boolean;
      existingRequestId?: string;
    };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isMissingMigrationError(code?: string): boolean {
  return code === "PGRST205" || code === "42P01";
}

function getSafeCalendarUrl(): string | undefined {
  const raw = process.env.METERLINE_CALENDAR_URL?.trim();
  if (!raw) {
    return undefined;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

async function defaultPersistConsultation(
  row: Parameters<PersistConsultationFn>[0],
): ReturnType<PersistConsultationFn> {
  const supabase = createSupabaseServerClient();
  const response = await supabase
    .from("consultation_requests")
    .insert(row)
    .select("id, created_at")
    .single();

  return {
    data: response.data as ConsultationPersistRow | null,
    error: response.error
      ? {
          code: response.error.code,
          message: response.error.message,
          details: response.error.details,
        }
      : null,
  };
}

async function defaultPersistPriceAlert(
  row: Parameters<PersistPriceAlertFn>[0],
): ReturnType<PersistPriceAlertFn> {
  const supabase = createSupabaseServerClient();
  const response = await supabase
    .from("price_drop_alerts")
    .insert(row)
    .select("id, created_at")
    .single();

  return {
    data: response.data as PriceAlertPersistRow | null,
    error: response.error
      ? {
          code: response.error.code,
          message: response.error.message,
          details: response.error.details,
        }
      : null,
  };
}

async function sendOptionalConfirmationEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey: string;
}): Promise<{ status: EmailDeliveryStatus; message: string }> {
  const config = getResendServerConfig();
  if (!config) {
    return {
      status: "skipped",
      message:
        "Request saved in database. Confirmation email skipped because Resend is not configured on the server.",
    };
  }

  try {
    const resend = new Resend(config.apiKey);
    const res = await resend.emails.send(
      {
        from: config.fromEmail,
        to: params.to,
        subject: params.subject,
        html: params.html,
        text: params.text,
      },
      { idempotencyKey: params.idempotencyKey },
    );

    if (res.error || !res.data?.id) {
      console.error("[conversions] Confirmation email failed", {
        name: res.error?.name ?? "ResendError",
        statusCode: res.error?.statusCode ?? null,
        message: res.error?.message ?? "Unknown provider error",
      });
      return {
        status: "failed",
        message:
          "Request saved in database, but the confirmation email could not be queued.",
      };
    }

    return {
      status: "accepted",
      message:
        "Request saved and confirmation email queued by the delivery provider.",
    };
  } catch {
    return {
      status: "failed",
      message:
        "Request saved in database, but sending the confirmation email encountered a network error.",
    };
  }
}

/**
 * Validates, recalculates server-side savings, and persists a Meterline
 * consultation request to Supabase.
 */
export async function createConsultationRequest(
  payload: ConsultationRequestPayload,
  deps?: {
    persistFn?: PersistConsultationFn;
    emailFn?: (
      p: Parameters<typeof sendOptionalConfirmationEmail>[0],
    ) => Promise<{ status: EmailDeliveryStatus; message: string }>;
    guardStatePath?: string;
    nowMs?: number;
  },
): Promise<ConversionServiceResult> {
  let calculated: ReturnType<typeof recalculateReportFromPayload>;
  try {
    calculated = recalculateReportFromPayload({
      lead: {
        email: payload.email,
        company: payload.company,
        role: payload.role,
        monthlySpendBand: null,
      },
      workloads: payload.workloads,
      simpleRoutingPercentage: payload.simpleRoutingPercentage,
      committedCapacityEnabled: payload.committedCapacityEnabled,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message.startsWith("VALIDATION_FAILED:")
        ? error.message.replace("VALIDATION_FAILED:", "")
        : "Invalid workload configuration.";
    return { ok: false, status: 400, error: message };
  }

  const dedupKey = `consult:${buildEmailDedupKey({
    email: payload.email,
    workloads: {
      workloads: payload.workloads,
      preferredWindow: payload.preferredWindow,
      notes: payload.notes,
    },
    simpleRoutingPercentage: payload.simpleRoutingPercentage,
    committedCapacityEnabled: payload.committedCapacityEnabled,
  })}`;

  const reservation = await reserveEmailDispatch({
    dedupKey,
    shareId: "pending",
    nowMs: deps?.nowMs,
    statePath: deps?.guardStatePath,
  });

  if (!reservation.allowed) {
    if (reservation.reason === "duplicate_submission") {
      return {
        ok: false,
        status: 409,
        duplicateSuppressed: true,
        existingRequestId:
          reservation.existingShareId &&
          reservation.existingShareId !== "pending"
            ? reservation.existingShareId
            : undefined,
        error:
          "A consultation request for this email and workload configuration was already submitted recently. Duplicate submission prevented.",
      };
    }

    return {
      ok: false,
      status: 503,
      error:
        "Unable to verify duplicate-submission lock right now. Please try again.",
    };
  }

  const persistFn = deps?.persistFn ?? defaultPersistConsultation;

  try {
    const insertResult = await persistFn({
      email: payload.email,
      company: payload.company,
      role: payload.role,
      preferred_window: payload.preferredWindow,
      notes: payload.notes,
      baseline_monthly_cost: calculated.summary.currentMonthlyCost,
      optimized_monthly_cost: calculated.summary.optimizedMonthlyCost,
      estimated_monthly_savings: calculated.summary.monthlySavings,
      estimated_annual_savings: calculated.summary.annualSavings,
      workload_count: calculated.sanitizedWorkloads.length,
      workloads: calculated.sanitizedWorkloads,
    });

    if (insertResult.error || !insertResult.data) {
      await completeEmailDispatch({
        dedupKey,
        sent: false,
        shareId: "failed",
        nowMs: deps?.nowMs,
        statePath: deps?.guardStatePath,
      });
      console.error("[consultations] Supabase insert failed", {
        code: insertResult.error?.code ?? "UNKNOWN",
        message: insertResult.error?.message ?? "Insert failed",
      });
      return {
        ok: false,
        status: isMissingMigrationError(insertResult.error?.code) ? 503 : 502,
        error: isMissingMigrationError(insertResult.error?.code)
          ? "Consultation database table is not installed yet. Run the 20261218 SQL migration in Supabase."
          : "Unable to save your consultation request right now. Please try again.",
      };
    }

    await completeEmailDispatch({
      dedupKey,
      sent: true,
      shareId: insertResult.data.id,
      nowMs: deps?.nowMs,
      statePath: deps?.guardStatePath,
    });

    const emailSender = deps?.emailFn ?? sendOptionalConfirmationEmail;
    const emailDelivery = await emailSender({
      to: payload.email,
      subject: `TokenMeter consultation request received (${formatUsd(calculated.summary.monthlySavings)}/mo opportunity)`,
      html: `<p>Your TokenMeter consultation request with Meterline has been recorded for ${calculated.sanitizedWorkloads.length} workload(s) with ${escapeHtml(formatUsd(calculated.summary.monthlySavings))}/mo (${escapeHtml(formatUsd(calculated.summary.annualSavings))}/yr) estimated savings.</p>`,
      text: `Your TokenMeter consultation request with Meterline has been recorded (${formatUsd(calculated.summary.monthlySavings)}/mo estimated savings across ${calculated.sanitizedWorkloads.length} workload(s)).`,
      idempotencyKey: `tokenmeter-consult-${insertResult.data.id}`,
    });

    return {
      ok: true,
      data: {
        requestId: insertResult.data.id,
        createdAt: insertResult.data.created_at,
        baselineMonthlyCost: calculated.summary.currentMonthlyCost,
        optimizedMonthlyCost: calculated.summary.optimizedMonthlyCost,
        estimatedMonthlySavings: calculated.summary.monthlySavings,
        estimatedAnnualSavings: calculated.summary.annualSavings,
        calendarUrl: getSafeCalendarUrl(),
        emailDelivery,
      },
    };
  } catch (error) {
    await completeEmailDispatch({
      dedupKey,
      sent: false,
      shareId: "failed",
      nowMs: deps?.nowMs,
      statePath: deps?.guardStatePath,
    });
    console.error("[consultations] Exception saving consultation request", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      ok: false,
      status: 502,
      error: "Database connection error while saving your consultation request.",
    };
  }
}

/**
 * Validates, recalculates server-side baseline/savings, and persists a
 * price-drop alert subscription to Supabase.
 */
export async function createPriceDropAlert(
  payload: PriceAlertRequestPayload,
  deps?: {
    persistFn?: PersistPriceAlertFn;
    emailFn?: (
      p: Parameters<typeof sendOptionalConfirmationEmail>[0],
    ) => Promise<{ status: EmailDeliveryStatus; message: string }>;
    guardStatePath?: string;
    nowMs?: number;
  },
): Promise<ConversionServiceResult> {
  let calculated: ReturnType<typeof recalculateReportFromPayload>;
  try {
    calculated = recalculateReportFromPayload({
      lead: {
        email: payload.email,
        company: payload.company,
        role: null,
        monthlySpendBand: null,
      },
      workloads: payload.workloads,
      simpleRoutingPercentage: payload.simpleRoutingPercentage,
      committedCapacityEnabled: payload.committedCapacityEnabled,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message.startsWith("VALIDATION_FAILED:")
        ? error.message.replace("VALIDATION_FAILED:", "")
        : "Invalid workload configuration.";
    return { ok: false, status: 400, error: message };
  }

  const watchedMap = new Map<
    string,
    { provider: string; modelId: string; modelDisplayName: string }
  >();
  for (const w of payload.workloads) {
    const key = `${w.provider}:${w.model}`;
    if (!watchedMap.has(key)) {
      const pricing = findModelPricing(w.provider, w.model);
      watchedMap.set(key, {
        provider: w.provider,
        modelId: w.model,
        modelDisplayName: pricing?.displayName ?? w.model,
      });
    }
  }
  const watchedModels = Array.from(watchedMap.values());

  const dedupKey = `alert:${buildEmailDedupKey({
    email: payload.email,
    workloads: watchedModels,
    simpleRoutingPercentage: payload.simpleRoutingPercentage,
    committedCapacityEnabled: payload.committedCapacityEnabled,
  })}`;

  const reservation = await reserveEmailDispatch({
    dedupKey,
    shareId: "pending",
    nowMs: deps?.nowMs,
    statePath: deps?.guardStatePath,
  });

  if (!reservation.allowed) {
    if (reservation.reason === "duplicate_submission") {
      return {
        ok: false,
        status: 409,
        duplicateSuppressed: true,
        existingRequestId:
          reservation.existingShareId &&
          reservation.existingShareId !== "pending"
            ? reservation.existingShareId
            : undefined,
        error:
          "A price-drop alert for this email and model selection was already registered recently. Duplicate submission prevented.",
      };
    }

    return {
      ok: false,
      status: 503,
      error:
        "Unable to verify duplicate-submission lock right now. Please try again.",
    };
  }

  const persistFn = deps?.persistFn ?? defaultPersistPriceAlert;

  try {
    const insertResult = await persistFn({
      email: payload.email,
      company: payload.company,
      watched_models: watchedModels,
      baseline_monthly_cost: calculated.summary.currentMonthlyCost,
      optimized_monthly_cost: calculated.summary.optimizedMonthlyCost,
      estimated_monthly_savings: calculated.summary.monthlySavings,
    });

    if (insertResult.error || !insertResult.data) {
      await completeEmailDispatch({
        dedupKey,
        sent: false,
        shareId: "failed",
        nowMs: deps?.nowMs,
        statePath: deps?.guardStatePath,
      });
      console.error("[price-alerts] Supabase insert failed", {
        code: insertResult.error?.code ?? "UNKNOWN",
        message: insertResult.error?.message ?? "Insert failed",
      });
      return {
        ok: false,
        status: isMissingMigrationError(insertResult.error?.code) ? 503 : 502,
        error: isMissingMigrationError(insertResult.error?.code)
          ? "Price alert database table is not installed yet. Run the 20261218 SQL migration in Supabase."
          : "Unable to register your price-drop alert right now. Please try again.",
      };
    }

    await completeEmailDispatch({
      dedupKey,
      sent: true,
      shareId: insertResult.data.id,
      nowMs: deps?.nowMs,
      statePath: deps?.guardStatePath,
    });

    const watchedListText = watchedModels
      .map((m) => `${m.provider} ${m.modelDisplayName}`)
      .join(", ");
    const emailSender = deps?.emailFn ?? sendOptionalConfirmationEmail;
    const emailDelivery = await emailSender({
      to: payload.email,
      subject: "TokenMeter price-drop alert signup recorded",
      html: `<p>Your TokenMeter price-drop notification signup has been recorded for: ${escapeHtml(watchedListText)}.</p>`,
      text: `Your TokenMeter price-drop notification signup has been recorded for: ${watchedListText}.`,
      idempotencyKey: `tokenmeter-alert-${insertResult.data.id}`,
    });

    return {
      ok: true,
      data: {
        requestId: insertResult.data.id,
        createdAt: insertResult.data.created_at,
        baselineMonthlyCost: calculated.summary.currentMonthlyCost,
        optimizedMonthlyCost: calculated.summary.optimizedMonthlyCost,
        estimatedMonthlySavings: calculated.summary.monthlySavings,
        estimatedAnnualSavings: calculated.summary.annualSavings,
        emailDelivery,
      },
    };
  } catch (error) {
    await completeEmailDispatch({
      dedupKey,
      sent: false,
      shareId: "failed",
      nowMs: deps?.nowMs,
      statePath: deps?.guardStatePath,
    });
    console.error("[price-alerts] Exception saving price-drop alert", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      ok: false,
      status: 502,
      error: "Database connection error while saving your price-drop alert.",
    };
  }
}
