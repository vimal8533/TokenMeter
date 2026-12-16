import {
  findModelPricing,
  type ModelCategory,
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
  QUALITY_TIER_RANK,
  findEligibleAlternativeModels,
  getMinimumTierForRequirement,
  getModelQualityProfile,
  getModelTaskTier,
  supportsTaskCapabilities,
  type EligibleModelCandidate,
  type ModelQualityTier,
} from "@/lib/model-tiers";

const MAX_ALTERNATIVES_PER_WORKLOAD = 3;
const COST_EPSILON = 1e-9;

export interface ModelRecommendationOption {
  rank: number;
  provider: Provider;
  modelId: string;
  modelDisplayName: string;
  category: ModelCategory;
  taskQualityTier: ModelQualityTier;
  minimumRequiredTier: ModelQualityTier;
  inputRatePerMillion: number;
  outputRatePerMillion: number;
  estimatedInputCost: number;
  estimatedOutputCost: number;
  estimatedMonthlyCost: number;
  estimatedYearlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  reason: string;
  tradeOffs: string;
  sourceUrl: string;
  verifiedDate: string;
  isRecommended: boolean;
}

export interface WorkloadRecommendation {
  workloadId: string;
  workloadIndex: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  minimumRequiredTier: ModelQualityTier;
  currentProvider: Provider;
  currentModelId: string;
  currentModelDisplayName: string;
  currentTaskQualityTier: ModelQualityTier | null;
  currentMonthlyCost: number | null;
  currentYearlyCost: number | null;
  optimizedMonthlyCost: number | null;
  optimizedYearlyCost: number | null;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  hasCheaperAlternative: boolean;
  recommendedAlternative: ModelRecommendationOption | null;
  alternatives: ModelRecommendationOption[];
  noAlternativeReason?: string;
}

export interface CombinedRecommendationsSummary {
  workloads: WorkloadRecommendation[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  currentYearlyCost: number;
  optimizedYearlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  pricedCount: number;
  unavailableCount: number;
  optimizedWorkloadCount: number;
}

function formatContextTokens(tokens: number): string {
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000;
    return Number.isInteger(millions)
      ? `${millions}M`
      : `${millions.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}M`;
  }
  return `${Math.round(tokens / 1_000)}K`;
}

export function formatSavingsPercentage(percentage: number): string {
  if (!Number.isFinite(percentage) || percentage <= 0) {
    return "0.0%";
  }
  return `${percentage.toFixed(1)}%`;
}

function buildRecommendationReason(
  workload: WorkloadResult,
  candidate: EligibleModelCandidate,
  estimatedMonthlyCost: number,
  currentMonthlyCost: number,
  savingsPercentage: number,
  rank: number,
): string {
  const rankPrefix =
    rank === 1
      ? "Lowest-cost eligible option"
      : `Lower-cost eligible alternative (#${rank})`;
  const inputRate = candidate.pricing.inputPerMillion ?? 0;
  const outputRate = candidate.pricing.outputPerMillion ?? 0;
  const curInputRate = workload.inputRatePerMillion ?? 0;
  const curOutputRate = workload.outputRatePerMillion ?? 0;

  return (
    `${rankPrefix} rated ${candidate.taskQualityTier} for ${workload.taskType} ` +
    `(meets "${workload.qualityRequirement}" minimum tier: ${candidate.minimumRequiredTier}). ` +
    `Lowers monthly spend from ${formatUsd(currentMonthlyCost)} to ${formatUsd(estimatedMonthlyCost)} ` +
    `(${formatSavingsPercentage(savingsPercentage)} reduction) at ` +
    `$${inputRate}/$${outputRate} per 1M tokens vs $${curInputRate}/$${curOutputRate}.`
  );
}

function buildTradeOffsSummary(
  workload: WorkloadResult,
  candidate: EligibleModelCandidate,
): string {
  const notes: string[] = [];
  const currentTier = getModelTaskTier(workload.modelId, workload.taskType);

  if (currentTier) {
    const currentRank = QUALITY_TIER_RANK[currentTier];
    const candidateRank = QUALITY_TIER_RANK[candidate.taskQualityTier];
    if (candidateRank < currentRank) {
      notes.push(
        `Quality tier shifts from ${currentTier} to ${candidate.taskQualityTier} for ${workload.taskType}; validate accuracy on sample prompts before switching.`,
      );
    } else if (candidateRank > currentRank) {
      notes.push(
        `Provides a higher ${candidate.taskQualityTier} tier (vs ${currentTier}) for ${workload.taskType} at lower cost.`,
      );
    } else {
      notes.push(
        `Matches ${currentTier} tier for ${workload.taskType}; run prompt evals before production cutover.`,
      );
    }
  } else {
    notes.push(
      `Classified as ${candidate.taskQualityTier} for ${workload.taskType}; validate on representative prompts.`,
    );
  }

  const currentProfile = getModelQualityProfile(workload.modelId);
  if (
    currentProfile &&
    candidate.profile.capabilities.contextWindowTokens <
      currentProfile.capabilities.contextWindowTokens
  ) {
    notes.push(
      `Smaller context window (${formatContextTokens(candidate.profile.capabilities.contextWindowTokens)} vs ${formatContextTokens(currentProfile.capabilities.contextWindowTokens)}).`,
    );
  }

  if (candidate.pricing.provider !== workload.provider) {
    notes.push(
      `Cross-provider switch (${workload.provider} to ${candidate.pricing.provider}) requires updating API client integration.`,
    );
  }

  if (candidate.pricing.conditionalPricingNote) {
    notes.push(candidate.pricing.conditionalPricingNote);
  }

  return notes.join(" ");
}

function buildNoAlternativeMessage(
  workload: WorkloadResult,
  minimumRequiredTier: ModelQualityTier,
  eligibleCandidateCount: number,
): string {
  const perRequestTokens = workload.inputTokens + workload.outputTokens;
  const currentProfile = getModelQualityProfile(workload.modelId);

  if (eligibleCandidateCount === 0) {
    if (perRequestTokens > 0 && currentProfile) {
      const anyWithoutContextLimit = findEligibleAlternativeModels({
        taskType: workload.taskType,
        qualityRequirement: workload.qualityRequirement,
        excludeModelId: workload.modelId,
      });
      if (anyWithoutContextLimit.length > 0) {
        return (
          `No suitable cheaper alternative was found because ${perRequestTokens.toLocaleString()} ` +
          `tokens per request exceeds the context limits of cheaper eligible models. ` +
          `Retaining ${workload.modelDisplayName}.`
        );
      }
    }

    return (
      `No suitable cheaper alternative was found: no other verified model satisfies the ` +
      `"${minimumRequiredTier}" tier and capability requirements for ${workload.taskType}. ` +
      `Retaining ${workload.modelDisplayName}.`
    );
  }

  const currentPricing = findModelPricing(workload.provider, workload.modelId);
  const currentTier = getModelTaskTier(workload.modelId, workload.taskType);
  const currentMeetsQuality =
    currentTier !== undefined &&
    QUALITY_TIER_RANK[currentTier] >= QUALITY_TIER_RANK[minimumRequiredTier];
  const currentMeetsCapabilities =
    currentProfile !== undefined &&
    supportsTaskCapabilities(
      currentProfile.capabilities,
      workload.taskType,
      perRequestTokens,
    );

  if (currentPricing && (!currentMeetsQuality || !currentMeetsCapabilities)) {
    return (
      `No suitable cheaper alternative was found that meets the "${minimumRequiredTier}" ` +
      `quality tier and capability limits for ${workload.taskType} below ${workload.modelDisplayName}'s current cost. ` +
      `Retaining ${workload.modelDisplayName}.`
    );
  }

  return (
    `No suitable cheaper alternative was found: ${workload.modelDisplayName} is already ` +
    `the lowest-cost verified option among models meeting the "${minimumRequiredTier}" tier ` +
    `for ${workload.taskType}.`
  );
}

/**
 * Generates deterministic, task-specific model recommendations for a single evaluated workload.
 */
export function recommendModelsForWorkload(
  workload: WorkloadResult,
): WorkloadRecommendation {
  const minimumRequiredTier = getMinimumTierForRequirement(
    workload.qualityRequirement,
  );
  const currentTaskQualityTier =
    getModelTaskTier(workload.modelId, workload.taskType) ?? null;

  if (!workload.costs) {
    return {
      workloadId: workload.id,
      workloadIndex: workload.index,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      minimumRequiredTier,
      currentProvider: workload.provider,
      currentModelId: workload.modelId,
      currentModelDisplayName: workload.modelDisplayName,
      currentTaskQualityTier,
      currentMonthlyCost: null,
      currentYearlyCost: null,
      optimizedMonthlyCost: null,
      optimizedYearlyCost: null,
      monthlySavings: 0,
      annualSavings: 0,
      savingsPercentage: 0,
      hasCheaperAlternative: false,
      recommendedAlternative: null,
      alternatives: [],
      noAlternativeReason:
        "No suitable cheaper alternative could be evaluated because verified pricing is unavailable for the current model.",
    };
  }

  const currentMonthlyCost = workload.costs.monthlyCost;
  const currentYearlyCost = workload.costs.yearlyCost;
  const minRequiredContextTokens = workload.inputTokens + workload.outputTokens;

  const eligibleCandidates = findEligibleAlternativeModels({
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    excludeModelId: workload.modelId,
    minRequiredContextTokens,
  });

  const pricedCheaper = eligibleCandidates
    .map((candidate) => {
      const inputRate = candidate.pricing.inputPerMillion ?? 0;
      const outputRate = candidate.pricing.outputPerMillion ?? 0;
      const estimatedInputCost =
        (workload.totalInputTokens / 1_000_000) * inputRate;
      const estimatedOutputCost =
        (workload.totalOutputTokens / 1_000_000) * outputRate;
      const estimatedMonthlyCost = estimatedInputCost + estimatedOutputCost;
      const monthlySavings = currentMonthlyCost - estimatedMonthlyCost;

      return {
        candidate,
        inputRate,
        outputRate,
        estimatedInputCost,
        estimatedOutputCost,
        estimatedMonthlyCost,
        monthlySavings,
      };
    })
    .filter((item) => item.monthlySavings > COST_EPSILON)
    .sort((a, b) => {
      if (Math.abs(a.estimatedMonthlyCost - b.estimatedMonthlyCost) > COST_EPSILON) {
        return a.estimatedMonthlyCost - b.estimatedMonthlyCost;
      }
      const rankDiff =
        QUALITY_TIER_RANK[b.candidate.taskQualityTier] -
        QUALITY_TIER_RANK[a.candidate.taskQualityTier];
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return a.candidate.pricing.modelId.localeCompare(
        b.candidate.pricing.modelId,
      );
    })
    .slice(0, MAX_ALTERNATIVES_PER_WORKLOAD);

  if (pricedCheaper.length === 0) {
    return {
      workloadId: workload.id,
      workloadIndex: workload.index,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      minimumRequiredTier,
      currentProvider: workload.provider,
      currentModelId: workload.modelId,
      currentModelDisplayName: workload.modelDisplayName,
      currentTaskQualityTier,
      currentMonthlyCost,
      currentYearlyCost,
      optimizedMonthlyCost: currentMonthlyCost,
      optimizedYearlyCost: currentYearlyCost,
      monthlySavings: 0,
      annualSavings: 0,
      savingsPercentage: 0,
      hasCheaperAlternative: false,
      recommendedAlternative: null,
      alternatives: [],
      noAlternativeReason: buildNoAlternativeMessage(
        workload,
        minimumRequiredTier,
        eligibleCandidates.length,
      ),
    };
  }

  const alternatives: ModelRecommendationOption[] = pricedCheaper.map(
    (item, idx) => {
      const rank = idx + 1;
      const estimatedYearlyCost = item.estimatedMonthlyCost * 12;
      const annualSavings = item.monthlySavings * 12;
      const savingsPercentage =
        currentMonthlyCost > 0
          ? (item.monthlySavings / currentMonthlyCost) * 100
          : 0;

      return {
        rank,
        provider: item.candidate.pricing.provider,
        modelId: item.candidate.pricing.modelId,
        modelDisplayName: item.candidate.pricing.displayName,
        category: item.candidate.pricing.category,
        taskQualityTier: item.candidate.taskQualityTier,
        minimumRequiredTier: item.candidate.minimumRequiredTier,
        inputRatePerMillion: item.inputRate,
        outputRatePerMillion: item.outputRate,
        estimatedInputCost: item.estimatedInputCost,
        estimatedOutputCost: item.estimatedOutputCost,
        estimatedMonthlyCost: item.estimatedMonthlyCost,
        estimatedYearlyCost,
        monthlySavings: item.monthlySavings,
        annualSavings,
        savingsPercentage,
        reason: buildRecommendationReason(
          workload,
          item.candidate,
          item.estimatedMonthlyCost,
          currentMonthlyCost,
          savingsPercentage,
          rank,
        ),
        tradeOffs: buildTradeOffsSummary(workload, item.candidate),
        sourceUrl: item.candidate.pricing.sourceUrl,
        verifiedDate: item.candidate.pricing.verifiedDate,
        isRecommended: rank === 1,
      };
    },
  );

  const best = alternatives[0];

  return {
    workloadId: workload.id,
    workloadIndex: workload.index,
    taskType: workload.taskType,
    qualityRequirement: workload.qualityRequirement,
    minimumRequiredTier,
    currentProvider: workload.provider,
    currentModelId: workload.modelId,
    currentModelDisplayName: workload.modelDisplayName,
    currentTaskQualityTier,
    currentMonthlyCost,
    currentYearlyCost,
    optimizedMonthlyCost: best.estimatedMonthlyCost,
    optimizedYearlyCost: best.estimatedYearlyCost,
    monthlySavings: best.monthlySavings,
    annualSavings: best.annualSavings,
    savingsPercentage: best.savingsPercentage,
    hasCheaperAlternative: true,
    recommendedAlternative: best,
    alternatives,
  };
}

/**
 * Computes per-workload model recommendations and combined model-switching savings.
 */
export function computeCombinedRecommendations(
  results: CombinedResults,
): CombinedRecommendationsSummary {
  const workloadRecommendations = results.workloads.map(
    recommendModelsForWorkload,
  );

  let currentMonthlyCost = 0;
  let optimizedMonthlyCost = 0;
  let pricedCount = 0;
  let unavailableCount = 0;
  let optimizedWorkloadCount = 0;

  for (const item of workloadRecommendations) {
    if (
      item.currentMonthlyCost === null ||
      item.optimizedMonthlyCost === null
    ) {
      unavailableCount += 1;
      continue;
    }

    pricedCount += 1;
    currentMonthlyCost += item.currentMonthlyCost;
    optimizedMonthlyCost += item.optimizedMonthlyCost;
    if (item.hasCheaperAlternative) {
      optimizedWorkloadCount += 1;
    }
  }

  const currentYearlyCost = currentMonthlyCost * 12;
  const optimizedYearlyCost = optimizedMonthlyCost * 12;
  const monthlySavings = Math.max(0, currentMonthlyCost - optimizedMonthlyCost);
  const annualSavings = monthlySavings * 12;
  const savingsPercentage =
    currentMonthlyCost > 0 ? (monthlySavings / currentMonthlyCost) * 100 : 0;

  return {
    workloads: workloadRecommendations,
    currentMonthlyCost,
    optimizedMonthlyCost,
    currentYearlyCost,
    optimizedYearlyCost,
    monthlySavings,
    annualSavings,
    savingsPercentage,
    pricedCount,
    unavailableCount,
    optimizedWorkloadCount,
  };
}
