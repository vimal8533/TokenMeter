import { formatUsd, type CombinedResults } from "@/lib/calculator";
import {
  computeCombinedDynamicRouting,
  type CombinedDynamicRoutingSummary,
  type SelectedOptimizationStrategy,
  type WorkloadDynamicRouting,
} from "@/lib/dynamic-routing";
import type { WorkloadBatchOptimization } from "@/lib/batch-processing";
import type { WorkloadCachingOptimization } from "@/lib/prompt-caching";
import type { WorkloadRecommendation } from "@/lib/recommendations";

/**
 * Assumed flat discount on standard list pricing for committed usage
 * (illustrative modeling assumption, not an official provider quote).
 */
export const COMMITTED_CAPACITY_DISCOUNT_RATE = 0.2;
const COST_EPSILON = 1e-9;

export type CommitmentDecisionStatus = "disabled" | "selected" | "rejected";

export interface WorkloadCommittedCapacity {
  workloadId: string;
  workloadIndex: number;
  baseSelectedStrategy: SelectedOptimizationStrategy;
  eligiblePricingBasisLabel: string;
  listPricingBasisMonthlyCost: number | null;
  costBeforeCommitment: number | null;
  estimatedCostAfterCommitment: number | null;
  additionalMonthlySavings: number;
  additionalAnnualSavings: number;
  decisionStatus: CommitmentDecisionStatus;
  isCommitmentApplied: boolean;
  assumedDiscountRate: number;
  reasonOrCondition: string;
  hypotheticalStackedMonthlyCost: number | null;
  hypotheticalStackedAdditionalSavings: number | null;
}

export interface CombinedCommittedCapacitySummary {
  routingSummary: CombinedDynamicRoutingSummary;
  enabled: boolean;
  assumedDiscountRate: number;
  workloads: WorkloadCommittedCapacity[];
  baselineMonthlyCost: number;
  baselineYearlyCost: number;
  costBeforeCommitment: number;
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
  committedCapacityMonthlySavings: number;
  committedCapacityAnnualSavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPercentage: number;
  hypotheticalStackedMonthlyCost: number | null;
  hypotheticalStackedAdditionalSavings: number | null;
  selectedCommitmentCount: number;
  rejectedCommitmentCount: number;
  pricedCount: number;
  unavailableCount: number;
}

function resolvePricingBasis(
  routing: WorkloadDynamicRouting,
  recommendation: WorkloadRecommendation,
  caching: WorkloadCachingOptimization,
): { label: string; listCost: number | null } {
  if (routing.selectedStrategy === "dynamic-routing" && routing.simpleModel) {
    return {
      label: `Routed list rates (${routing.simplePercentage}% ${routing.simpleModel.modelDisplayName} / ${routing.complexPercentage}% ${routing.complexModel.modelDisplayName})`,
      listCost: routing.totalRoutingStandardCost,
    };
  }

  if (
    routing.selectedStrategy === "full-model-switching" &&
    recommendation.hasCheaperAlternative &&
    recommendation.recommendedAlternative
  ) {
    return {
      label: `Recommended model list rates (${recommendation.recommendedAlternative.provider} ${recommendation.recommendedAlternative.modelDisplayName})`,
      listCost: caching.postSwitchMonthlyCost,
    };
  }

  return {
    label: `Retained model list rates (${routing.complexModel.provider} ${routing.complexModel.modelDisplayName})`,
    listCost: routing.baselineStandardCost,
  };
}

/**
 * Deterministically evaluates a 20% flat committed-capacity discount on list
 * pricing for one workload without double-counting caching or batch discounts.
 */
export function evaluateWorkloadCommittedCapacity(
  routing: WorkloadDynamicRouting,
  recommendation: WorkloadRecommendation,
  caching: WorkloadCachingOptimization,
  batch: WorkloadBatchOptimization,
  enabled: boolean,
): WorkloadCommittedCapacity {
  const { label, listCost } = resolvePricingBasis(
    routing,
    recommendation,
    caching,
  );
  const costBeforeCommitment = routing.finalOptimizedMonthlyCost;
  const priorDiscounts =
    routing.promptCachingContribution + routing.batchProcessingContribution;

  const hasHypotheticalStack =
    priorDiscounts > COST_EPSILON &&
    costBeforeCommitment !== null &&
    costBeforeCommitment > COST_EPSILON;
  const hypotheticalStackedMonthlyCost = hasHypotheticalStack
    ? costBeforeCommitment * (1 - COMMITTED_CAPACITY_DISCOUNT_RATE)
    : null;
  const hypotheticalStackedAdditionalSavings =
    hasHypotheticalStack && hypotheticalStackedMonthlyCost !== null
      ? costBeforeCommitment - hypotheticalStackedMonthlyCost
      : null;

  if (costBeforeCommitment === null || listCost === null) {
    return {
      workloadId: routing.workloadId,
      workloadIndex: routing.workloadIndex,
      baseSelectedStrategy: routing.selectedStrategy,
      eligiblePricingBasisLabel: label,
      listPricingBasisMonthlyCost: null,
      costBeforeCommitment: null,
      estimatedCostAfterCommitment: null,
      additionalMonthlySavings: 0,
      additionalAnnualSavings: 0,
      decisionStatus: "rejected",
      isCommitmentApplied: false,
      assumedDiscountRate: COMMITTED_CAPACITY_DISCOUNT_RATE,
      reasonOrCondition:
        "Verified pricing is unavailable for this workload, so committed capacity cannot be evaluated.",
      hypotheticalStackedMonthlyCost: null,
      hypotheticalStackedAdditionalSavings: null,
    };
  }

  if (costBeforeCommitment <= COST_EPSILON || listCost <= COST_EPSILON) {
    return {
      workloadId: routing.workloadId,
      workloadIndex: routing.workloadIndex,
      baseSelectedStrategy: routing.selectedStrategy,
      eligiblePricingBasisLabel: label,
      listPricingBasisMonthlyCost: listCost,
      costBeforeCommitment,
      estimatedCostAfterCommitment: costBeforeCommitment,
      additionalMonthlySavings: 0,
      additionalAnnualSavings: 0,
      decisionStatus: "rejected",
      isCommitmentApplied: false,
      assumedDiscountRate: COMMITTED_CAPACITY_DISCOUNT_RATE,
      reasonOrCondition:
        "Monthly spend is $0.00, so a committed capacity discount yields $0.00 savings.",
      hypotheticalStackedMonthlyCost: null,
      hypotheticalStackedAdditionalSavings: null,
    };
  }

  if (!enabled) {
    return {
      workloadId: routing.workloadId,
      workloadIndex: routing.workloadIndex,
      baseSelectedStrategy: routing.selectedStrategy,
      eligiblePricingBasisLabel: label,
      listPricingBasisMonthlyCost: listCost,
      costBeforeCommitment,
      estimatedCostAfterCommitment: costBeforeCommitment,
      additionalMonthlySavings: 0,
      additionalAnnualSavings: 0,
      decisionStatus: "disabled",
      isCommitmentApplied: false,
      assumedDiscountRate: COMMITTED_CAPACITY_DISCOUNT_RATE,
      reasonOrCondition:
        "Committed capacity is disabled by default. Enable the opt-in toggle to evaluate an illustrative 20% list-price discount.",
      hypotheticalStackedMonthlyCost,
      hypotheticalStackedAdditionalSavings,
    };
  }

  // Verified commitment rule: flat 20% discount applies to list pricing,
  // never automatically stacked on top of caching or batch discounts.
  const nonStackingCommitmentCost =
    listCost * (1 - COMMITTED_CAPACITY_DISCOUNT_RATE);
  const additionalMonthlySavings =
    costBeforeCommitment - nonStackingCommitmentCost;

  if (additionalMonthlySavings > COST_EPSILON) {
    const annualSavings = additionalMonthlySavings * 12;
    const reasonOrCondition =
      priorDiscounts > COST_EPSILON
        ? `Selected Committed Capacity: non-stacking 20% discount on list pricing (${formatUsd(listCost)}/mo → ${formatUsd(nonStackingCommitmentCost)}/mo) lowers spend below existing caching/batch discounts (${formatUsd(costBeforeCommitment)}/mo) for ${formatUsd(additionalMonthlySavings)}/mo net additional savings.`
        : `Selected Committed Capacity: applies the assumed flat 20% discount on list pricing (${formatUsd(listCost)}/mo → ${formatUsd(nonStackingCommitmentCost)}/mo), saving an additional ${formatUsd(additionalMonthlySavings)}/mo without increasing quality risk.`;

    return {
      workloadId: routing.workloadId,
      workloadIndex: routing.workloadIndex,
      baseSelectedStrategy: routing.selectedStrategy,
      eligiblePricingBasisLabel: label,
      listPricingBasisMonthlyCost: listCost,
      costBeforeCommitment,
      estimatedCostAfterCommitment: nonStackingCommitmentCost,
      additionalMonthlySavings,
      additionalAnnualSavings: annualSavings,
      decisionStatus: "selected",
      isCommitmentApplied: true,
      assumedDiscountRate: COMMITTED_CAPACITY_DISCOUNT_RATE,
      reasonOrCondition,
      hypotheticalStackedMonthlyCost,
      hypotheticalStackedAdditionalSavings,
    };
  }

  // Existing caching + batch savings already beat or match non-stacking 20% commitment
  return {
    workloadId: routing.workloadId,
    workloadIndex: routing.workloadIndex,
    baseSelectedStrategy: routing.selectedStrategy,
    eligiblePricingBasisLabel: label,
    listPricingBasisMonthlyCost: listCost,
    costBeforeCommitment,
    estimatedCostAfterCommitment: costBeforeCommitment,
    additionalMonthlySavings: 0,
    additionalAnnualSavings: 0,
    decisionStatus: "rejected",
    isCommitmentApplied: false,
    assumedDiscountRate: COMMITTED_CAPACITY_DISCOUNT_RATE,
    reasonOrCondition:
      batch.isBatchApplied || caching.isCachingApplied
        ? `Rejected Committed Capacity: non-stacking 20% commitment on list pricing (${formatUsd(nonStackingCommitmentCost)}/mo) is higher than or equal to existing caching/batch pricing (${formatUsd(costBeforeCommitment)}/mo). Keeping current strategy avoids increasing spend or double-counting.`
        : `Rejected Committed Capacity: committed pricing (${formatUsd(nonStackingCommitmentCost)}/mo) does not improve on ${formatUsd(costBeforeCommitment)}/mo.`,
    hypotheticalStackedMonthlyCost,
    hypotheticalStackedAdditionalSavings,
  };
}

/**
 * Computes full five-strategy optimization across single or multiple workloads,
 * reconciling every contribution cleanly to Baseline Cost - Final Optimized Cost.
 */
export function computeCombinedCommittedCapacity(
  results: CombinedResults,
  enabled = false,
  existingRoutingSummary?: CombinedDynamicRoutingSummary,
): CombinedCommittedCapacitySummary {
  const routingSummary =
    existingRoutingSummary ?? computeCombinedDynamicRouting(results);
  const batchSummary = routingSummary.batchSummary;
  const cachingSummary = batchSummary.cachingSummary;
  const recommendations = cachingSummary.recommendations;

  const workloads = routingSummary.workloads.map((routing, idx) =>
    evaluateWorkloadCommittedCapacity(
      routing,
      recommendations.workloads[idx],
      cachingSummary.workloads[idx],
      batchSummary.workloads[idx],
      enabled,
    ),
  );

  let baselineMonthlyCost = 0;
  let costBeforeCommitment = 0;
  let finalOptimizedMonthlyCost = 0;
  let modelSwitchingMonthlySavings = 0;
  let dynamicRoutingMonthlySavings = 0;
  let promptCachingMonthlySavings = 0;
  let batchMonthlySavings = 0;
  let committedCapacityMonthlySavings = 0;
  let hypotheticalStackedCostTotal = 0;
  let hasHypotheticalStacked = false;
  let selectedCommitmentCount = 0;
  let rejectedCommitmentCount = 0;
  let pricedCount = 0;
  let unavailableCount = 0;

  for (let idx = 0; idx < workloads.length; idx++) {
    const c = workloads[idx];
    const r = routingSummary.workloads[idx];

    if (
      r.baselineStandardCost === null ||
      c.costBeforeCommitment === null ||
      c.estimatedCostAfterCommitment === null
    ) {
      unavailableCount += 1;
      continue;
    }

    pricedCount += 1;
    baselineMonthlyCost += r.baselineStandardCost;
    costBeforeCommitment += c.costBeforeCommitment;
    finalOptimizedMonthlyCost += c.estimatedCostAfterCommitment;
    modelSwitchingMonthlySavings += r.modelSwitchingContribution;
    dynamicRoutingMonthlySavings += r.dynamicRoutingContribution;
    promptCachingMonthlySavings += r.promptCachingContribution;
    batchMonthlySavings += r.batchProcessingContribution;
    committedCapacityMonthlySavings += c.additionalMonthlySavings;

    if (c.hypotheticalStackedMonthlyCost !== null) {
      hasHypotheticalStacked = true;
      hypotheticalStackedCostTotal += c.hypotheticalStackedMonthlyCost;
    } else {
      hypotheticalStackedCostTotal += c.costBeforeCommitment;
    }

    if (c.decisionStatus === "selected") {
      selectedCommitmentCount += 1;
    } else if (c.decisionStatus === "rejected") {
      rejectedCommitmentCount += 1;
    }
  }

  const totalMonthlySavings = Math.max(
    0,
    baselineMonthlyCost - finalOptimizedMonthlyCost,
  );
  const totalAnnualSavings = totalMonthlySavings * 12;
  const totalSavingsPercentage =
    baselineMonthlyCost > 0
      ? (totalMonthlySavings / baselineMonthlyCost) * 100
      : 0;

  const hypotheticalStackedMonthlyCost = hasHypotheticalStacked
    ? hypotheticalStackedCostTotal
    : null;
  const hypotheticalStackedAdditionalSavings =
    hasHypotheticalStacked && hypotheticalStackedMonthlyCost !== null
      ? Math.max(0, costBeforeCommitment - hypotheticalStackedMonthlyCost)
      : null;

  return {
    routingSummary,
    enabled,
    assumedDiscountRate: COMMITTED_CAPACITY_DISCOUNT_RATE,
    workloads,
    baselineMonthlyCost,
    baselineYearlyCost: baselineMonthlyCost * 12,
    costBeforeCommitment,
    finalOptimizedMonthlyCost,
    finalOptimizedYearlyCost: finalOptimizedMonthlyCost * 12,
    modelSwitchingMonthlySavings,
    modelSwitchingAnnualSavings: modelSwitchingMonthlySavings * 12,
    dynamicRoutingMonthlySavings,
    dynamicRoutingAnnualSavings: dynamicRoutingMonthlySavings * 12,
    promptCachingMonthlySavings,
    promptCachingAnnualSavings: promptCachingMonthlySavings * 12,
    batchMonthlySavings,
    batchAnnualSavings: batchMonthlySavings * 12,
    committedCapacityMonthlySavings,
    committedCapacityAnnualSavings: committedCapacityMonthlySavings * 12,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPercentage,
    hypotheticalStackedMonthlyCost,
    hypotheticalStackedAdditionalSavings,
    selectedCommitmentCount,
    rejectedCommitmentCount,
    pricedCount,
    unavailableCount,
  };
}
