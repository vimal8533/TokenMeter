import {
  PROVIDERS,
  findModelPricing,
  getDefaultModelId,
  type ModelCategory,
  type Provider,
} from "@/data/pricing";

export { PROVIDERS, type Provider };

export const TASK_TYPES = [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code Generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
] as const;

export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = [
  "Must stay frontier",
  "Good enough is fine",
  "Cheapest that works",
] as const;

export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export const WORKLOAD_FIELD_KEYS = [
  "provider",
  "model",
  "monthlyRequests",
  "inputTokens",
  "outputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixPercentage",
  "batchEligiblePercentage",
] as const;

export type WorkloadFieldKey = (typeof WORKLOAD_FIELD_KEYS)[number];

export interface WorkloadErrors {
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  repeatedPrefixPercentage: string;
  batchEligiblePercentage: string;
}

export interface WorkloadInput {
  id: string;
  name?: string;
  provider: Provider;
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPercentage: string;
  batchEligiblePercentage: string;
  errors: WorkloadErrors;
  unavailableRequestedModel?: string;
  aiInferredFields?: WorkloadFieldKey[];
  missingFields?: WorkloadFieldKey[];
}

export interface WorkloadResult {
  id: string;
  index: number;
  name: string;
  provider: Provider;
  modelId: string;
  modelDisplayName: string;
  category: ModelCategory;
  inputRatePerMillion: number | null;
  outputRatePerMillion: number | null;
  cachedInputRatePerMillion: number | null;
  batchInputRatePerMillion: number | null;
  batchOutputRatePerMillion: number | null;
  conditionalPricingNote?: string;
  monthlyRequests: number;
  inputTokens: number;
  outputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  costs: {
    inputCost: number;
    outputCost: number;
    monthlyCost: number;
    yearlyCost: number;
  } | null;
  pricingMessage?: string;
}

export interface CombinedResults {
  workloads: WorkloadResult[];
  totalInputTokens: number;
  totalOutputTokens: number;
  combinedInputCost: number;
  combinedOutputCost: number;
  combinedMonthlyCost: number;
  combinedYearlyCost: number;
  pricedCount: number;
  unavailableCount: number;
}

export const EMPTY_ERRORS: WorkloadErrors = {
  model: "",
  monthlyRequests: "",
  inputTokens: "",
  outputTokens: "",
  repeatedPrefixPercentage: "",
  batchEligiblePercentage: "",
};

/**
 * Creates a fresh workload object using the first provider and its default model ID.
 */
export function createDefaultWorkload(id: string): WorkloadInput {
  const defaultProvider = PROVIDERS[0];
  return {
    id,
    name: `Workload ${id}`,
    provider: defaultProvider,
    model: getDefaultModelId(defaultProvider),
    monthlyRequests: "",
    inputTokens: "",
    outputTokens: "",
    taskType: TASK_TYPES[0],
    qualityRequirement: QUALITY_REQUIREMENTS[0],
    repeatedPrefixPercentage: "0",
    batchEligiblePercentage: "0",
    errors: { ...EMPTY_ERRORS },
  };
}

export function normalizeNumericInput(value: string): string {
  if (value === "") {
    return "";
  }

  return value.replace(/^(-?)0+(?=\d)/, "$1");
}

export function parseNonNegativeNumber(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return null;
  }

  return parsed;
}

export function parsePercentage(value: string): number | null {
  const parsed = parseNonNegativeNumber(value);
  if (parsed === null || parsed > 100) {
    return null;
  }

  return parsed;
}

const USD_FORMATTER_2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const USD_FORMATTER_4 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 4,
});

const USD_FORMATTER_6 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

/**
 * Formats USD consistently across all sections: retains full precision internally,
 * uses 2 decimal places for amounts >= $0.01, extends precision for sub-cent
 * nonzero values, and never displays negative zero.
 */
export function formatUsd(amount: number): string {
  if (!Number.isFinite(amount) || Math.abs(amount) < 1e-9) {
    return "$0.00";
  }

  const absAmount = Math.abs(amount);
  let fractionDigits = 2;
  let formatter = USD_FORMATTER_2;
  if (absAmount < 0.0001) {
    fractionDigits = 6;
    formatter = USD_FORMATTER_6;
  } else if (absAmount < 0.01) {
    fractionDigits = 4;
    formatter = USD_FORMATTER_4;
  }

  const rounded = Number(amount.toFixed(fractionDigits));
  if (!Number.isFinite(rounded) || rounded === 0 || Object.is(rounded, -0)) {
    return "$0.00";
  }

  return formatter.format(amount);
}

/**
 * Validates one workload's numeric fields and computes individual token and USD costs.
 */
export function validateAndCalculateWorkload(
  workload: WorkloadInput,
  index: number,
): { errors: WorkloadErrors; result: WorkloadResult | null } {
  const requests = parseNonNegativeNumber(workload.monthlyRequests);
  const inputPerRequest = parseNonNegativeNumber(workload.inputTokens);
  const outputPerRequest = parseNonNegativeNumber(workload.outputTokens);
  const prefixPercent = parsePercentage(workload.repeatedPrefixPercentage);
  const batchPercent = parsePercentage(workload.batchEligiblePercentage);

  const pricing = workload.model
    ? findModelPricing(workload.provider, workload.model)
    : undefined;

  const modelError = !pricing
    ? workload.unavailableRequestedModel
      ? `Requested model "${workload.unavailableRequestedModel}" is unavailable. Please select a supported model manually.`
      : "Please select a supported model."
    : "";

  const errors: WorkloadErrors = {
    model: modelError,
    monthlyRequests:
      requests === null
        ? "Enter a valid non-negative number of monthly requests."
        : "",
    inputTokens:
      inputPerRequest === null
        ? "Enter a valid non-negative number of input tokens."
        : "",
    outputTokens:
      outputPerRequest === null
        ? "Enter a valid non-negative number of output tokens."
        : "",
    repeatedPrefixPercentage:
      prefixPercent === null
        ? "Repeated Prefix Percentage must be between 0 and 100."
        : "",
    batchEligiblePercentage:
      batchPercent === null
        ? "Batch Eligible Percentage must be between 0 and 100."
        : "",
  };

  if (
    !pricing ||
    requests === null ||
    inputPerRequest === null ||
    outputPerRequest === null ||
    prefixPercent === null ||
    batchPercent === null
  ) {
    return { errors, result: null };
  }

  const totalInputTokens = requests * inputPerRequest;
  const totalOutputTokens = requests * outputPerRequest;
  const resolvedName =
    workload.name && workload.name.trim() !== ""
      ? workload.name.trim()
      : `Workload ${index + 1}`;

  if (
    pricing &&
    pricing.inputPerMillion !== null &&
    pricing.outputPerMillion !== null
  ) {
    const inputCost = (totalInputTokens / 1_000_000) * pricing.inputPerMillion;
    const outputCost =
      (totalOutputTokens / 1_000_000) * pricing.outputPerMillion;
    const monthlyCost = inputCost + outputCost;
    const yearlyCost = monthlyCost * 12;

    return {
      errors,
      result: {
        id: workload.id,
        index,
        name: resolvedName,
        provider: workload.provider,
        modelId: pricing.modelId,
        modelDisplayName: pricing.displayName,
        category: pricing.category,
        inputRatePerMillion: pricing.inputPerMillion,
        outputRatePerMillion: pricing.outputPerMillion,
        cachedInputRatePerMillion: pricing.cachedInputPerMillion,
        batchInputRatePerMillion: pricing.batchInputPerMillion,
        batchOutputRatePerMillion: pricing.batchOutputPerMillion,
        conditionalPricingNote: pricing.conditionalPricingNote,
        monthlyRequests: requests,
        inputTokens: inputPerRequest,
        outputTokens: outputPerRequest,
        taskType: workload.taskType,
        qualityRequirement: workload.qualityRequirement,
        repeatedPrefixPercentage: prefixPercent,
        batchEligiblePercentage: batchPercent,
        totalInputTokens,
        totalOutputTokens,
        costs: {
          inputCost,
          outputCost,
          monthlyCost,
          yearlyCost,
        },
      },
    };
  }

  return {
    errors,
    result: {
      id: workload.id,
      index,
      name: resolvedName,
      provider: workload.provider,
      modelId: pricing?.modelId ?? workload.model,
      modelDisplayName: pricing?.displayName ?? workload.model,
      category: pricing?.category ?? "mid-range",
      inputRatePerMillion: null,
      outputRatePerMillion: null,
      cachedInputRatePerMillion: pricing?.cachedInputPerMillion ?? null,
      batchInputRatePerMillion: pricing?.batchInputPerMillion ?? null,
      batchOutputRatePerMillion: pricing?.batchOutputPerMillion ?? null,
      conditionalPricingNote: pricing?.conditionalPricingNote,
      monthlyRequests: requests,
      inputTokens: inputPerRequest,
      outputTokens: outputPerRequest,
      taskType: workload.taskType,
      qualityRequirement: workload.qualityRequirement,
      repeatedPrefixPercentage: prefixPercent,
      batchEligiblePercentage: batchPercent,
      totalInputTokens,
      totalOutputTokens,
      costs: null,
      pricingMessage:
        pricing?.unavailableReason ??
        `Official pricing is currently unavailable for ${workload.model}.`,
    },
  };
}

/**
 * Aggregates individual workload results into combined token and USD cost totals.
 */
export function combineWorkloadResults(
  results: WorkloadResult[],
): CombinedResults {
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let combinedInputCost = 0;
  let combinedOutputCost = 0;
  let pricedCount = 0;
  let unavailableCount = 0;

  for (const item of results) {
    totalInputTokens += item.totalInputTokens;
    totalOutputTokens += item.totalOutputTokens;

    if (item.costs) {
      combinedInputCost += item.costs.inputCost;
      combinedOutputCost += item.costs.outputCost;
      pricedCount += 1;
    } else {
      unavailableCount += 1;
    }
  }

  const combinedMonthlyCost = combinedInputCost + combinedOutputCost;
  const combinedYearlyCost = combinedMonthlyCost * 12;

  return {
    workloads: results,
    totalInputTokens,
    totalOutputTokens,
    combinedInputCost,
    combinedOutputCost,
    combinedMonthlyCost,
    combinedYearlyCost,
    pricedCount,
    unavailableCount,
  };
}
