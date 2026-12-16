import {
  findModelPricing,
  type ModelPricingEntry,
  type Provider,
} from "@/data/pricing";
import type { CombinedResults, WorkloadResult } from "@/lib/calculator";
import {
  computeCombinedOptimization,
  type CombinedOptimizationSummary,
  type WorkloadCachingOptimization,
} from "@/lib/prompt-caching";

const SAVINGS_EPSILON = 1e-9;

/**
 * Only Anthropic officially documents stacking its 50% Message Batches discount
 * on top of prompt caching read/write tiers. OpenAI, Gemini implicit caching,
 * and Mistral AI do not guarantee stackable cache+batch discounts.
 */
const PROVIDERS_STACKING_BATCH_AND_CACHING = new Set<Provider>(["Anthropic"]);

export function supportsCachingAndBatchStacking(provider: Provider): boolean {
  return PROVIDERS_STACKING_BATCH_AND_CACHING.has(provider);
}

export interface WorkloadBatchOptimization {
  workloadId: string;
  workloadIndex: number;
  selectedProvider: Provider;
  selectedModelId: string;
  selectedModelDisplayName: string;
  switchedFromModelSwitching: boolean;
  totalMonthlyRequests: number;
  batchEligiblePercentage: number;
  batchEligibleRequests: number;
  regularRequests: number;
  batchInputRatePerMillion: number | null;
  batchOutputRatePerMillion: number | null;
  stacksWithPromptCaching: boolean;
  costBeforeBatch: number | null;
  costAfterBatch: number | null;
  monthlyBatchSavings: number;
  annualBatchSavings: number;
  isBatchApplied: boolean;
  reasonOrCondition: string;
}

export interface CombinedBatchOptimizationSummary {
  cachingSummary: CombinedOptimizationSummary;
  workloads: WorkloadBatchOptimization[];
  baselineMonthlyCost: number;
  baselineYearlyCost: number;
  postModelSwitchMonthlyCost: number;
  postCachingMonthlyCost: number;
  finalOptimizedMonthlyCost: number;
  finalOptimizedYearlyCost: number;
  modelSwitchingMonthlySavings: number;
  modelSwitchingAnnualSavings: number;
  promptCachingMonthlySavings: number;
  promptCachingAnnualSavings: number;
  batchMonthlySavings: number;
  batchAnnualSavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPercentage: number;
  totalMonthlyRequests: number;
  totalBatchEligibleRequests: number;
  totalRegularRequests: number;
  totalCostBeforeBatch: number;
  totalCostAfterBatch: number;
  batchedWorkloadCount: number;
  pricedCount: number;
  unavailableCount: number;
}

function getBatchAvailabilityReason(
  pricing: ModelPricingEntry,
): string | null {
  if (
    pricing.batchInputPerMillion === null ||
    pricing.batchOutputPerMillion === null
  ) {
    if (pricing.provider === "DeepSeek") {
      return `DeepSeek does not offer a Batch API for ${pricing.displayName}.`;
    }
    return `${pricing.displayName} (${pricing.provider}) does not have official batch pricing support.`;
  }

  if (
    pricing.inputPerMillion !== null &&
    pricing.outputPerMillion !== null &&
    pricing.batchInputPerMillion >= pricing.inputPerMillion - SAVINGS_EPSILON &&
    pricing.batchOutputPerMillion >= pricing.outputPerMillion - SAVINGS_EPSILON
  ) {
    return `${pricing.provider} batch jobs for ${pricing.displayName} run at standard rates ($${pricing.batchInputPerMillion} in / $${pricing.batchOutputPerMillion} out per 1M tokens), yielding $0.00 batch savings.`;
  }

  return null;
}

/**
 * Evaluates deterministic batch processing optimization on the post-switch,
 * post-caching workload cost while strictly preventing double-counting.
 */
export function optimizeWorkloadBatchProcessing(
  workload: WorkloadResult,
  caching: WorkloadCachingOptimization,
): WorkloadBatchOptimization {
  const selectedPricing = findModelPricing(
    caching.selectedProvider,
    caching.selectedModelId,
  );
  const totalMonthlyRequests = workload.monthlyRequests;
  const batchEligiblePercentage = workload.batchEligiblePercentage;
  const batchShare = batchEligiblePercentage / 100;
  const batchEligibleRequests = totalMonthlyRequests * batchShare;
  const regularRequests = totalMonthlyRequests - batchEligibleRequests;
  const stacksWithPromptCaching = supportsCachingAndBatchStacking(
    caching.selectedProvider,
  );

  const zeroResult = (reason: string): WorkloadBatchOptimization => ({
    workloadId: workload.id,
    workloadIndex: workload.index,
    selectedProvider: caching.selectedProvider,
    selectedModelId: caching.selectedModelId,
    selectedModelDisplayName: caching.selectedModelDisplayName,
    switchedFromModelSwitching: caching.switchedFromModelSwitching,
    totalMonthlyRequests,
    batchEligiblePercentage,
    batchEligibleRequests: 0,
    regularRequests: totalMonthlyRequests,
    batchInputRatePerMillion: selectedPricing?.batchInputPerMillion ?? null,
    batchOutputRatePerMillion: selectedPricing?.batchOutputPerMillion ?? null,
    stacksWithPromptCaching,
    costBeforeBatch: caching.finalMonthlyCost,
    costAfterBatch: caching.finalMonthlyCost,
    monthlyBatchSavings: 0,
    annualBatchSavings: 0,
    isBatchApplied: false,
    reasonOrCondition: reason,
  });

  if (
    !selectedPricing ||
    selectedPricing.inputPerMillion === null ||
    selectedPricing.outputPerMillion === null ||
    caching.finalMonthlyCost === null ||
    caching.optimizedInputCost === null ||
    caching.outputCost === null ||
    caching.postSwitchMonthlyCost === null
  ) {
    return zeroResult(
      `Verified pricing is unavailable for ${caching.selectedModelDisplayName}, so batch savings cannot be calculated.`,
    );
  }

  const unavailabilityReason = getBatchAvailabilityReason(selectedPricing);
  if (unavailabilityReason) {
    return zeroResult(unavailabilityReason);
  }

  const batchIn = selectedPricing.batchInputPerMillion!;
  const batchOut = selectedPricing.batchOutputPerMillion!;

  if (batchEligiblePercentage <= 0) {
    return zeroResult(
      "Batch Eligible Percentage is 0%, so all requests run on standard real-time endpoints.",
    );
  }

  if (totalMonthlyRequests <= 0 || caching.finalMonthlyCost <= 0) {
    return zeroResult(
      "Monthly request volume or cost is 0, so no batch savings apply.",
    );
  }

  const costBeforeBatch = caching.finalMonthlyCost;
  const regularShare = 1 - batchShare;

  const fullBatchCost =
    (workload.totalInputTokens / 1_000_000) * batchIn +
    (workload.totalOutputTokens / 1_000_000) * batchOut;

  let costAfterBatch: number;
  let conditionNote: string;

  if (!caching.isCachingApplied) {
    costAfterBatch =
      regularShare * caching.postSwitchMonthlyCost + batchShare * fullBatchCost;
    conditionNote =
      `Applies ${selectedPricing.provider} batch pricing ($${batchIn} in / $${batchOut} out per 1M tokens) ` +
      `to ${batchEligiblePercentage}% of requests (24-hour asynchronous window); remaining requests stay at standard rates.`;
  } else if (stacksWithPromptCaching) {
    const batchInputRatio = batchIn / selectedPricing.inputPerMillion;
    const batchOutputRatio = batchOut / selectedPricing.outputPerMillion;
    const stackedBatchCostForAll =
      caching.optimizedInputCost * batchInputRatio +
      caching.outputCost * batchOutputRatio;

    costAfterBatch =
      regularShare * costBeforeBatch + batchShare * stackedBatchCostForAll;
    conditionNote =
      `${selectedPricing.provider} officially stacks its batch discount ($${batchIn} in / $${batchOut} out) ` +
      `with prompt caching on the ${batchEligiblePercentage}% asynchronous batch portion (use 1h TTL for long batch jobs); remaining requests retain synchronous cached rates.`;
  } else {
    // Non-stacking providers: regular traffic keeps prompt caching, batch traffic uses Batch rates only.
    costAfterBatch = regularShare * costBeforeBatch + batchShare * fullBatchCost;
    conditionNote =
      `${selectedPricing.provider} does not stack prompt caching with Batch API discounts: ` +
      `${batchEligiblePercentage}% of requests shift to batch rates ($${batchIn} in / $${batchOut} out, without caching) while remaining real-time requests retain prompt caching.`;
  }

  const monthlyBatchSavings = costBeforeBatch - costAfterBatch;

  if (monthlyBatchSavings <= SAVINGS_EPSILON) {
    return zeroResult(
      `Prompt caching already outperforms non-stacking batch rates on ${selectedPricing.displayName} for this workload, so retaining cached real-time pricing saves more ($0.00 additional batch savings).`,
    );
  }

  const annualBatchSavings = monthlyBatchSavings * 12;

  return {
    workloadId: workload.id,
    workloadIndex: workload.index,
    selectedProvider: caching.selectedProvider,
    selectedModelId: caching.selectedModelId,
    selectedModelDisplayName: caching.selectedModelDisplayName,
    switchedFromModelSwitching: caching.switchedFromModelSwitching,
    totalMonthlyRequests,
    batchEligiblePercentage,
    batchEligibleRequests,
    regularRequests,
    batchInputRatePerMillion: batchIn,
    batchOutputRatePerMillion: batchOut,
    stacksWithPromptCaching,
    costBeforeBatch,
    costAfterBatch,
    monthlyBatchSavings,
    annualBatchSavings,
    isBatchApplied: true,
    reasonOrCondition: conditionNote,
  };
}

/**
 * Computes full sequential optimization across model switching, prompt caching,
 * and batch processing for multiple workloads without double-counting savings.
 */
export function computeCombinedBatchOptimization(
  results: CombinedResults,
  existingCaching?: CombinedOptimizationSummary,
): CombinedBatchOptimizationSummary {
  const cachingSummary =
    existingCaching ?? computeCombinedOptimization(results);

  const batchWorkloads = results.workloads.map((workload, idx) =>
    optimizeWorkloadBatchProcessing(workload, cachingSummary.workloads[idx]),
  );

  let baselineMonthlyCost = 0;
  let postModelSwitchMonthlyCost = 0;
  let postCachingMonthlyCost = 0;
  let finalOptimizedMonthlyCost = 0;
  let modelSwitchingMonthlySavings = 0;
  let promptCachingMonthlySavings = 0;
  let batchMonthlySavings = 0;
  let totalMonthlyRequests = 0;
  let totalBatchEligibleRequests = 0;
  let totalRegularRequests = 0;
  let totalCostBeforeBatch = 0;
  let totalCostAfterBatch = 0;
  let batchedWorkloadCount = 0;
  let pricedCount = 0;
  let unavailableCount = 0;

  for (let idx = 0; idx < batchWorkloads.length; idx++) {
    const batchItem = batchWorkloads[idx];
    const cachingItem = cachingSummary.workloads[idx];
    totalMonthlyRequests += batchItem.totalMonthlyRequests;

    if (
      cachingItem.baselineMonthlyCost === null ||
      cachingItem.postSwitchMonthlyCost === null ||
      batchItem.costBeforeBatch === null ||
      batchItem.costAfterBatch === null
    ) {
      unavailableCount += 1;
      continue;
    }

    pricedCount += 1;
    baselineMonthlyCost += cachingItem.baselineMonthlyCost;
    postModelSwitchMonthlyCost += cachingItem.postSwitchMonthlyCost;
    postCachingMonthlyCost += batchItem.costBeforeBatch;
    finalOptimizedMonthlyCost += batchItem.costAfterBatch;
    modelSwitchingMonthlySavings += cachingItem.modelSwitchingSavings;
    promptCachingMonthlySavings += cachingItem.monthlyCachingSavings;
    batchMonthlySavings += batchItem.monthlyBatchSavings;

    totalBatchEligibleRequests += batchItem.batchEligibleRequests;
    totalRegularRequests += batchItem.regularRequests;
    totalCostBeforeBatch += batchItem.costBeforeBatch;
    totalCostAfterBatch += batchItem.costAfterBatch;

    if (batchItem.isBatchApplied) {
      batchedWorkloadCount += 1;
    }
  }

  const baselineYearlyCost = baselineMonthlyCost * 12;
  const finalOptimizedYearlyCost = finalOptimizedMonthlyCost * 12;
  const modelSwitchingAnnualSavings = modelSwitchingMonthlySavings * 12;
  const promptCachingAnnualSavings = promptCachingMonthlySavings * 12;
  const batchAnnualSavings = batchMonthlySavings * 12;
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
    cachingSummary,
    workloads: batchWorkloads,
    baselineMonthlyCost,
    baselineYearlyCost,
    postModelSwitchMonthlyCost,
    postCachingMonthlyCost,
    finalOptimizedMonthlyCost,
    finalOptimizedYearlyCost,
    modelSwitchingMonthlySavings,
    modelSwitchingAnnualSavings,
    promptCachingMonthlySavings,
    promptCachingAnnualSavings,
    batchMonthlySavings,
    batchAnnualSavings,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPercentage,
    totalMonthlyRequests,
    totalBatchEligibleRequests,
    totalRegularRequests,
    totalCostBeforeBatch,
    totalCostAfterBatch,
    batchedWorkloadCount,
    pricedCount,
    unavailableCount,
  };
}
