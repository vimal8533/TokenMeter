import {
  findModelPricing,
  type ModelCategory,
  type ModelPricingEntry,
  type Provider,
} from "@/data/pricing";
import {
  formatUsd,
  type CombinedResults,
  type QualityRequirement,
  type TaskType,
  type WorkloadResult,
} from "@/lib/calculator";
import {
  computeCombinedBatchOptimization,
  optimizeWorkloadBatchProcessing,
  type CombinedBatchOptimizationSummary,
  type WorkloadBatchOptimization,
} from "@/lib/batch-processing";
import {
  QUALITY_TIER_RANK,
  findEligibleAlternativeModels,
  getMinimumTierForRequirement,
  getModelQualityProfile,
  getModelTaskTier,
  type EligibleModelCandidate,
  type ModelQualityTier,
} from "@/lib/model-tiers";
import {
  optimizeWorkloadPromptCaching,
  type WorkloadCachingOptimization,
} from "@/lib/prompt-caching";
import { DEFAULT_SIMPLE_ROUTING_PERCENTAGE } from "@/lib/constants";
import type { WorkloadRecommendation } from "@/lib/recommendations";

export { DEFAULT_SIMPLE_ROUTING_PERCENTAGE };
const COST_EPSILON = 1e-9;

export type SelectedOptimizationStrategy =
  | "full-model-switching"
  | "dynamic-routing"
  | "retain-current";

export interface RoutedPortionEstimate {
  role: "simple" | "complex";
  percentage: number;
  requestCount: number;
  provider: Provider;
  modelId: string;
  modelDisplayName: string;
  category: ModelCategory;
  taskQualityTier: ModelQualityTier | null;
  standardInputCost: number;
  standardOutputCost: number;
  standardTotalCost: number;
  cachingSavings: number;
  batchSavings: number;
  finalOptimizedCost: number;
}

export interface WorkloadDynamicRouting {
  workloadId: string;
  workloadIndex: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  minimumRequiredTier: ModelQualityTier;
  totalMonthlyRequests: number;
  simplePercentage: number;
  complexPercentage: number;
  simpleRequestCount: number;
  complexRequestCount: number;
  hasSuitableCheaperModel: boolean;
  simpleModel: {
    provider: Provider;
    modelId: string;
    modelDisplayName: string;
    category: ModelCategory;
    taskQualityTier: ModelQualityTier;
  } | null;
  complexModel: {
    provider: Provider;
    modelId: string;
    modelDisplayName: string;
    category: ModelCategory;
    taskQualityTier: ModelQualityTier | null;
  };
  simplePortion: RoutedPortionEstimate | null;
  complexPortion: RoutedPortionEstimate | null;
  baselineStandardCost: number | null;
  totalRoutingStandardCost: number | null;
  totalRoutingCachingSavings: number;
  totalRoutingBatchSavings: number;
  totalRoutingFinalCost: number | null;
  routingMonthlySavingsVsBaseline: number;
  routingAnnualSavingsVsBaseline: number;
  fullSwitchFinalCost: number | null;
  fullSwitchMonthlySavingsVsBaseline: number;
  selectedStrategy: SelectedOptimizationStrategy;
  isRoutingSelected: boolean;
  incrementalRoutingSavings: number;
  modelSwitchingContribution: number;
  dynamicRoutingContribution: number;
  promptCachingContribution: number;
  batchProcessingContribution: number;
  finalOptimizedMonthlyCost: number | null;
  finalOptimizedYearlyCost: number | null;
  selectionReason: string;
  qualityTradeOffs: string;
  unavailableRoutingReason?: string;
}

export interface CombinedDynamicRoutingSummary {
  batchSummary: CombinedBatchOptimizationSummary;
  simplePercentage: number;
  complexPercentage: number;
  workloads: WorkloadDynamicRouting[];
  baselineMonthlyCost: number;
  baselineYearlyCost: number;
  finalOptimizedMonthlyCost: number;
  finalOptimizedYearlyCost: number;
  modelSwitchingMonthlySavings: number;
  modelSwitchingAnnualSavings: number;
  dynamicRoutingMonthlySavings: number;
  dynamicRoutingAnnualSavings: number;
  promptCachingMonthlySavings: number;
  promptCachingAnnualSavings: number;
  batchMonthlySavings: number;
  batchAnnualSavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPercentage: number;
  totalMonthlyRequests: number;
  totalSimpleRequests: number;
  totalComplexRequests: number;
  totalEstimatedRoutingCost: number;
  totalRoutingMonthlySavingsVsBaseline: number;
  totalRoutingAnnualSavingsVsBaseline: number;
  selectedRoutingCount: number;
  selectedSwitchingCount: number;
  retainedCount: number;
  pricedCount: number;
  unavailableCount: number;
}

export function normalizeRoutingPercentage(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_SIMPLE_ROUTING_PERCENTAGE;
  }
  return Math.min(100, Math.max(0, value));
}

function selectCheaperModelForSimpleTraffic(
  workload: WorkloadResult,
): EligibleModelCandidate | null {
  if (!workload.costs) {
    return null;
  }

  const currentMonthlyCost = workload.costs.monthlyCost;
  const eligible = findEligibleAlternativeModels({
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    excludeModelId: workload.modelId,
    minRequiredContextTokens: workload.inputTokens + workload.outputTokens,
  });

  const cheaper = eligible
    .map((candidate) => {
      const inputCost =
        (workload.totalInputTokens / 1_000_000) *
        (candidate.pricing.inputPerMillion ?? 0);
      const outputCost =
        (workload.totalOutputTokens / 1_000_000) *
        (candidate.pricing.outputPerMillion ?? 0);
      return {
        candidate,
        standardCost: inputCost + outputCost,
      };
    })
    .filter((entry) => currentMonthlyCost - entry.standardCost > COST_EPSILON)
    .sort((a, b) => {
      // Prefer small-tier models when standard monthly costs tie, then lowest cost
      if (Math.abs(a.standardCost - b.standardCost) > COST_EPSILON) {
        return a.standardCost - b.standardCost;
      }
      const aIsSmall = a.candidate.pricing.category === "small" ? 0 : 1;
      const bIsSmall = b.candidate.pricing.category === "small" ? 0 : 1;
      if (aIsSmall !== bIsSmall) {
        return aIsSmall - bIsSmall;
      }
      const tierDiff =
        QUALITY_TIER_RANK[b.candidate.taskQualityTier] -
        QUALITY_TIER_RANK[a.candidate.taskQualityTier];
      if (tierDiff !== 0) {
        return tierDiff;
      }
      return a.candidate.pricing.modelId.localeCompare(
        b.candidate.pricing.modelId,
      );
    });

  return cheaper[0]?.candidate ?? null;
}

function evaluateTrafficPortion(
  workload: WorkloadResult,
  portionRole: "simple" | "complex",
  portionPercentage: number,
  pricing: ModelPricingEntry,
  taskQualityTier: ModelQualityTier | null,
): RoutedPortionEstimate {
  const share = portionPercentage / 100;
  const requestCount = workload.monthlyRequests * share;
  const portionInputTokens = workload.totalInputTokens * share;
  const portionOutputTokens = workload.totalOutputTokens * share;
  const inRate = pricing.inputPerMillion ?? 0;
  const outRate = pricing.outputPerMillion ?? 0;
  const standardInputCost = (portionInputTokens / 1_000_000) * inRate;
  const standardOutputCost = (portionOutputTokens / 1_000_000) * outRate;
  const standardTotalCost = standardInputCost + standardOutputCost;

  const portionWorkload: WorkloadResult = {
    ...workload,
    provider: pricing.provider,
    modelId: pricing.modelId,
    modelDisplayName: pricing.displayName,
    category: pricing.category,
    inputRatePerMillion: inRate,
    outputRatePerMillion: outRate,
    cachedInputRatePerMillion: pricing.cachedInputPerMillion,
    batchInputRatePerMillion: pricing.batchInputPerMillion,
    batchOutputRatePerMillion: pricing.batchOutputPerMillion,
    conditionalPricingNote: pricing.conditionalPricingNote,
    monthlyRequests: requestCount,
    totalInputTokens: portionInputTokens,
    totalOutputTokens: portionOutputTokens,
    costs: {
      inputCost: standardInputCost,
      outputCost: standardOutputCost,
      monthlyCost: standardTotalCost,
      yearlyCost: standardTotalCost * 12,
    },
  };

  const selfRecommendation: WorkloadRecommendation = {
    workloadId: workload.id,
    workloadIndex: workload.index,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    minimumRequiredTier: getMinimumTierForRequirement(
      workload.qualityRequirement,
    ),
    currentProvider: pricing.provider,
    currentModelId: pricing.modelId,
    currentModelDisplayName: pricing.displayName,
    currentTaskQualityTier: taskQualityTier,
    currentMonthlyCost: standardTotalCost,
    currentYearlyCost: standardTotalCost * 12,
    optimizedMonthlyCost: standardTotalCost,
    optimizedYearlyCost: standardTotalCost * 12,
    monthlySavings: 0,
    annualSavings: 0,
    savingsPercentage: 0,
    hasCheaperAlternative: false,
    recommendedAlternative: null,
    alternatives: [],
  };

  const cachingResult: WorkloadCachingOptimization =
    optimizeWorkloadPromptCaching(portionWorkload, selfRecommendation);
  const batchResult: WorkloadBatchOptimization =
    optimizeWorkloadBatchProcessing(portionWorkload, cachingResult);

  return {
    role: portionRole,
    percentage: portionPercentage,
    requestCount,
    provider: pricing.provider,
    modelId: pricing.modelId,
    modelDisplayName: pricing.displayName,
    category: pricing.category,
    taskQualityTier,
    standardInputCost,
    standardOutputCost,
    standardTotalCost,
    cachingSavings: cachingResult.monthlyCachingSavings,
    batchSavings: batchResult.monthlyBatchSavings,
    finalOptimizedCost: batchResult.costAfterBatch ?? standardTotalCost,
  };
}

function buildQualityTradeOffs(
  workload: WorkloadResult,
  simpleCandidate: EligibleModelCandidate | null,
  complexModelTier: ModelQualityTier | null,
  simplePercentage: number,
  complexPercentage: number,
): string {
  if (!simpleCandidate) {
    return (
      `No cheaper verified model meets the "${getMinimumTierForRequirement(workload.qualityRequirement)}" ` +
      `tier and capability constraints for ${workload.taskType}; complex fallback stays on ${workload.modelDisplayName}.`
    );
  }

  const notes: string[] = [];
  notes.push(
    `Assumes a configurable ${simplePercentage}% simple / ${complexPercentage}% complex split rather than measured customer traffic telemetry.`,
  );

  if (complexModelTier) {
    const complexRank = QUALITY_TIER_RANK[complexModelTier];
    const simpleRank = QUALITY_TIER_RANK[simpleCandidate.taskQualityTier];
    if (simpleRank < complexRank) {
      notes.push(
        `Simple portion shifts from ${complexModelTier} (${workload.modelDisplayName}) to ${simpleCandidate.taskQualityTier} (${simpleCandidate.pricing.displayName}) while remaining compliant with "${workload.qualityRequirement}".`,
      );
    } else {
      notes.push(
        `Both routed tiers meet "${workload.qualityRequirement}" (${simpleCandidate.taskQualityTier} for simple requests, ${complexModelTier} for complex requests).`,
      );
    }
  }

  const complexProfile = getModelQualityProfile(workload.modelId);
  if (
    complexProfile &&
    simpleCandidate.profile.capabilities.contextWindowTokens <
      complexProfile.capabilities.contextWindowTokens
  ) {
    notes.push(
      `Routed simple model has a smaller context limit (${Math.round(simpleCandidate.profile.capabilities.contextWindowTokens / 1000)}K tokens).`,
    );
  }

  if (simpleCandidate.pricing.conditionalPricingNote) {
    notes.push(simpleCandidate.pricing.conditionalPricingNote);
  }

  return notes.join(" ");
}

/**
 * Deterministically evaluates dynamic routing for one workload and selects
 * the strictly cheaper strategy between dynamic routing and full model switching
 * without double-counting caching or batch savings.
 */
export function evaluateWorkloadDynamicRouting(
  workload: WorkloadResult,
  recommendation: WorkloadRecommendation,
  caching: WorkloadCachingOptimization,
  batch: WorkloadBatchOptimization,
  rawSimplePercentage = DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
): WorkloadDynamicRouting {
  const simplePercentage = normalizeRoutingPercentage(rawSimplePercentage);
  const complexPercentage = 100 - simplePercentage;
  const totalMonthlyRequests = workload.monthlyRequests;
  const simpleRequestCount = totalMonthlyRequests * (simplePercentage / 100);
  const complexRequestCount = totalMonthlyRequests - simpleRequestCount;

  const minimumRequiredTier = getMinimumTierForRequirement(
    workload.qualityRequirement,
  );
  const complexTier = getModelTaskTier(workload.modelId, workload.taskType) ?? null;
  const complexPricing = findModelPricing(workload.provider, workload.modelId);

  const complexModelInfo = {
    provider: workload.provider,
    modelId: workload.modelId,
    modelDisplayName: workload.modelDisplayName,
    category: workload.category,
    taskQualityTier: complexTier,
  };

  if (!workload.costs || !complexPricing || batch.costAfterBatch === null) {
    return {
      workloadId: workload.id,
      workloadIndex: workload.index,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      minimumRequiredTier,
      totalMonthlyRequests,
      simplePercentage,
      complexPercentage,
      simpleRequestCount: 0,
      complexRequestCount: totalMonthlyRequests,
      hasSuitableCheaperModel: false,
      simpleModel: null,
      complexModel: complexModelInfo,
      simplePortion: null,
      complexPortion: null,
      baselineStandardCost: null,
      totalRoutingStandardCost: null,
      totalRoutingCachingSavings: 0,
      totalRoutingBatchSavings: 0,
      totalRoutingFinalCost: null,
      routingMonthlySavingsVsBaseline: 0,
      routingAnnualSavingsVsBaseline: 0,
      fullSwitchFinalCost: null,
      fullSwitchMonthlySavingsVsBaseline: 0,
      selectedStrategy: "retain-current",
      isRoutingSelected: false,
      incrementalRoutingSavings: 0,
      modelSwitchingContribution: 0,
      dynamicRoutingContribution: 0,
      promptCachingContribution: 0,
      batchProcessingContribution: 0,
      finalOptimizedMonthlyCost: null,
      finalOptimizedYearlyCost: null,
      selectionReason:
        "Verified pricing is unavailable for the current model, so routing savings cannot be calculated.",
      qualityTradeOffs:
        "Verified pricing required to compare dynamic routing against full model switching.",
      unavailableRoutingReason:
        "Verified pricing is unavailable for the current model.",
    };
  }

  const baselineStandardCost = workload.costs.monthlyCost;
  const fullSwitchFinalCost = batch.costAfterBatch;
  const fullSwitchMonthlySavingsVsBaseline =
    baselineStandardCost - fullSwitchFinalCost;
  const simpleCandidate = selectCheaperModelForSimpleTraffic(workload);

  if (!simpleCandidate || simplePercentage <= 0 || baselineStandardCost <= 0) {
    const unavailableReason =
      simplePercentage <= 0
        ? "Simple request routing split is set to 0%, so 100% of requests stay on the current model ($0.00 routing savings)."
        : baselineStandardCost <= 0
          ? "Monthly baseline spend is $0.00, so dynamic routing yields $0.00 savings."
          : `No cheaper verified model meets the "${minimumRequiredTier}" quality tier and capability requirements for ${workload.taskType}.`;

    const retainedStrategy: SelectedOptimizationStrategy =
      recommendation.hasCheaperAlternative
        ? "full-model-switching"
        : "retain-current";

    return {
      workloadId: workload.id,
      workloadIndex: workload.index,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      minimumRequiredTier,
      totalMonthlyRequests,
      simplePercentage,
      complexPercentage,
      simpleRequestCount: 0,
      complexRequestCount: totalMonthlyRequests,
      hasSuitableCheaperModel: false,
      simpleModel: null,
      complexModel: complexModelInfo,
      simplePortion: null,
      complexPortion: null,
      baselineStandardCost,
      totalRoutingStandardCost: baselineStandardCost,
      totalRoutingCachingSavings: caching.monthlyCachingSavings,
      totalRoutingBatchSavings: batch.monthlyBatchSavings,
      totalRoutingFinalCost: baselineStandardCost,
      routingMonthlySavingsVsBaseline: 0,
      routingAnnualSavingsVsBaseline: 0,
      fullSwitchFinalCost,
      fullSwitchMonthlySavingsVsBaseline,
      selectedStrategy: retainedStrategy,
      isRoutingSelected: false,
      incrementalRoutingSavings: 0,
      modelSwitchingContribution: recommendation.monthlySavings,
      dynamicRoutingContribution: 0,
      promptCachingContribution: caching.monthlyCachingSavings,
      batchProcessingContribution: batch.monthlyBatchSavings,
      finalOptimizedMonthlyCost: fullSwitchFinalCost,
      finalOptimizedYearlyCost: fullSwitchFinalCost * 12,
      selectionReason: `${unavailableReason} Retaining the ${workload.modelDisplayName} baseline strategy.`,
      qualityTradeOffs: buildQualityTradeOffs(
        workload,
        null,
        complexTier,
        simplePercentage,
        complexPercentage,
      ),
      unavailableRoutingReason: unavailableReason,
    };
  }

  const simplePortion = evaluateTrafficPortion(
    workload,
    "simple",
    simplePercentage,
    simpleCandidate.pricing,
    simpleCandidate.taskQualityTier,
  );
  const complexPortion = evaluateTrafficPortion(
    workload,
    "complex",
    complexPercentage,
    complexPricing,
    complexTier,
  );

  const totalRoutingStandardCost =
    simplePortion.standardTotalCost + complexPortion.standardTotalCost;
  const totalRoutingCachingSavings =
    simplePortion.cachingSavings + complexPortion.cachingSavings;
  const totalRoutingBatchSavings =
    simplePortion.batchSavings + complexPortion.batchSavings;
  const totalRoutingFinalCost =
    simplePortion.finalOptimizedCost + complexPortion.finalOptimizedCost;

  const routingMonthlySavingsVsBaseline = Math.max(
    0,
    baselineStandardCost - totalRoutingFinalCost,
  );
  const routingAnnualSavingsVsBaseline = routingMonthlySavingsVsBaseline * 12;

  const isRoutingCheaperThanCombinedSwitch =
    fullSwitchFinalCost - totalRoutingFinalCost > COST_EPSILON;

  const simpleModelInfo = {
    provider: simpleCandidate.pricing.provider,
    modelId: simpleCandidate.pricing.modelId,
    modelDisplayName: simpleCandidate.pricing.displayName,
    category: simpleCandidate.pricing.category,
    taskQualityTier: simpleCandidate.taskQualityTier,
  };

  if (isRoutingCheaperThanCombinedSwitch) {
    const pureRoutingSavings = baselineStandardCost - totalRoutingStandardCost;
    const incrementalRoutingSavings =
      fullSwitchFinalCost - totalRoutingFinalCost;

    return {
      workloadId: workload.id,
      workloadIndex: workload.index,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      minimumRequiredTier,
      totalMonthlyRequests,
      simplePercentage,
      complexPercentage,
      simpleRequestCount,
      complexRequestCount,
      hasSuitableCheaperModel: true,
      simpleModel: simpleModelInfo,
      complexModel: complexModelInfo,
      simplePortion,
      complexPortion,
      baselineStandardCost,
      totalRoutingStandardCost,
      totalRoutingCachingSavings,
      totalRoutingBatchSavings,
      totalRoutingFinalCost,
      routingMonthlySavingsVsBaseline,
      routingAnnualSavingsVsBaseline,
      fullSwitchFinalCost,
      fullSwitchMonthlySavingsVsBaseline,
      selectedStrategy: "dynamic-routing",
      isRoutingSelected: true,
      incrementalRoutingSavings,
      modelSwitchingContribution: 0,
      dynamicRoutingContribution: pureRoutingSavings,
      promptCachingContribution: totalRoutingCachingSavings,
      batchProcessingContribution: totalRoutingBatchSavings,
      finalOptimizedMonthlyCost: totalRoutingFinalCost,
      finalOptimizedYearlyCost: totalRoutingFinalCost * 12,
      selectionReason:
        `Selected Dynamic Routing: combined routed cost (${formatUsd(totalRoutingFinalCost)}/mo) ` +
        `is lower than Full Model Switching (${formatUsd(fullSwitchFinalCost)}/mo) after recalculating ` +
        `per-portion caching and batch discounts.`,
      qualityTradeOffs: buildQualityTradeOffs(
        workload,
        simpleCandidate,
        complexTier,
        simplePercentage,
        complexPercentage,
      ),
    };
  }

  const chosenStrategy: SelectedOptimizationStrategy =
    recommendation.hasCheaperAlternative
      ? "full-model-switching"
      : "retain-current";

  const selectionReason = recommendation.hasCheaperAlternative
    ? `Rejected Dynamic Routing in favor of Full Model Switching: moving 100% of eligible requests to ${recommendation.recommendedAlternative?.modelDisplayName ?? "the recommended model"} achieves ${formatUsd(fullSwitchFinalCost)}/mo after caching and batching, compared to ${formatUsd(totalRoutingFinalCost)}/mo when keeping ${complexPercentage}% on ${workload.modelDisplayName}.`
    : `Rejected Dynamic Routing: keeping ${workload.modelDisplayName} achieves ${formatUsd(fullSwitchFinalCost)}/mo, beating or matching the split routing cost of ${formatUsd(totalRoutingFinalCost)}/mo.`;

  return {
    workloadId: workload.id,
    workloadIndex: workload.index,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    minimumRequiredTier,
    totalMonthlyRequests,
    simplePercentage,
    complexPercentage,
    simpleRequestCount,
    complexRequestCount,
    hasSuitableCheaperModel: true,
    simpleModel: simpleModelInfo,
    complexModel: complexModelInfo,
    simplePortion,
    complexPortion,
    baselineStandardCost,
    totalRoutingStandardCost,
    totalRoutingCachingSavings,
    totalRoutingBatchSavings,
    totalRoutingFinalCost,
    routingMonthlySavingsVsBaseline,
    routingAnnualSavingsVsBaseline,
    fullSwitchFinalCost,
    fullSwitchMonthlySavingsVsBaseline,
    selectedStrategy: chosenStrategy,
    isRoutingSelected: false,
    incrementalRoutingSavings: 0,
    modelSwitchingContribution: recommendation.monthlySavings,
    dynamicRoutingContribution: 0,
    promptCachingContribution: caching.monthlyCachingSavings,
    batchProcessingContribution: batch.monthlyBatchSavings,
    finalOptimizedMonthlyCost: fullSwitchFinalCost,
    finalOptimizedYearlyCost: fullSwitchFinalCost * 12,
    selectionReason,
    qualityTradeOffs: buildQualityTradeOffs(
      workload,
      simpleCandidate,
      complexTier,
      simplePercentage,
      complexPercentage,
    ),
  };
}

/**
 * Evaluates full pipeline (Model Switching vs Dynamic Routing + recalculated Caching & Batch)
 * across all workloads, ensuring every savings contribution adds up cleanly to
 * Baseline Monthly Cost minus Final Optimized Monthly Cost.
 */
export function computeCombinedDynamicRouting(
  results: CombinedResults,
  rawSimplePercentage = DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
  existingBatchSummary?: CombinedBatchOptimizationSummary,
): CombinedDynamicRoutingSummary {
  const simplePercentage = normalizeRoutingPercentage(rawSimplePercentage);
  const complexPercentage = 100 - simplePercentage;

  const batchSummary =
    existingBatchSummary ?? computeCombinedBatchOptimization(results);
  const cachingSummary = batchSummary.cachingSummary;
  const recommendations = cachingSummary.recommendations;

  const workloads = results.workloads.map((workload, idx) =>
    evaluateWorkloadDynamicRouting(
      workload,
      recommendations.workloads[idx],
      cachingSummary.workloads[idx],
      batchSummary.workloads[idx],
      simplePercentage,
    ),
  );

  let baselineMonthlyCost = 0;
  let finalOptimizedMonthlyCost = 0;
  let modelSwitchingMonthlySavings = 0;
  let dynamicRoutingMonthlySavings = 0;
  let promptCachingMonthlySavings = 0;
  let batchMonthlySavings = 0;
  let totalMonthlyRequests = 0;
  let totalSimpleRequests = 0;
  let totalComplexRequests = 0;
  let totalEstimatedRoutingCost = 0;
  let totalRoutingMonthlySavingsVsBaseline = 0;
  let selectedRoutingCount = 0;
  let selectedSwitchingCount = 0;
  let retainedCount = 0;
  let pricedCount = 0;
  let unavailableCount = 0;

  for (const item of workloads) {
    totalMonthlyRequests += item.totalMonthlyRequests;
    totalSimpleRequests += item.simpleRequestCount;
    totalComplexRequests += item.complexRequestCount;

    if (
      item.baselineStandardCost === null ||
      item.finalOptimizedMonthlyCost === null ||
      item.totalRoutingFinalCost === null
    ) {
      unavailableCount += 1;
      continue;
    }

    pricedCount += 1;
    baselineMonthlyCost += item.baselineStandardCost;
    finalOptimizedMonthlyCost += item.finalOptimizedMonthlyCost;
    modelSwitchingMonthlySavings += item.modelSwitchingContribution;
    dynamicRoutingMonthlySavings += item.dynamicRoutingContribution;
    promptCachingMonthlySavings += item.promptCachingContribution;
    batchMonthlySavings += item.batchProcessingContribution;
    totalEstimatedRoutingCost += item.totalRoutingFinalCost;
    totalRoutingMonthlySavingsVsBaseline += item.routingMonthlySavingsVsBaseline;

    if (item.selectedStrategy === "dynamic-routing") {
      selectedRoutingCount += 1;
    } else if (item.selectedStrategy === "full-model-switching") {
      selectedSwitchingCount += 1;
    } else {
      retainedCount += 1;
    }
  }

  const baselineYearlyCost = baselineMonthlyCost * 12;
  const finalOptimizedYearlyCost = finalOptimizedMonthlyCost * 12;
  const modelSwitchingAnnualSavings = modelSwitchingMonthlySavings * 12;
  const dynamicRoutingAnnualSavings = dynamicRoutingMonthlySavings * 12;
  const promptCachingAnnualSavings = promptCachingMonthlySavings * 12;
  const batchAnnualSavings = batchMonthlySavings * 12;
  const totalRoutingAnnualSavingsVsBaseline =
    totalRoutingMonthlySavingsVsBaseline * 12;

  const totalMonthlySavings = Math.max(
    0,
    baselineMonthlyCost - finalOptimizedMonthlyCost,
  );
  const totalAnnualSavings = totalMonthlySavings * 12;
  const totalSavingsPercentage =
    baselineMonthlyCost > 0
      ? (totalMonthlySavings / baselineMonthlyCost) * 100
      : 0;

  return {
    batchSummary,
    simplePercentage,
    complexPercentage,
    workloads,
    baselineMonthlyCost,
    baselineYearlyCost,
    finalOptimizedMonthlyCost,
    finalOptimizedYearlyCost,
    modelSwitchingMonthlySavings,
    modelSwitchingAnnualSavings,
    dynamicRoutingMonthlySavings,
    dynamicRoutingAnnualSavings,
    promptCachingMonthlySavings,
    promptCachingAnnualSavings,
    batchMonthlySavings,
    batchAnnualSavings,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPercentage,
    totalMonthlyRequests,
    totalSimpleRequests,
    totalComplexRequests,
    totalEstimatedRoutingCost,
    totalRoutingMonthlySavingsVsBaseline,
    totalRoutingAnnualSavingsVsBaseline,
    selectedRoutingCount,
    selectedSwitchingCount,
    retainedCount,
    pricedCount,
    unavailableCount,
  };
}
