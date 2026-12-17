import { z } from "zod";
import { findModelPricing } from "@/data/pricing";
import {
  EMPTY_ERRORS,
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  combineWorkloadResults,
  validateAndCalculateWorkload,
  type QualityRequirement,
  type TaskType,
  type WorkloadInput,
  type WorkloadResult,
} from "@/lib/calculator";
import { computeCombinedBatchOptimization } from "@/lib/batch-processing";
import { computeCombinedCommittedCapacity } from "@/lib/committed-capacity";
import { computeCombinedDynamicRouting } from "@/lib/dynamic-routing";
import { computeCombinedOptimization } from "@/lib/prompt-caching";
import { computeCombinedRecommendations } from "@/lib/recommendations";
import {
  createSupabaseServerClient,
  getSupabaseServerConfig,
} from "@/lib/supabase-server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Explicit SQL projection containing ONLY non-personal report fields.
 * Never select lead_id, reports.id, or any column from public.leads.
 */
export const PUBLIC_REPORT_SELECT_COLUMNS =
  "share_id, workloads, optimization_results, current_monthly_cost, optimized_monthly_cost, monthly_savings, annual_savings, savings_percentage, created_at";

const StoredWorkloadSchema = z.object({
  index: z.number().int().min(0).optional(),
  name: z.string().trim().max(80).optional(),
  provider: z.string(),
  model: z.string(),
  monthlyRequests: z.union([z.number(), z.string()]).transform(Number),
  inputTokens: z.union([z.number(), z.string()]).transform(Number),
  outputTokens: z.union([z.number(), z.string()]).transform(Number),
  taskType: z.string(),
  qualityRequirement: z.string(),
  repeatedPrefixPercentage: z.union([z.number(), z.string()]).transform(Number),
  batchEligiblePercentage: z.union([z.number(), z.string()]).transform(Number),
});

const StoredOptimizationResultsSchema = z
  .object({
    settings: z
      .object({
        simpleRoutingPercentage: z.number().optional(),
        complexRoutingPercentage: z.number().optional(),
        committedCapacityEnabled: z.boolean().optional(),
      })
      .optional(),
    strategyContributions: z
      .object({
        modelSwitchingMonthly: z.number().optional(),
        dynamicRoutingMonthly: z.number().optional(),
        promptCachingMonthly: z.number().optional(),
        batchProcessingMonthly: z.number().optional(),
        committedCapacityMonthly: z.number().optional(),
      })
      .optional(),
    workloads: z
      .array(
        z.object({
          workloadIndex: z.number().int().min(0).optional(),
          baseSelectedStrategy: z.string().optional(),
          commitmentDecision: z.string().optional(),
          costBeforeCommitment: z.number().nullable().optional(),
          finalOptimizedMonthlyCost: z.number().nullable().optional(),
          recommendedModelId: z.string().nullable().optional(),
        }),
      )
      .optional(),
  })
  .optional();

export interface PublicReportWorkloadDetail {
  index: number;
  name?: string;
  provider: string;
  modelId: string;
  modelDisplayName: string;
  monthlyRequests: number;
  inputTokens: number;
  outputTokens: number;
  taskType: string;
  qualityRequirement: string;
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
  baselineMonthlyCost: number | null;
  finalOptimizedMonthlyCost: number | null;
  selectedStrategy: string;
  recommendedModelDisplayName: string | null;
  recommendedProvider: string | null;
  recommendedQualityTier: string | null;
  recommendationExplanation: string | null;
  commitmentDecision: string;
}

export interface PublicSavingsReport {
  shareId: string;
  createdAt: string;
  summary: {
    currentMonthlyCost: number;
    optimizedMonthlyCost: number;
    monthlySavings: number;
    annualSavings: number;
    savingsPercentage: number;
  };
  settings: {
    simpleRoutingPercentage: number;
    complexRoutingPercentage: number;
    committedCapacityEnabled: boolean;
  };
  strategyContributions: {
    modelSwitchingMonthly: number;
    dynamicRoutingMonthly: number;
    promptCachingMonthly: number;
    batchProcessingMonthly: number;
    committedCapacityMonthly: number;
  };
  workloads: PublicReportWorkloadDetail[];
}

export interface RawPublicReportRow {
  share_id: string;
  workloads: unknown;
  optimization_results: unknown;
  current_monthly_cost: number | string;
  optimized_monthly_cost: number | string;
  monthly_savings: number | string;
  annual_savings: number | string;
  savings_percentage: number | string;
  created_at: string;
  [extraUnsafeField: string]: unknown;
}

export function isValidShareId(shareId: string): boolean {
  return UUID_REGEX.test(shareId.trim());
}

function toSafeNumber(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) < 1e-9) {
    return 0;
  }
  return parsed;
}

function hydrateWorkloads(
  parsedWorkloads: Array<z.infer<typeof StoredWorkloadSchema>>,
  parsedOpt: z.infer<typeof StoredOptimizationResultsSchema>,
  simpleRoutingPercentage: number,
  committedCapacityEnabled: boolean,
): PublicReportWorkloadDetail[] {
  const inputs: WorkloadInput[] = [];
  let canRecalculateAll = parsedWorkloads.length > 0;

  for (let idx = 0; idx < parsedWorkloads.length; idx++) {
    const item = parsedWorkloads[idx];
    const providerValid = (PROVIDERS as readonly string[]).includes(
      item.provider,
    );
    const taskValid = (TASK_TYPES as readonly string[]).includes(item.taskType);
    const qualityValid = (QUALITY_REQUIREMENTS as readonly string[]).includes(
      item.qualityRequirement,
    );
    const pricing = providerValid
      ? findModelPricing(
          item.provider as (typeof PROVIDERS)[number],
          item.model,
        )
      : undefined;

    if (
      !providerValid ||
      !taskValid ||
      !qualityValid ||
      !pricing ||
      !Number.isFinite(item.monthlyRequests) ||
      !Number.isFinite(item.inputTokens) ||
      !Number.isFinite(item.outputTokens) ||
      !Number.isFinite(item.repeatedPrefixPercentage) ||
      !Number.isFinite(item.batchEligiblePercentage)
    ) {
      canRecalculateAll = false;
      break;
    }

    inputs.push({
      id: String(idx + 1),
      ...(item.name && item.name.trim() !== "" ? { name: item.name.trim() } : {}),
      provider: item.provider as (typeof PROVIDERS)[number],
      model: item.model,
      monthlyRequests: String(item.monthlyRequests),
      inputTokens: String(item.inputTokens),
      outputTokens: String(item.outputTokens),
      taskType: item.taskType as TaskType,
      qualityRequirement: item.qualityRequirement as QualityRequirement,
      repeatedPrefixPercentage: String(item.repeatedPrefixPercentage),
      batchEligiblePercentage: String(item.batchEligiblePercentage),
      errors: { ...EMPTY_ERRORS },
    });
  }

  if (canRecalculateAll) {
    const evaluated = inputs
      .map((w, idx) => validateAndCalculateWorkload(w, idx).result)
      .filter((r): r is WorkloadResult => r !== null);

    if (evaluated.length === inputs.length) {
      const combined = combineWorkloadResults(evaluated);
      const recommendations = computeCombinedRecommendations(combined);
      const caching = computeCombinedOptimization(combined, recommendations);
      const batch = computeCombinedBatchOptimization(combined, caching);
      const routing = computeCombinedDynamicRouting(
        combined,
        simpleRoutingPercentage,
        batch,
      );
      const committed = computeCombinedCommittedCapacity(
        combined,
        committedCapacityEnabled,
        routing,
      );

      return evaluated.map((w, idx) => {
        const rec = recommendations.workloads[idx];
        const r = routing.workloads[idx];
        const c = committed.workloads[idx];
        return {
          index: idx,
          ...(w.name ? { name: w.name } : {}),
          provider: w.provider,
          modelId: w.modelId,
          modelDisplayName: w.modelDisplayName,
          monthlyRequests: w.monthlyRequests,
          inputTokens: w.inputTokens,
          outputTokens: w.outputTokens,
          taskType: w.taskType,
          qualityRequirement: w.qualityRequirement,
          repeatedPrefixPercentage: w.repeatedPrefixPercentage,
          batchEligiblePercentage: w.batchEligiblePercentage,
          baselineMonthlyCost: w.costs?.monthlyCost ?? null,
          finalOptimizedMonthlyCost: c.estimatedCostAfterCommitment,
          selectedStrategy: r.selectedStrategy,
          recommendedModelDisplayName:
            rec.recommendedAlternative?.modelDisplayName ?? null,
          recommendedProvider: rec.recommendedAlternative?.provider ?? null,
          recommendedQualityTier:
            rec.recommendedAlternative?.taskQualityTier ??
            rec.currentTaskQualityTier ??
            null,
          recommendationExplanation:
            r.selectedStrategy === "dynamic-routing"
              ? r.selectionReason
              : rec.recommendedAlternative?.reason ??
                rec.noAlternativeReason ??
                null,
          commitmentDecision: c.decisionStatus,
        };
      });
    }
  }

  return parsedWorkloads.map((item, idx) => {
    const storedSummary = parsedOpt?.workloads?.[idx];
    const providerValid = (PROVIDERS as readonly string[]).includes(
      item.provider,
    );
    const pricing = providerValid
      ? findModelPricing(
          item.provider as (typeof PROVIDERS)[number],
          item.model,
        )
      : undefined;

    return {
      index: idx,
      ...(item.name && item.name.trim() !== "" ? { name: item.name.trim() } : {}),
      provider: item.provider,
      modelId: item.model,
      modelDisplayName: pricing?.displayName ?? item.model,
      monthlyRequests: Number.isFinite(item.monthlyRequests)
        ? item.monthlyRequests
        : 0,
      inputTokens: Number.isFinite(item.inputTokens) ? item.inputTokens : 0,
      outputTokens: Number.isFinite(item.outputTokens) ? item.outputTokens : 0,
      taskType: item.taskType,
      qualityRequirement: item.qualityRequirement,
      repeatedPrefixPercentage: Number.isFinite(item.repeatedPrefixPercentage)
        ? item.repeatedPrefixPercentage
        : 0,
      batchEligiblePercentage: Number.isFinite(item.batchEligiblePercentage)
        ? item.batchEligiblePercentage
        : 0,
      baselineMonthlyCost: null,
      finalOptimizedMonthlyCost:
        storedSummary?.finalOptimizedMonthlyCost ?? null,
      selectedStrategy: storedSummary?.baseSelectedStrategy ?? "retain-current",
      recommendedModelDisplayName: storedSummary?.recommendedModelId ?? null,
      recommendedProvider: null,
      recommendedQualityTier: null,
      recommendationExplanation: null,
      commitmentDecision: storedSummary?.commitmentDecision ?? "disabled",
    };
  });
}

/**
 * Strips all private/lead fields and validates row contents into an
 * explicitly allowlisted public report object safe to render publicly.
 */
export function sanitizePublicReportRow(
  raw: RawPublicReportRow,
): PublicSavingsReport | null {
  if (!raw || typeof raw.share_id !== "string" || !isValidShareId(raw.share_id)) {
    return null;
  }

  const workloadsParsed = z.array(StoredWorkloadSchema).safeParse(raw.workloads);
  const parsedWorkloads = workloadsParsed.success ? workloadsParsed.data : [];

  const optParsed = StoredOptimizationResultsSchema.safeParse(
    raw.optimization_results,
  );
  const parsedOpt = optParsed.success ? optParsed.data : undefined;

  const simpleRoutingPercentage = toSafeNumber(
    parsedOpt?.settings?.simpleRoutingPercentage ?? 70,
  );
  const complexRoutingPercentage = Math.max(
    0,
    100 - simpleRoutingPercentage,
  );
  const committedCapacityEnabled = Boolean(
    parsedOpt?.settings?.committedCapacityEnabled,
  );

  const strategyContributions = {
    modelSwitchingMonthly: toSafeNumber(
      parsedOpt?.strategyContributions?.modelSwitchingMonthly,
    ),
    dynamicRoutingMonthly: toSafeNumber(
      parsedOpt?.strategyContributions?.dynamicRoutingMonthly,
    ),
    promptCachingMonthly: toSafeNumber(
      parsedOpt?.strategyContributions?.promptCachingMonthly,
    ),
    batchProcessingMonthly: toSafeNumber(
      parsedOpt?.strategyContributions?.batchProcessingMonthly,
    ),
    committedCapacityMonthly: toSafeNumber(
      parsedOpt?.strategyContributions?.committedCapacityMonthly,
    ),
  };

  return {
    shareId: raw.share_id,
    createdAt:
      typeof raw.created_at === "string" && raw.created_at.trim()
        ? raw.created_at
        : new Date().toISOString(),
    summary: {
      currentMonthlyCost: toSafeNumber(raw.current_monthly_cost),
      optimizedMonthlyCost: toSafeNumber(raw.optimized_monthly_cost),
      monthlySavings: toSafeNumber(raw.monthly_savings),
      annualSavings: toSafeNumber(raw.annual_savings),
      savingsPercentage: toSafeNumber(raw.savings_percentage),
    },
    settings: {
      simpleRoutingPercentage,
      complexRoutingPercentage,
      committedCapacityEnabled,
    },
    strategyContributions,
    workloads: hydrateWorkloads(
      parsedWorkloads,
      parsedOpt,
      simpleRoutingPercentage,
      committedCapacityEnabled,
    ),
  };
}

export type FetchPublicReportFn = (
  shareId: string,
) => Promise<{ data: RawPublicReportRow | null; error: { code?: string; message?: string } | null }>;

async function defaultFetchPublicReport(
  shareId: string,
): ReturnType<FetchPublicReportFn> {
  if (!getSupabaseServerConfig()) {
    return {
      data: null,
      error: { code: "CONFIG_MISSING", message: "Supabase not configured" },
    };
  }

  const supabase = createSupabaseServerClient();
  const response = await supabase
    .from("reports")
    .select(PUBLIC_REPORT_SELECT_COLUMNS)
    .eq("share_id", shareId)
    .maybeSingle();

  return {
    data: response.data as RawPublicReportRow | null,
    error: response.error
      ? { code: response.error.code, message: response.error.message }
      : null,
  };
}

/**
 * Fetches and sanitizes a public shareable report on the server.
 * Returns null for invalid UUIDs, nonexistent records, or errors.
 */
export async function getPublicReportByShareId(
  shareId: string,
  fetchFn: FetchPublicReportFn = defaultFetchPublicReport,
): Promise<PublicSavingsReport | null> {
  const normalized = shareId.trim();
  if (!isValidShareId(normalized)) {
    return null;
  }

  try {
    const result = await fetchFn(normalized);
    if (result.error) {
      console.error("[public-reports] Failed to load report", {
        code: result.error.code ?? "UNKNOWN",
        message: result.error.message ?? "Unknown error",
      });
      return null;
    }

    if (!result.data) {
      return null;
    }

    return sanitizePublicReportRow(result.data);
  } catch (error) {
    console.error("[public-reports] Exception loading report", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return null;
  }
}
