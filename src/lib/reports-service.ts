import { randomUUID } from "node:crypto";
import { computeCombinedBatchOptimization } from "@/lib/batch-processing";
import {
  EMPTY_ERRORS,
  combineWorkloadResults,
  validateAndCalculateWorkload,
  type WorkloadInput,
  type WorkloadResult,
} from "@/lib/calculator";
import { computeCombinedCommittedCapacity } from "@/lib/committed-capacity";
import { computeCombinedDynamicRouting } from "@/lib/dynamic-routing";
import { computeCombinedOptimization } from "@/lib/prompt-caching";
import { computeCombinedRecommendations } from "@/lib/recommendations";
import type { SaveReportRequestPayload } from "@/lib/reports-schema";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export interface SavedReportSummary {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
}

export interface PersistedSavingsReport {
  leadId: string;
  reportId: string;
  shareId: string;
  createdAt: string;
  summary: SavedReportSummary;
}

export type CreateReportResult =
  | { ok: true; data: PersistedSavingsReport }
  | { ok: false; status: number; error: string };

export interface AtomicReportRpcParams {
  p_email: string;
  p_company: string | null;
  p_role: string | null;
  p_monthly_spend_band: string | null;
  p_share_id: string;
  p_workloads: unknown;
  p_optimization_results: unknown;
  p_current_monthly_cost: number;
  p_optimized_monthly_cost: number;
  p_monthly_savings: number;
  p_annual_savings: number;
  p_savings_percentage: number;
}

export interface AtomicReportRpcRow {
  lead_id: string;
  report_id: string;
  share_id: string;
  created_at: string;
}

export interface AtomicReportRpcError {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

export type PersistLeadAndReportFn = (
  params: AtomicReportRpcParams,
) => Promise<{
  data: AtomicReportRpcRow | AtomicReportRpcRow[] | null;
  error: AtomicReportRpcError | null;
}>;

function logSanitizedPersistenceError(
  stage: string,
  error: AtomicReportRpcError | Error | unknown,
): void {
  if (error && typeof error === "object" && !(error instanceof Error)) {
    const rpcErr = error as AtomicReportRpcError;
    console.error("[reports] Supabase persistence failure", {
      stage,
      code: rpcErr.code ?? "UNKNOWN",
      message: rpcErr.message ?? "Unknown Supabase error",
      details: rpcErr.details ?? null,
      hint: rpcErr.hint ?? null,
    });
    return;
  }

  console.error("[reports] Supabase persistence exception", {
    stage,
    name: error instanceof Error ? error.name : "UnknownError",
    message: error instanceof Error ? error.message : String(error),
  });
}

function roundMetric(value: number): number {
  if (!Number.isFinite(value) || Math.abs(value) < 1e-9) {
    return 0;
  }
  return Number(value.toFixed(6));
}

export function generateShareId(): string {
  return randomUUID();
}

/**
 * Deterministically recalculates all workloads and five-strategy optimization
 * savings strictly on the server, ignoring any client-computed cost totals.
 */
export function recalculateReportFromPayload(payload: SaveReportRequestPayload) {
  const workloadInputs: WorkloadInput[] = payload.workloads.map((item, idx) => ({
    id: item.id ?? String(idx + 1),
    ...(item.name && item.name.trim() !== ""
      ? { name: item.name.trim().slice(0, 80) }
      : {}),
    provider: item.provider,
    model: item.model,
    monthlyRequests: item.monthlyRequests,
    inputTokens: item.inputTokens,
    outputTokens: item.outputTokens,
    taskType: item.taskType,
    qualityRequirement: item.qualityRequirement,
    repeatedPrefixPercentage: item.repeatedPrefixPercentage,
    batchEligiblePercentage: item.batchEligiblePercentage,
    errors: { ...EMPTY_ERRORS },
  }));

  const evaluated = workloadInputs.map((w, idx) =>
    validateAndCalculateWorkload(w, idx),
  );

  const validResults = evaluated
    .map((entry) => entry.result)
    .filter((entry): entry is WorkloadResult => entry !== null);

  if (validResults.length !== workloadInputs.length) {
    const firstError =
      evaluated
        .map((e) => Object.values(e.errors).find(Boolean))
        .find(Boolean) ?? "One or more workloads failed validation.";
    throw new Error(`VALIDATION_FAILED:${firstError}`);
  }

  const combined = combineWorkloadResults(validResults);
  if (combined.pricedCount === 0) {
    throw new Error(
      "VALIDATION_FAILED:At least one workload must use verified active pricing.",
    );
  }

  const recommendations = computeCombinedRecommendations(combined);
  const caching = computeCombinedOptimization(combined, recommendations);
  const batch = computeCombinedBatchOptimization(combined, caching);
  const routing = computeCombinedDynamicRouting(
    combined,
    payload.simpleRoutingPercentage,
    batch,
  );
  const committed = computeCombinedCommittedCapacity(
    combined,
    payload.committedCapacityEnabled,
    routing,
  );

  const sanitizedWorkloads = payload.workloads.map((w, idx) => ({
    index: idx,
    ...(w.name && w.name.trim() !== ""
      ? { name: w.name.trim().slice(0, 80) }
      : {}),
    provider: w.provider,
    model: w.model,
    monthlyRequests: Number(w.monthlyRequests),
    inputTokens: Number(w.inputTokens),
    outputTokens: Number(w.outputTokens),
    taskType: w.taskType,
    qualityRequirement: w.qualityRequirement,
    repeatedPrefixPercentage: Number(w.repeatedPrefixPercentage),
    batchEligiblePercentage: Number(w.batchEligiblePercentage),
  }));

  const optimizationResults = {
    settings: {
      simpleRoutingPercentage: routing.simplePercentage,
      complexRoutingPercentage: routing.complexPercentage,
      committedCapacityEnabled: committed.enabled,
    },
    baselineMonthlyCost: roundMetric(committed.baselineMonthlyCost),
    baselineYearlyCost: roundMetric(committed.baselineYearlyCost),
    optimizedMonthlyCost: roundMetric(committed.finalOptimizedMonthlyCost),
    optimizedYearlyCost: roundMetric(committed.finalOptimizedYearlyCost),
    monthlySavings: roundMetric(committed.totalMonthlySavings),
    annualSavings: roundMetric(committed.totalAnnualSavings),
    savingsPercentage: Number(committed.totalSavingsPercentage.toFixed(2)),
    strategyContributions: {
      modelSwitchingMonthly: roundMetric(committed.modelSwitchingMonthlySavings),
      dynamicRoutingMonthly: roundMetric(committed.dynamicRoutingMonthlySavings),
      promptCachingMonthly: roundMetric(committed.promptCachingMonthlySavings),
      batchProcessingMonthly: roundMetric(committed.batchMonthlySavings),
      committedCapacityMonthly: roundMetric(
        committed.committedCapacityMonthlySavings,
      ),
    },
    workloads: committed.workloads.map((wc, idx) => ({
      workloadIndex: idx,
      baseSelectedStrategy: wc.baseSelectedStrategy,
      commitmentDecision: wc.decisionStatus,
      costBeforeCommitment:
        wc.costBeforeCommitment !== null
          ? roundMetric(wc.costBeforeCommitment)
          : null,
      finalOptimizedMonthlyCost:
        wc.estimatedCostAfterCommitment !== null
          ? roundMetric(wc.estimatedCostAfterCommitment)
          : null,
      recommendedModelId:
        recommendations.workloads[idx]?.recommendedAlternative?.modelId ?? null,
    })),
  };

  return {
    sanitizedWorkloads,
    optimizationResults,
    summary: {
      currentMonthlyCost: optimizationResults.baselineMonthlyCost,
      optimizedMonthlyCost: optimizationResults.optimizedMonthlyCost,
      monthlySavings: optimizationResults.monthlySavings,
      annualSavings: optimizationResults.annualSavings,
      savingsPercentage: optimizationResults.savingsPercentage,
    },
  };
}

async function defaultPersistLeadAndReport(
  params: AtomicReportRpcParams,
): ReturnType<PersistLeadAndReportFn> {
  const supabase = createSupabaseServerClient();
  const response = await supabase.rpc("create_lead_and_report", params);
  return {
    data: response.data as AtomicReportRpcRow | AtomicReportRpcRow[] | null,
    error: response.error
      ? {
          code: response.error.code,
          message: response.error.message,
          details: response.error.details,
          hint: response.error.hint,
        }
      : null,
  };
}

/**
 * Validates, recalculates server-side savings, and persists lead + report
 * atomically via Supabase RPC.
 */
export async function createAndPersistSavingsReport(
  payload: SaveReportRequestPayload,
  deps?: {
    persistFn?: PersistLeadAndReportFn;
    shareIdGenerator?: () => string;
  },
): Promise<CreateReportResult> {
  let calculated: ReturnType<typeof recalculateReportFromPayload>;
  try {
    calculated = recalculateReportFromPayload(payload);
  } catch (error) {
    const message =
      error instanceof Error && error.message.startsWith("VALIDATION_FAILED:")
        ? error.message.replace("VALIDATION_FAILED:", "")
        : "Invalid workload configuration.";
    return { ok: false, status: 400, error: message };
  }

  const shareId = (deps?.shareIdGenerator ?? generateShareId)();
  const persistFn = deps?.persistFn ?? defaultPersistLeadAndReport;

  try {
    const rpcResult = await persistFn({
      p_email: payload.lead.email,
      p_company: payload.lead.company,
      p_role: payload.lead.role,
      p_monthly_spend_band: payload.lead.monthlySpendBand,
      p_share_id: shareId,
      p_workloads: calculated.sanitizedWorkloads,
      p_optimization_results: calculated.optimizationResults,
      p_current_monthly_cost: calculated.summary.currentMonthlyCost,
      p_optimized_monthly_cost: calculated.summary.optimizedMonthlyCost,
      p_monthly_savings: calculated.summary.monthlySavings,
      p_annual_savings: calculated.summary.annualSavings,
      p_savings_percentage: calculated.summary.savingsPercentage,
    });

    if (rpcResult.error) {
      logSanitizedPersistenceError("rpc_create_lead_and_report", rpcResult.error);
      const isMissingRpc = rpcResult.error.code === "PGRST202";
      return {
        ok: false,
        status: 502,
        error: isMissingRpc
          ? "Database migration is pending: report saving function is not installed yet."
          : "Unable to save your report to the database right now. Please try again shortly.",
      };
    }

    const row = Array.isArray(rpcResult.data)
      ? rpcResult.data[0]
      : rpcResult.data;

    if (!row || typeof row.share_id !== "string" || !row.share_id.trim()) {
      logSanitizedPersistenceError("rpc_missing_share_id", {
        code: "INVALID_RPC_RESULT",
        message: "RPC succeeded without returning a valid share_id",
      });
      return {
        ok: false,
        status: 502,
        error:
          "Report persistence did not return a valid share ID. Please try again.",
      };
    }

    return {
      ok: true,
      data: {
        leadId: row.lead_id,
        reportId: row.report_id,
        shareId: row.share_id,
        createdAt: row.created_at,
        summary: calculated.summary,
      },
    };
  } catch (error) {
    logSanitizedPersistenceError("rpc_exception", error);
    return {
      ok: false,
      status: 502,
      error:
        "A database connection error occurred while saving your report. Please try again shortly.",
    };
  }
}
