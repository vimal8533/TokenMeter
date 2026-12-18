import { z } from "zod";
import {
  MODEL_CATALOG,
  PROVIDERS,
  getDefaultModelId,
  type ModelPricingEntry,
  type Provider,
} from "@/data/pricing";
import {
  EMPTY_ERRORS,
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  WORKLOAD_FIELD_KEYS,
  normalizeNumericInput,
  type WorkloadFieldKey,
  type WorkloadInput,
} from "@/lib/calculator";

import {
  MAX_DESCRIPTION_LENGTH,
  MAX_EXTRACTED_WORKLOADS,
} from "@/lib/constants";

export { MAX_DESCRIPTION_LENGTH, MAX_EXTRACTED_WORKLOADS };

export const ExtractRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, "Please enter a workload description.")
    .max(
      MAX_DESCRIPTION_LENGTH,
      `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`,
    ),
});

export const ExtractedWorkloadItemSchema = z.object({
  provider: z.enum(PROVIDERS).nullable(),
  requestedModelName: z.string().nullable(),
  modelId: z.string().nullable(),
  monthlyRequests: z.number().finite().nonnegative().nullable(),
  inputTokensPerRequest: z.number().finite().nonnegative().nullable(),
  outputTokensPerRequest: z.number().finite().nonnegative().nullable(),
  taskType: z.enum(TASK_TYPES).nullable(),
  qualityRequirement: z.enum(QUALITY_REQUIREMENTS).nullable(),
  repeatedPrefixPercentage: z.number().finite().min(0).max(100).nullable(),
  batchEligiblePercentage: z.number().finite().min(0).max(100).nullable(),
  inferredFields: z.array(z.enum(WORKLOAD_FIELD_KEYS)).default([]),
});

export const ExtractedWorkloadsPayloadSchema = z.object({
  workloads: z
    .array(ExtractedWorkloadItemSchema)
    .min(1)
    .max(MAX_EXTRACTED_WORKLOADS),
});

export type ExtractedWorkloadItem = z.infer<typeof ExtractedWorkloadItemSchema>;
export type ExtractedWorkloadsPayload = z.infer<
  typeof ExtractedWorkloadsPayloadSchema
>;

function normalizeModelToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "");
}

/**
 * Matches a model name or ID strictly against the verified MODEL_CATALOG.
 */
export function matchCatalogModel(
  candidate: string | null | undefined,
  preferredProvider: Provider | null,
): ModelPricingEntry | undefined {
  if (!candidate || candidate.trim() === "") {
    return undefined;
  }

  const normalized = normalizeModelToken(candidate);
  if (!normalized) {
    return undefined;
  }

  const matches = MODEL_CATALOG.filter(
    (entry) =>
      normalizeModelToken(entry.modelId) === normalized ||
      normalizeModelToken(entry.displayName) === normalized,
  );

  if (matches.length === 0) {
    return undefined;
  }

  if (preferredProvider) {
    const scoped = matches.find(
      (entry) => entry.provider === preferredProvider,
    );
    if (scoped) {
      return scoped;
    }
  }

  return matches[0];
}

/**
 * Builds the system instruction for Gemini using the live supported model catalog.
 */
export function buildExtractionSystemInstruction(): string {
  const catalogLines = MODEL_CATALOG.map(
    (m) =>
      `- ${m.provider} | modelId: "${m.modelId}" | ${m.displayName} (${m.category})`,
  ).join("\n");

  return [
    "You extract structured LLM API workload configurations from plain-English user descriptions.",
    "Return ONLY JSON matching the requested schema.",
    "",
    "Rules:",
    "1. Support multiple workloads if the description mentions separate AI use cases, pipelines, or endpoints.",
    "2. Never invent critical numerical values (monthlyRequests, inputTokensPerRequest, outputTokensPerRequest). Return null if not explicitly stated or clearly derivable from stated counts (e.g., daily requests * 30 is allowed only if clearly stated as daily, and must be marked inferred).",
    "3. When the user explicitly mentions an AI model name or ID (even if retired, deprecated, or unsupported), preserve that exact name in requestedModelName. Otherwise set requestedModelName to null.",
    "4. Set modelId ONLY to an exact matching modelId from the catalog below. If the user's requested model is not in the catalog, set modelId to null—never substitute a different model.",
    "5. Use ONLY exact provider names from the allowed list. If no provider is stated or implied, return null.",
    "6. If you infer a field from context rather than an explicit statement (such as taskType from 'customer support', or qualityRequirement from 'low latency / budget'), include that field key in inferredFields.",
    "7. Do not include a field key in inferredFields when its value is null.",
    "8. Do not compute or return any pricing or dollar cost values.",
    "",
    `Allowed providers: ${PROVIDERS.join(", ")}`,
    `Allowed taskType values: ${TASK_TYPES.join(", ")}`,
    `Allowed qualityRequirement values: ${QUALITY_REQUIREMENTS.join(", ")}`,
    "",
    "Supported model catalog:",
    catalogLines,
  ].join("\n");
}

/**
 * Converts validated AI extraction output into calculator WorkloadInput objects without inventing missing numeric fields or replacing unavailable requested models.
 */
export function toCalculatorWorkloads(
  payload: ExtractedWorkloadsPayload,
  startingId = 1,
): WorkloadInput[] {
  return payload.workloads.map((item, idx) => {
    const id = String(startingId + idx);
    const missingFields: WorkloadFieldKey[] = [];
    const rawInferred = new Set<WorkloadFieldKey>(item.inferredFields);
    const aiInferredFields: WorkloadFieldKey[] = [];

    const requestedName = item.requestedModelName?.trim() || null;

    // Match against the verified catalog without silently substituting an unavailable requested model.
    const matchedFromRequest = requestedName
      ? matchCatalogModel(requestedName, item.provider)
      : undefined;
    const matchedFromModelId = !requestedName
      ? matchCatalogModel(item.modelId, item.provider)
      : undefined;
    const matchedCatalogEntry = matchedFromRequest ?? matchedFromModelId;

    const hasExplicitUnavailableModel =
      requestedName !== null && !matchedFromRequest;

    const provider =
      matchedCatalogEntry?.provider ?? item.provider ?? PROVIDERS[0];
    if (!matchedCatalogEntry && item.provider === null) {
      missingFields.push("provider");
    } else if (rawInferred.has("provider")) {
      aiInferredFields.push("provider");
    }

    let model = "";
    let unavailableRequestedModel: string | undefined;

    if (hasExplicitUnavailableModel && requestedName) {
      model = "";
      unavailableRequestedModel = requestedName;
      missingFields.push("model");
    } else if (matchedCatalogEntry) {
      model = matchedCatalogEntry.modelId;
      if (rawInferred.has("model")) {
        aiInferredFields.push("model");
      }
    } else {
      model = getDefaultModelId(provider);
      missingFields.push("model");
    }

    let monthlyRequests = "";
    if (item.monthlyRequests !== null) {
      monthlyRequests = normalizeNumericInput(
        String(Math.round(item.monthlyRequests)),
      );
      if (rawInferred.has("monthlyRequests")) {
        aiInferredFields.push("monthlyRequests");
      }
    } else {
      missingFields.push("monthlyRequests");
    }

    let inputTokens = "";
    if (item.inputTokensPerRequest !== null) {
      inputTokens = normalizeNumericInput(
        String(Math.round(item.inputTokensPerRequest)),
      );
      if (rawInferred.has("inputTokens")) {
        aiInferredFields.push("inputTokens");
      }
    } else {
      missingFields.push("inputTokens");
    }

    let outputTokens = "";
    if (item.outputTokensPerRequest !== null) {
      outputTokens = normalizeNumericInput(
        String(Math.round(item.outputTokensPerRequest)),
      );
      if (rawInferred.has("outputTokens")) {
        aiInferredFields.push("outputTokens");
      }
    } else {
      missingFields.push("outputTokens");
    }

    const taskType = item.taskType ?? TASK_TYPES[0];
    if (item.taskType === null) {
      missingFields.push("taskType");
    } else if (rawInferred.has("taskType")) {
      aiInferredFields.push("taskType");
    }

    const qualityRequirement =
      item.qualityRequirement ?? QUALITY_REQUIREMENTS[0];
    if (item.qualityRequirement === null) {
      missingFields.push("qualityRequirement");
    } else if (rawInferred.has("qualityRequirement")) {
      aiInferredFields.push("qualityRequirement");
    }

    let repeatedPrefixPercentage = "0";
    if (item.repeatedPrefixPercentage !== null) {
      repeatedPrefixPercentage = normalizeNumericInput(
        String(Math.round(item.repeatedPrefixPercentage)),
      );
      if (rawInferred.has("repeatedPrefixPercentage")) {
        aiInferredFields.push("repeatedPrefixPercentage");
      }
    } else {
      missingFields.push("repeatedPrefixPercentage");
    }

    let batchEligiblePercentage = "0";
    if (item.batchEligiblePercentage !== null) {
      batchEligiblePercentage = normalizeNumericInput(
        String(Math.round(item.batchEligiblePercentage)),
      );
      if (rawInferred.has("batchEligiblePercentage")) {
        aiInferredFields.push("batchEligiblePercentage");
      }
    } else {
      missingFields.push("batchEligiblePercentage");
    }

    return {
      id,
      provider,
      model,
      monthlyRequests,
      inputTokens,
      outputTokens,
      taskType,
      qualityRequirement,
      repeatedPrefixPercentage,
      batchEligiblePercentage,
      errors: { ...EMPTY_ERRORS },
      ...(unavailableRequestedModel ? { unavailableRequestedModel } : {}),
      aiInferredFields,
      missingFields,
    };
  });
}
