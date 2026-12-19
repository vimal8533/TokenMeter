import {
  findModelPricing,
  type ModelPricingEntry,
  type Provider,
} from "@/data/pricing";
import type { CombinedResults, WorkloadResult } from "@/lib/calculator";
import {
  computeCombinedRecommendations,
  type CombinedRecommendationsSummary,
  type WorkloadRecommendation,
} from "@/lib/recommendations";

/**
 * Repeated prefix percentage represents potentially repeatable tokens, not a
 * guaranteed 100% cache hit. We conservatively assume an 80% cache-hit rate on
 * eligible repeated tokens and treat the remaining 20% as cache writes/misses.
 */
export const ASSUMED_CACHE_HIT_RATE = 0.8;
const SAVINGS_EPSILON = 1e-9;

export type CachingMode =
  | "automatic"
  | "explicit"
  | "implicit"
  | "implicit-and-explicit";

export interface ModelCachingRule {
  modelId: string;
  minPrefixTokens: number | null;
  cacheWriteMultiplier: number;
  cachingMode: CachingMode;
  conditionSummary: string;
}

export const MODEL_CACHING_RULES: Record<string, ModelCachingRule> = {
  // OpenAI (1,024-token minimum prefix, 1.25x 30m default cache write multiplier)
  "gpt-6.3-astra": {
    modelId: "gpt-6.3-astra",
    minPrefixTokens: 1_024,
    cacheWriteMultiplier: 1.25,
    cachingMode: "automatic",
    conditionSummary:
      "Automatic caching requires at least 1,024 prefix tokens (128-token increments); 30-minute default cache writes bill at 1.25x input rate.",
  },
  "gpt-6.2-sol": {
    modelId: "gpt-6.2-sol",
    minPrefixTokens: 1_024,
    cacheWriteMultiplier: 1.25,
    cachingMode: "automatic",
    conditionSummary:
      "Automatic caching requires at least 1,024 prefix tokens (128-token increments); 30-minute default cache writes bill at 1.25x input rate.",
  },
  "gpt-6-luna": {
    modelId: "gpt-6-luna",
    minPrefixTokens: 1_024,
    cacheWriteMultiplier: 1.25,
    cachingMode: "automatic",
    conditionSummary:
      "Automatic caching requires at least 1,024 prefix tokens (128-token increments); 30-minute default cache writes bill at 1.25x input rate.",
  },

  // Anthropic (512-token minimum prefix on Claude 5.5 models, 1.25x 5m default TTL write multiplier)
  "claude-opus-5-5": {
    modelId: "claude-opus-5-5",
    minPrefixTokens: 512,
    cacheWriteMultiplier: 1.25,
    cachingMode: "explicit",
    conditionSummary:
      "Requires explicit cache breakpoints and at least 512 prefix tokens; default 5-minute TTL cache writes bill at 1.25x input rate.",
  },
  "claude-sonnet-5-5": {
    modelId: "claude-sonnet-5-5",
    minPrefixTokens: 512,
    cacheWriteMultiplier: 1.25,
    cachingMode: "explicit",
    conditionSummary:
      "Requires explicit cache breakpoints and at least 512 prefix tokens; default 5-minute TTL cache writes bill at 1.25x input rate.",
  },
  "claude-haiku-5-5": {
    modelId: "claude-haiku-5-5",
    minPrefixTokens: 512,
    cacheWriteMultiplier: 1.25,
    cachingMode: "explicit",
    conditionSummary:
      "Requires explicit cache breakpoints and at least 512 prefix tokens; 5-minute TTL writes bill at 1.25x. Prompts over 100,000 tokens switch to Anthropic's >100K rate tier.",
  },

  // Google Gemini (implicit-cache hit pricing; no write surcharge currently listed)
  "gemini-4-carbon": {
    modelId: "gemini-4-carbon",
    minPrefixTokens: 4_096,
    cacheWriteMultiplier: 1.0,
    cachingMode: "implicit",
    conditionSummary:
      "Implicit caching only (no storage fee) with a 4,096-token minimum prefix; the current rate card lists no separate write surcharge. Google announced 1.25x cache-write pricing effective January 12, 2027.",
  },
  "gemini-4-hydrogen": {
    modelId: "gemini-4-hydrogen",
    minPrefixTokens: 4_096,
    cacheWriteMultiplier: 1.0,
    cachingMode: "implicit",
    conditionSummary:
      "Implicit caching only (no storage fee) with a 4,096-token minimum prefix; the current rate card lists no separate write surcharge. Google announced 1.25x cache-write pricing effective January 12, 2027.",
  },
  "gemini-3.5-flash-lite": {
    modelId: "gemini-3.5-flash-lite",
    minPrefixTokens: 4_096,
    cacheWriteMultiplier: 1.0,
    cachingMode: "implicit-and-explicit",
    conditionSummary:
      "Requires at least 4,096 prefix tokens. Estimate assumes implicit caching with no separate write surcharge; explicit TTL caching also incurs $1.00 / 1M tokens per hour storage.",
  },

  // Mistral AI (64-token cache blocks on Mistral Large 4; Small 4 and Ministral 3 do not list cached pricing)
  "mistral-large-4-0": {
    modelId: "mistral-large-4-0",
    minPrefixTokens: 64,
    cacheWriteMultiplier: 1.0,
    cachingMode: "automatic",
    conditionSummary:
      "Evaluated in 64-token cache blocks with no separate write surcharge (global base endpoint rates shown).",
  },

  // DeepSeek (64-token disk storage blocks, standard rate on cache misses)
  "deepseek-v4-pro": {
    modelId: "deepseek-v4-pro",
    minPrefixTokens: 64,
    cacheWriteMultiplier: 1.0,
    cachingMode: "automatic",
    conditionSummary:
      "Automatic context caching on disk uses 64-token prefix units with no extra write surcharge (peak UTC rates shown; off-peak UTC is 50% lower).",
  },
  "deepseek-flash": {
    modelId: "deepseek-flash",
    minPrefixTokens: 64,
    cacheWriteMultiplier: 1.0,
    cachingMode: "automatic",
    conditionSummary:
      "Automatic context caching on disk uses 64-token prefix units with no extra write surcharge (peak UTC rates shown; off-peak UTC is 50% lower).",
  },

  // Together AI (automatic best-effort caching; minimum prefix length and write surcharge are not specified)
  "moonshotai/Kimi-K3.1-Pro": {
    modelId: "moonshotai/Kimi-K3.1-Pro",
    minPrefixTokens: null,
    cacheWriteMultiplier: 1.0,
    cachingMode: "automatic",
    conditionSummary:
      "Best-effort automatic shared caching with no published minimum token threshold or separate write surcharge; real hit rates vary with traffic continuity.",
  },
  "zai-org/GLM-5.3": {
    modelId: "zai-org/GLM-5.3",
    minPrefixTokens: null,
    cacheWriteMultiplier: 1.0,
    cachingMode: "automatic",
    conditionSummary:
      "Best-effort automatic shared caching with no published minimum token threshold or separate write surcharge; real hit rates vary with traffic continuity.",
  },
  "MiniMaxAI/MiniMax-M3.1-Flash": {
    modelId: "MiniMaxAI/MiniMax-M3.1-Flash",
    minPrefixTokens: null,
    cacheWriteMultiplier: 1.0,
    cachingMode: "automatic",
    conditionSummary:
      "Best-effort automatic shared caching with no published minimum token threshold or separate write surcharge; real hit rates vary with traffic continuity.",
  },
};

export interface WorkloadCachingOptimization {
  workloadId: string;
  workloadIndex: number;
  selectedProvider: Provider;
  selectedModelId: string;
  selectedModelDisplayName: string;
  switchedFromModelSwitching: boolean;
  repeatedPrefixPercentage: number;
  repeatedPrefixTokensPerRequest: number;
  minPrefixTokens: number | null;
  cacheWriteMultiplier: number;
  assumedCacheHitRate: number;
  cachedInputRatePerMillion: number | null;
  standardInputRatePerMillion: number | null;
  totalMonthlyInputTokens: number;
  eligibleRepeatedInputTokens: number;
  estimatedCachedInputTokens: number;
  cacheWriteTokens: number;
  regularInputTokens: number;
  baselineMonthlyCost: number | null;
  postSwitchMonthlyCost: number | null;
  modelSwitchingSavings: number;
  originalInputCost: number | null;
  optimizedInputCost: number | null;
  outputCost: number | null;
  finalMonthlyCost: number | null;
  monthlyCachingSavings: number;
  annualCachingSavings: number;
  isCachingApplied: boolean;
  reasonOrCondition: string;
}

export interface CombinedOptimizationSummary {
  recommendations: CombinedRecommendationsSummary;
  workloads: WorkloadCachingOptimization[];
  baselineMonthlyCost: number;
  baselineYearlyCost: number;
  postModelSwitchMonthlyCost: number;
  finalOptimizedMonthlyCost: number;
  finalOptimizedYearlyCost: number;
  modelSwitchingMonthlySavings: number;
  modelSwitchingAnnualSavings: number;
  promptCachingMonthlySavings: number;
  promptCachingAnnualSavings: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPercentage: number;
  totalMonthlyInputTokens: number;
  totalEligibleRepeatedInputTokens: number;
  totalEstimatedCachedInputTokens: number;
  totalRegularInputTokens: number;
  totalOriginalInputCost: number;
  totalOptimizedInputCost: number;
  cachedWorkloadCount: number;
  pricedCount: number;
  unavailableCount: number;
}

function resolveSelectedModelPricing(
  workload: WorkloadResult,
  recommendation: WorkloadRecommendation,
): {
  pricing: ModelPricingEntry | undefined;
  switched: boolean;
  originalInputCost: number | null;
  outputCost: number | null;
  postSwitchMonthlyCost: number | null;
} {
  if (
    recommendation.hasCheaperAlternative &&
    recommendation.recommendedAlternative
  ) {
    const rec = recommendation.recommendedAlternative;
    return {
      pricing: findModelPricing(rec.provider, rec.modelId),
      switched: true,
      originalInputCost: rec.estimatedInputCost,
      outputCost: rec.estimatedOutputCost,
      postSwitchMonthlyCost: rec.estimatedMonthlyCost,
    };
  }

  return {
    pricing: findModelPricing(workload.provider, workload.modelId),
    switched: false,
    originalInputCost: workload.costs?.inputCost ?? null,
    outputCost: workload.costs?.outputCost ?? null,
    postSwitchMonthlyCost: workload.costs?.monthlyCost ?? null,
  };
}

function buildLongContextAddendum(
  pricing: ModelPricingEntry,
  inputTokensPerRequest: number,
): string {
  if (pricing.provider === "OpenAI" && inputTokensPerRequest > 272_000) {
    return " Note: requests exceeding 272,000 input tokens are subject to OpenAI's 2x long-context pricing tier.";
  }
  if (
    pricing.modelId === "claude-haiku-5-5" &&
    inputTokensPerRequest > 100_000
  ) {
    return " Note: prompts exceeding 100,000 tokens incur Anthropic's higher >100K Haiku pricing tier ($0.50 input / $0.625 write / $0.05 cached).";
  }
  return "";
}

/**
 * Computes deterministic prompt caching optimization for one workload after
 * applying any cheaper eligible model switch first so savings never double-count.
 */
export function optimizeWorkloadPromptCaching(
  workload: WorkloadResult,
  recommendation: WorkloadRecommendation,
): WorkloadCachingOptimization {
  const selection = resolveSelectedModelPricing(workload, recommendation);
  const selectedPricing = selection.pricing;
  const selectedProvider =
    selectedPricing?.provider ?? recommendation.currentProvider;
  const selectedModelId =
    selectedPricing?.modelId ?? recommendation.currentModelId;
  const selectedModelDisplayName =
    selectedPricing?.displayName ?? recommendation.currentModelDisplayName;

  const totalMonthlyInputTokens = workload.totalInputTokens;
  const repeatedPrefixPercentage = workload.repeatedPrefixPercentage;
  const repeatedPrefixTokensPerRequest =
    workload.inputTokens * (repeatedPrefixPercentage / 100);
  const baselineMonthlyCost = workload.costs?.monthlyCost ?? null;
  const postSwitchMonthlyCost = selection.postSwitchMonthlyCost;
  const modelSwitchingSavings = recommendation.monthlySavings;
  const cachingRule = MODEL_CACHING_RULES[selectedModelId];

  const zeroResult = (
    reason: string,
  ): WorkloadCachingOptimization => ({
    workloadId: workload.id,
    workloadIndex: workload.index,
    selectedProvider,
    selectedModelId,
    selectedModelDisplayName,
    switchedFromModelSwitching: selection.switched,
    repeatedPrefixPercentage,
    repeatedPrefixTokensPerRequest,
    minPrefixTokens: cachingRule?.minPrefixTokens ?? null,
    cacheWriteMultiplier: cachingRule?.cacheWriteMultiplier ?? 1.0,
    assumedCacheHitRate: ASSUMED_CACHE_HIT_RATE,
    cachedInputRatePerMillion: selectedPricing?.cachedInputPerMillion ?? null,
    standardInputRatePerMillion: selectedPricing?.inputPerMillion ?? null,
    totalMonthlyInputTokens,
    eligibleRepeatedInputTokens: 0,
    estimatedCachedInputTokens: 0,
    cacheWriteTokens: 0,
    regularInputTokens: totalMonthlyInputTokens,
    baselineMonthlyCost,
    postSwitchMonthlyCost,
    modelSwitchingSavings,
    originalInputCost: selection.originalInputCost,
    optimizedInputCost: selection.originalInputCost,
    outputCost: selection.outputCost,
    finalMonthlyCost: postSwitchMonthlyCost,
    monthlyCachingSavings: 0,
    annualCachingSavings: 0,
    isCachingApplied: false,
    reasonOrCondition: reason,
  });

  if (
    !selectedPricing ||
    selectedPricing.inputPerMillion === null ||
    selection.originalInputCost === null ||
    selection.outputCost === null ||
    postSwitchMonthlyCost === null
  ) {
    return zeroResult(
      `Verified pricing is unavailable for ${selectedModelDisplayName}, so prompt caching savings cannot be calculated.`,
    );
  }

  if (selectedPricing.cachedInputPerMillion === null || !cachingRule) {
    return zeroResult(
      `${selectedModelDisplayName} (${selectedProvider}) does not have official cached input pricing support.`,
    );
  }

  if (repeatedPrefixPercentage <= 0) {
    return zeroResult(
      "Repeated Prefix Percentage is 0%, so no input tokens are eligible for prompt caching.",
    );
  }

  if (totalMonthlyInputTokens <= 0 || workload.monthlyRequests <= 0) {
    return zeroResult(
      "Monthly input token volume is 0, so no prompt caching savings apply.",
    );
  }

  if (
    cachingRule.minPrefixTokens !== null &&
    repeatedPrefixTokensPerRequest < cachingRule.minPrefixTokens
  ) {
    const formattedPrefix = Math.round(
      repeatedPrefixTokensPerRequest,
    ).toLocaleString();
    return zeroResult(
      `Repeated prefix length (~${formattedPrefix} tokens/request) is below ${selectedModelDisplayName}'s ${cachingRule.minPrefixTokens.toLocaleString()}-token minimum cacheable prefix requirement.`,
    );
  }

  const eligibleRepeatedInputTokens =
    totalMonthlyInputTokens * (repeatedPrefixPercentage / 100);
  const estimatedCachedInputTokens =
    eligibleRepeatedInputTokens * ASSUMED_CACHE_HIT_RATE;
  const cacheWriteTokens =
    eligibleRepeatedInputTokens - estimatedCachedInputTokens;
  const nonRepeatedInputTokens =
    totalMonthlyInputTokens - eligibleRepeatedInputTokens;
  const regularInputTokens = totalMonthlyInputTokens - estimatedCachedInputTokens;

  const standardInputRate = selectedPricing.inputPerMillion;
  const cachedInputRate = selectedPricing.cachedInputPerMillion;
  const writeRate = standardInputRate * cachingRule.cacheWriteMultiplier;

  const nonRepeatedCost =
    (nonRepeatedInputTokens / 1_000_000) * standardInputRate;
  const cacheWriteCost = (cacheWriteTokens / 1_000_000) * writeRate;
  const cacheReadCost =
    (estimatedCachedInputTokens / 1_000_000) * cachedInputRate;
  const candidateOptimizedInputCost =
    nonRepeatedCost + cacheWriteCost + cacheReadCost;

  const monthlyCachingSavings =
    selection.originalInputCost - candidateOptimizedInputCost;

  if (monthlyCachingSavings <= SAVINGS_EPSILON) {
    return zeroResult(
      `Prompt caching yields $0.00 savings for ${selectedModelDisplayName} because cache write charges (${cachingRule.cacheWriteMultiplier}x) offset the cached-read discount at an 80% assumed hit rate.`,
    );
  }

  const annualCachingSavings = monthlyCachingSavings * 12;
  const finalMonthlyCost = candidateOptimizedInputCost + selection.outputCost;
  const longContextAddendum = buildLongContextAddendum(
    selectedPricing,
    workload.inputTokens,
  );

  return {
    workloadId: workload.id,
    workloadIndex: workload.index,
    selectedProvider,
    selectedModelId,
    selectedModelDisplayName,
    switchedFromModelSwitching: selection.switched,
    repeatedPrefixPercentage,
    repeatedPrefixTokensPerRequest,
    minPrefixTokens: cachingRule.minPrefixTokens,
    cacheWriteMultiplier: cachingRule.cacheWriteMultiplier,
    assumedCacheHitRate: ASSUMED_CACHE_HIT_RATE,
    cachedInputRatePerMillion: cachedInputRate,
    standardInputRatePerMillion: standardInputRate,
    totalMonthlyInputTokens,
    eligibleRepeatedInputTokens,
    estimatedCachedInputTokens,
    cacheWriteTokens,
    regularInputTokens,
    baselineMonthlyCost,
    postSwitchMonthlyCost,
    modelSwitchingSavings,
    originalInputCost: selection.originalInputCost,
    optimizedInputCost: candidateOptimizedInputCost,
    outputCost: selection.outputCost,
    finalMonthlyCost,
    monthlyCachingSavings,
    annualCachingSavings,
    isCachingApplied: true,
    reasonOrCondition: `${cachingRule.conditionSummary}${longContextAddendum}`,
  };
}

/**
 * Combines model-switching recommendations and prompt caching optimizations
 * sequentially across all evaluated workloads without double-counting savings.
 */
export function computeCombinedOptimization(
  results: CombinedResults,
  existingRecommendations?: CombinedRecommendationsSummary,
): CombinedOptimizationSummary {
  const recommendations =
    existingRecommendations ?? computeCombinedRecommendations(results);

  const cachingWorkloads = results.workloads.map((workload, idx) =>
    optimizeWorkloadPromptCaching(workload, recommendations.workloads[idx]),
  );

  let baselineMonthlyCost = 0;
  let postModelSwitchMonthlyCost = 0;
  let finalOptimizedMonthlyCost = 0;
  let modelSwitchingMonthlySavings = 0;
  let promptCachingMonthlySavings = 0;
  let totalMonthlyInputTokens = 0;
  let totalEligibleRepeatedInputTokens = 0;
  let totalEstimatedCachedInputTokens = 0;
  let totalRegularInputTokens = 0;
  let totalOriginalInputCost = 0;
  let totalOptimizedInputCost = 0;
  let cachedWorkloadCount = 0;
  let pricedCount = 0;
  let unavailableCount = 0;

  for (const item of cachingWorkloads) {
    totalMonthlyInputTokens += item.totalMonthlyInputTokens;

    if (
      item.baselineMonthlyCost === null ||
      item.postSwitchMonthlyCost === null ||
      item.finalMonthlyCost === null ||
      item.originalInputCost === null ||
      item.optimizedInputCost === null
    ) {
      unavailableCount += 1;
      continue;
    }

    pricedCount += 1;
    baselineMonthlyCost += item.baselineMonthlyCost;
    postModelSwitchMonthlyCost += item.postSwitchMonthlyCost;
    finalOptimizedMonthlyCost += item.finalMonthlyCost;
    modelSwitchingMonthlySavings += item.modelSwitchingSavings;
    promptCachingMonthlySavings += item.monthlyCachingSavings;
    totalEligibleRepeatedInputTokens += item.eligibleRepeatedInputTokens;
    totalEstimatedCachedInputTokens += item.estimatedCachedInputTokens;
    totalRegularInputTokens += item.regularInputTokens;
    totalOriginalInputCost += item.originalInputCost;
    totalOptimizedInputCost += item.optimizedInputCost;

    if (item.isCachingApplied) {
      cachedWorkloadCount += 1;
    }
  }

  const baselineYearlyCost = baselineMonthlyCost * 12;
  const finalOptimizedYearlyCost = finalOptimizedMonthlyCost * 12;
  const modelSwitchingAnnualSavings = modelSwitchingMonthlySavings * 12;
  const promptCachingAnnualSavings = promptCachingMonthlySavings * 12;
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
    recommendations,
    workloads: cachingWorkloads,
    baselineMonthlyCost,
    baselineYearlyCost,
    postModelSwitchMonthlyCost,
    finalOptimizedMonthlyCost,
    finalOptimizedYearlyCost,
    modelSwitchingMonthlySavings,
    modelSwitchingAnnualSavings,
    promptCachingMonthlySavings,
    promptCachingAnnualSavings,
    totalMonthlySavings,
    totalAnnualSavings,
    totalSavingsPercentage,
    totalMonthlyInputTokens,
    totalEligibleRepeatedInputTokens,
    totalEstimatedCachedInputTokens,
    totalRegularInputTokens,
    totalOriginalInputCost,
    totalOptimizedInputCost,
    cachedWorkloadCount,
    pricedCount,
    unavailableCount,
  };
}
