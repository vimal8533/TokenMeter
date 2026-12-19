import {
  MODEL_CATALOG,
  type ModelPricingEntry,
} from "@/data/pricing";
import type { QualityRequirement, TaskType } from "@/lib/calculator";

export const QUALITY_TIERS = ["Basic", "Good", "Frontier"] as const;

export type ModelQualityTier = (typeof QUALITY_TIERS)[number];

export const QUALITY_TIER_RANK: Record<ModelQualityTier, number> = {
  Basic: 1,
  Good: 2,
  Frontier: 3,
};

export const MINIMUM_TIER_BY_REQUIREMENT: Record<
  QualityRequirement,
  ModelQualityTier
> = {
  "Must stay frontier": "Frontier",
  "Good enough is fine": "Good",
  "Cheapest that works": "Basic",
};

export interface ModelCapabilities {
  contextWindowTokens: number;
  supportsToolCalling: boolean;
  supportsStructuredOutput: boolean;
  supportsReasoning: boolean;
}

export interface TaskCapabilityRequirement {
  minContextTokens: number;
  requiresToolCalling: boolean;
  requiresStructuredOutput: boolean;
  requiresReasoning: boolean;
}

export interface ModelQualityProfile {
  modelId: string;
  capabilities: ModelCapabilities;
  taskTiers: Record<TaskType, ModelQualityTier>;
  evidenceSummary: string;
}

export interface EligibleModelsQuery {
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  excludeModelId?: string;
  minRequiredContextTokens?: number;
}

export interface EligibleModelCandidate {
  pricing: ModelPricingEntry;
  profile: ModelQualityProfile;
  taskQualityTier: ModelQualityTier;
  minimumRequiredTier: ModelQualityTier;
}

export const TASK_CAPABILITY_REQUIREMENTS: Record<
  TaskType,
  TaskCapabilityRequirement
> = {
  Chat: {
    minContextTokens: 32_000,
    requiresToolCalling: false,
    requiresStructuredOutput: false,
    requiresReasoning: false,
  },
  "Classification / Extraction": {
    minContextTokens: 32_000,
    requiresToolCalling: false,
    requiresStructuredOutput: true,
    requiresReasoning: false,
  },
  Summarisation: {
    minContextTokens: 128_000,
    requiresToolCalling: false,
    requiresStructuredOutput: false,
    requiresReasoning: false,
  },
  "Code Generation": {
    minContextTokens: 128_000,
    requiresToolCalling: false,
    requiresStructuredOutput: false,
    requiresReasoning: true,
  },
  "RAG / Q&A": {
    minContextTokens: 128_000,
    requiresToolCalling: false,
    requiresStructuredOutput: false,
    requiresReasoning: false,
  },
  "Agentic / Multi-step": {
    minContextTokens: 128_000,
    requiresToolCalling: true,
    requiresStructuredOutput: true,
    requiresReasoning: true,
  },
};

/**
 * Deterministic task-specific quality profiles for every model in MODEL_CATALOG.
 * Kept separate from provider pricing tiers: flagship pricing does not imply
 * superior suitability for every task.
 */
export const MODEL_QUALITY_PROFILES: Record<string, ModelQualityProfile> = {
  // OpenAI
  "gpt-6.3-astra": {
    modelId: "gpt-6.3-astra",
    capabilities: {
      contextWindowTokens: 1_050_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Frontier",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Frontier",
    },
    evidenceSummary:
      "OpenAI flagship reasoning model (1.05M context, 128K output, tool/computer use) targeting complex coding and long-horizon tasks.",
  },
  "gpt-6.2-sol": {
    modelId: "gpt-6.2-sol",
    capabilities: {
      contextWindowTokens: 1_050_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Good",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Good",
    },
    evidenceSummary:
      "OpenAI everyday workhorse (1.05M context, configurable reasoning, full tool support) suited for production Q&A, synthesis, and standard coding.",
  },
  "gpt-6-luna": {
    modelId: "gpt-6-luna",
    capabilities: {
      contextWindowTokens: 1_050_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Basic",
      "RAG / Q&A": "Good",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "OpenAI high-efficiency model (1.05M context, tool calling) designed for focused, high-volume workloads.",
  },

  // Anthropic
  "claude-opus-5-5": {
    modelId: "claude-opus-5-5",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Frontier",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Frontier",
    },
    evidenceSummary:
      "Anthropic flagship for long-running agentic coding and knowledge work (89.9% SWE-bench Pro, 1M context, adaptive thinking).",
  },
  "claude-sonnet-5-5": {
    modelId: "claude-sonnet-5-5",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Good",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Good",
    },
    evidenceSummary:
      "Anthropic speed-and-intelligence tier (1M context, adaptive thinking, tool use) suited for daily chat, RAG, and coding.",
  },
  "claude-haiku-5-5": {
    modelId: "claude-haiku-5-5",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Basic",
      "RAG / Q&A": "Good",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Anthropic high-speed model explicitly positioned for classification, extraction, and routing (1M context, adaptive thinking).",
  },

  // Google Gemini
  "gemini-4-carbon": {
    modelId: "gemini-4-carbon",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Frontier",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Frontier",
    },
    evidenceSummary:
      "Google strongest reasoning model (1M context, tunable thinking) built for complex software engineering, science, and autonomous agents.",
  },
  "gemini-4-hydrogen": {
    modelId: "gemini-4-hydrogen",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Good",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Good",
    },
    evidenceSummary:
      "Google balanced 1M-context model optimized for speed and efficiency across everyday coding, Q&A, and agentic workflows.",
  },
  "gemini-3.5-flash-lite": {
    modelId: "gemini-3.5-flash-lite",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Google high-throughput cost-efficient model tailored for translation, simple data processing, and lightweight tasks.",
  },

  // Mistral AI
  "mistral-large-4-0": {
    modelId: "mistral-large-4-0",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Good",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Good",
    },
    evidenceSummary:
      "Mistral 1M-context open-weight MoE supporting Document QnA, Structured Outputs, Function Calling, and agentic workflows.",
  },
  "mistral-small-4-0-26-03": {
    modelId: "mistral-small-4-0-26-03",
    capabilities: {
      contextWindowTokens: 256_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Good",
      "RAG / Q&A": "Good",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Mistral 256K unified instruct/reasoning/Devstral model with Structured Outputs, Function Calling, and Document QnA.",
  },
  "ministral-3-14b-25-12": {
    modelId: "ministral-3-14b-25-12",
    capabilities: {
      contextWindowTokens: 256_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Basic",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Compact 14B edge model (256K context, Structured Outputs, Function Calling) suitable for classification, extraction, and lightweight chat.",
  },
  "ministral-3-8b-25-12": {
    modelId: "ministral-3-8b-25-12",
    capabilities: {
      contextWindowTokens: 256_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Basic",
      "Classification / Extraction": "Good",
      Summarisation: "Basic",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Compact 8B edge model (256K context, Structured Outputs, Function Calling) suitable for classification, extraction, and basic edge tasks.",
  },
  "ministral-3-3b-25-12": {
    modelId: "ministral-3-3b-25-12",
    capabilities: {
      contextWindowTokens: 256_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Basic",
      "Classification / Extraction": "Good",
      Summarisation: "Basic",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Compact 3B edge model (256K context, Structured Outputs, Function Calling) suitable for simple classification and basic edge tasks.",
  },

  // DeepSeek
  "deepseek-v4-pro": {
    modelId: "deepseek-v4-pro",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Frontier",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Good",
      "RAG / Q&A": "Frontier",
      "Agentic / Multi-step": "Good",
    },
    evidenceSummary:
      "DeepSeek V4 Pro (V4-Pro-0813, 1M context, JSON Output, Tool Calls, thinking mode); official API service and billing confirmed to continue after September 14, 2026.",
  },
  "deepseek-flash": {
    modelId: "deepseek-flash",
    capabilities: {
      contextWindowTokens: 1_000_000,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Good",
      "RAG / Q&A": "Good",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "DeepSeek-V4.1-Flash-1214 (1M context, 384K output, JSON Output, Tool Calls, thinking mode) for high-throughput workloads.",
  },

  // Together AI
  "moonshotai/Kimi-K3.1-Pro": {
    modelId: "moonshotai/Kimi-K3.1-Pro",
    capabilities: {
      contextWindowTokens: 1_048_576,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Frontier",
      Summarisation: "Frontier",
      "Code Generation": "Good",
      "RAG / Q&A": "Good",
      "Agentic / Multi-step": "Good",
    },
    evidenceSummary:
      "Hosted Kimi K3.1 Pro on Together AI (1,048,576 context, Function calling, Structured outputs).",
  },
  "zai-org/GLM-5.3": {
    modelId: "zai-org/GLM-5.3",
    capabilities: {
      contextWindowTokens: 1_048_575,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Good",
      "RAG / Q&A": "Good",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Hosted GLM-5.3 on Together AI (1,048,575 context, Function calling, Structured outputs).",
  },
  "MiniMaxAI/MiniMax-M3.1-Flash": {
    modelId: "MiniMaxAI/MiniMax-M3.1-Flash",
    capabilities: {
      contextWindowTokens: 1_048_576,
      supportsToolCalling: true,
      supportsStructuredOutput: true,
      supportsReasoning: true,
    },
    taskTiers: {
      Chat: "Good",
      "Classification / Extraction": "Good",
      Summarisation: "Good",
      "Code Generation": "Basic",
      "RAG / Q&A": "Basic",
      "Agentic / Multi-step": "Basic",
    },
    evidenceSummary:
      "Hosted MiniMax M3.1 Flash on Together AI (1,048,576 context, Function calling, Structured outputs).",
  },
};

export function getMinimumTierForRequirement(
  requirement: QualityRequirement,
): ModelQualityTier {
  return MINIMUM_TIER_BY_REQUIREMENT[requirement];
}

export function meetsMinimumQualityTier(
  actualTier: ModelQualityTier,
  minimumTier: ModelQualityTier,
): boolean {
  return QUALITY_TIER_RANK[actualTier] >= QUALITY_TIER_RANK[minimumTier];
}

export function getModelQualityProfile(
  modelId: string,
): ModelQualityProfile | undefined {
  return MODEL_QUALITY_PROFILES[modelId];
}

export function getModelTaskTier(
  modelId: string,
  taskType: TaskType,
): ModelQualityTier | undefined {
  return MODEL_QUALITY_PROFILES[modelId]?.taskTiers[taskType];
}

export function supportsTaskCapabilities(
  capabilities: ModelCapabilities,
  taskType: TaskType,
  minRequiredContextTokens = 0,
): boolean {
  const req = TASK_CAPABILITY_REQUIREMENTS[taskType];
  const requiredContext = Math.max(
    req.minContextTokens,
    Math.max(0, minRequiredContextTokens),
  );

  if (capabilities.contextWindowTokens < requiredContext) {
    return false;
  }
  if (req.requiresToolCalling && !capabilities.supportsToolCalling) {
    return false;
  }
  if (req.requiresStructuredOutput && !capabilities.supportsStructuredOutput) {
    return false;
  }
  if (req.requiresReasoning && !capabilities.supportsReasoning) {
    return false;
  }

  return true;
}

/**
 * Deterministically identifies eligible alternative models matching task type,
 * minimum quality requirement, required capabilities, and verified pricing availability.
 */
export function findEligibleAlternativeModels(
  query: EligibleModelsQuery,
): EligibleModelCandidate[] {
  const minimumRequiredTier = getMinimumTierForRequirement(
    query.qualityRequirement,
  );
  const candidates: EligibleModelCandidate[] = [];

  for (const pricing of MODEL_CATALOG) {
    if (query.excludeModelId && pricing.modelId === query.excludeModelId) {
      continue;
    }

    // Require verified input and output pricing.
    if (pricing.inputPerMillion === null || pricing.outputPerMillion === null) {
      continue;
    }

    const profile = MODEL_QUALITY_PROFILES[pricing.modelId];
    if (!profile) {
      continue;
    }

    if (
      !supportsTaskCapabilities(
        profile.capabilities,
        query.taskType,
        query.minRequiredContextTokens,
      )
    ) {
      continue;
    }

    const taskQualityTier = profile.taskTiers[query.taskType];
    if (!meetsMinimumQualityTier(taskQualityTier, minimumRequiredTier)) {
      continue;
    }

    candidates.push({
      pricing,
      profile,
      taskQualityTier,
      minimumRequiredTier,
    });
  }

  return candidates.sort((a, b) => {
    const aRefRate =
      (a.pricing.inputPerMillion ?? 0) + (a.pricing.outputPerMillion ?? 0);
    const bRefRate =
      (b.pricing.inputPerMillion ?? 0) + (b.pricing.outputPerMillion ?? 0);
    if (aRefRate !== bRefRate) {
      return aRefRate - bRefRate;
    }
    return a.pricing.modelId.localeCompare(b.pricing.modelId);
  });
}
