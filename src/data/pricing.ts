export const PROVIDERS = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral AI",
  "DeepSeek",
  "Together AI",
] as const;

export type Provider = (typeof PROVIDERS)[number];

export type ModelCategory = "flagship" | "mid-range" | "small";

export interface ModelPricingEntry {
  provider: Provider;
  modelId: string;
  displayName: string;
  category: ModelCategory;
  inputPerMillion: number | null;
  outputPerMillion: number | null;
  cachedInputPerMillion: number | null;
  batchInputPerMillion: number | null;
  batchOutputPerMillion: number | null;
  sourceUrl: string;
  verifiedDate: string;
  conditionalPricingNote?: string;
  unavailableReason?: string;
}

const VERIFIED_DATE = "2026-12-19";

/**
 * Model catalog and pricing dataset (USD per 1 million tokens).
 * Entries with unresolved official-source conflicts have null rates and are not
 * used as confirmed prices or optimization candidates.
 */
export const MODEL_CATALOG: readonly ModelPricingEntry[] = [
  // OpenAI
  {
    provider: "OpenAI",
    modelId: "gpt-6.3-astra",
    displayName: "GPT-6.3 Astra",
    category: "flagship",
    inputPerMillion: 8.0,
    outputPerMillion: 40.0,
    cachedInputPerMillion: 0.4,
    batchInputPerMillion: 4.0,
    batchOutputPerMillion: 20.0,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedDate: VERIFIED_DATE,
  },
  {
    provider: "OpenAI",
    modelId: "gpt-6.2-sol",
    displayName: "GPT-6.2 Sol",
    category: "mid-range",
    inputPerMillion: 2.0,
    outputPerMillion: 10.0,
    cachedInputPerMillion: 0.1,
    batchInputPerMillion: 1.0,
    batchOutputPerMillion: 5.0,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedDate: VERIFIED_DATE,
  },
  {
    provider: "OpenAI",
    modelId: "gpt-6-luna",
    displayName: "GPT-6 Luna",
    category: "small",
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    cachedInputPerMillion: 0.01,
    batchInputPerMillion: 0.05,
    batchOutputPerMillion: 0.25,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    verifiedDate: VERIFIED_DATE,
  },

  // Anthropic
  {
    provider: "Anthropic",
    modelId: "claude-opus-5-5",
    displayName: "Claude Opus 5.5",
    category: "flagship",
    inputPerMillion: 4.0,
    outputPerMillion: 20.0,
    cachedInputPerMillion: 0.2,
    batchInputPerMillion: 2.0,
    batchOutputPerMillion: 10.0,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    verifiedDate: VERIFIED_DATE,
  },
  {
    provider: "Anthropic",
    modelId: "claude-sonnet-5-5",
    displayName: "Claude Sonnet 5.5",
    category: "mid-range",
    inputPerMillion: 2.0,
    outputPerMillion: 10.0,
    cachedInputPerMillion: 0.1,
    batchInputPerMillion: 1.0,
    batchOutputPerMillion: 5.0,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    verifiedDate: VERIFIED_DATE,
  },
  {
    provider: "Anthropic",
    modelId: "claude-haiku-5-5",
    displayName: "Claude Haiku 5.5",
    category: "small",
    inputPerMillion: 0.1,
    outputPerMillion: 0.5,
    cachedInputPerMillion: 0.01,
    batchInputPerMillion: 0.05,
    batchOutputPerMillion: 0.25,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Base rate applies to prompts up to 100,000 tokens. Prompts over 100,000 tokens are billed at $0.50 input / $2.50 output ($0.05 cached, $0.25 / $1.25 batch) per 1M tokens.",
  },

  // Google Gemini
  {
    provider: "Google Gemini",
    modelId: "gemini-4-carbon",
    displayName: "Gemini 4 Carbon",
    category: "flagship",
    inputPerMillion: 4.0,
    outputPerMillion: 20.0,
    cachedInputPerMillion: 0.2,
    batchInputPerMillion: 2.0,
    batchOutputPerMillion: 10.0,
    sourceUrl: "https://aistudio.google.com/docs/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Context caching uses implicit caching only (explicit caching is not supported); output pricing includes thinking tokens.",
  },
  {
    provider: "Google Gemini",
    modelId: "gemini-4-hydrogen",
    displayName: "Gemini 4 Hydrogen",
    category: "mid-range",
    inputPerMillion: 1.5,
    outputPerMillion: 7.5,
    cachedInputPerMillion: 0.075,
    batchInputPerMillion: 0.75,
    batchOutputPerMillion: 3.75,
    sourceUrl: "https://aistudio.google.com/docs/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Context caching uses implicit caching only; output pricing includes thinking tokens.",
  },
  {
    provider: "Google Gemini",
    modelId: "gemini-3.5-flash-lite",
    displayName: "Gemini 3.5 Flash-Lite",
    category: "small",
    inputPerMillion: 0.3,
    outputPerMillion: 2.5,
    cachedInputPerMillion: 0.03,
    batchInputPerMillion: 0.15,
    batchOutputPerMillion: 1.25,
    sourceUrl: "https://aistudio.google.com/docs/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Output pricing includes thinking tokens; explicit context caching also incurs $1.00 / 1M tokens per hour storage.",
  },

  // Mistral AI
  {
    provider: "Mistral AI",
    modelId: "mistral-large-4-0",
    displayName: "Mistral Large 4",
    category: "flagship",
    inputPerMillion: 0.7,
    outputPerMillion: 2.1,
    cachedInputPerMillion: 0.07,
    batchInputPerMillion: 0.35,
    batchOutputPerMillion: 1.05,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Global endpoint base rates shown (EU/US regional endpoints add +10%). Batch processing applies a 50% discount.",
  },
  {
    provider: "Mistral AI",
    modelId: "mistral-small-4-0-26-03",
    displayName: "Mistral Small 4",
    category: "mid-range",
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cachedInputPerMillion: null,
    batchInputPerMillion: 0.075,
    batchOutputPerMillion: 0.3,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Cached input pricing is not listed for this model. Batch processing applies a 50% discount; regional endpoints add +10%.",
  },
  {
    provider: "Mistral AI",
    modelId: "ministral-3-14b-25-12",
    displayName: "Ministral 3 (14B)",
    category: "small",
    inputPerMillion: 0.2,
    outputPerMillion: 0.2,
    cachedInputPerMillion: null,
    batchInputPerMillion: 0.1,
    batchOutputPerMillion: 0.1,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Cached input pricing is not listed for this model. Batch processing applies a 50% discount; regional endpoints add +10%.",
  },
  {
    provider: "Mistral AI",
    modelId: "ministral-3-8b-25-12",
    displayName: "Ministral 3 (8B)",
    category: "small",
    inputPerMillion: 0.15,
    outputPerMillion: 0.15,
    cachedInputPerMillion: null,
    batchInputPerMillion: 0.075,
    batchOutputPerMillion: 0.075,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Cached input pricing is not listed for this model. Batch processing applies a 50% discount; regional endpoints add +10%.",
  },
  {
    provider: "Mistral AI",
    modelId: "ministral-3-3b-25-12",
    displayName: "Ministral 3 (3B)",
    category: "small",
    inputPerMillion: 0.1,
    outputPerMillion: 0.1,
    cachedInputPerMillion: null,
    batchInputPerMillion: 0.05,
    batchOutputPerMillion: 0.05,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Cached input pricing is not listed for this model. Batch processing applies a 50% discount; regional endpoints add +10%.",
  },

  // DeepSeek
  {
    provider: "DeepSeek",
    modelId: "deepseek-v4-pro",
    displayName: "DeepSeek V4 Pro",
    category: "flagship",
    inputPerMillion: 1.32,
    outputPerMillion: 3.96,
    cachedInputPerMillion: 0.044,
    batchInputPerMillion: null,
    batchOutputPerMillion: null,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Peak UTC rates shown as the conservative default (01:00–04:00 & 06:00–10:00 UTC Mon–Fri). Off-peak hours are 50% lower ($0.66 input / $1.98 output / $0.022 cache hit). Batch API is not offered. Per DeepSeek's official Change Log, V4 Pro API service and existing billing continue after September 14, 2026.",
  },
  {
    provider: "DeepSeek",
    modelId: "deepseek-flash",
    displayName: "DeepSeek V4.1 Flash",
    category: "small",
    inputPerMillion: 0.3,
    outputPerMillion: 1.2,
    cachedInputPerMillion: 0.006,
    batchInputPerMillion: null,
    batchOutputPerMillion: null,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Peak UTC rates shown (01:00–04:00 & 06:00–10:00 UTC Mon–Fri). Off-peak hours are 50% lower ($0.15 input / $0.60 output / $0.003 cache hit). Batch API is not offered.",
  },

  // Together AI
  {
    provider: "Together AI",
    modelId: "moonshotai/Kimi-K3.1-Pro",
    displayName: "Kimi K3.1 Pro",
    category: "flagship",
    inputPerMillion: 2.0,
    outputPerMillion: 10.0,
    cachedInputPerMillion: 0.2,
    batchInputPerMillion: 2.0,
    batchOutputPerMillion: 10.0,
    sourceUrl: "https://docs.together.ai/docs/serverless/models",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Batch jobs for serverless text models run at standard rates (50% batch discount on Together AI applies only to listed audio models); US-only endpoints carry a 1.25x multiplier.",
  },
  {
    provider: "Together AI",
    modelId: "zai-org/GLM-5.3",
    displayName: "GLM-5.3",
    category: "mid-range",
    inputPerMillion: 1.26,
    outputPerMillion: 3.96,
    cachedInputPerMillion: 0.234,
    batchInputPerMillion: 1.26,
    batchOutputPerMillion: 3.96,
    sourceUrl: "https://docs.together.ai/docs/serverless/models",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Batch jobs for serverless text models run at standard rates.",
  },
  {
    provider: "Together AI",
    modelId: "MiniMaxAI/MiniMax-M3.1-Flash",
    displayName: "MiniMax M3.1 Flash",
    category: "small",
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cachedInputPerMillion: 0.015,
    batchInputPerMillion: 0.15,
    batchOutputPerMillion: 0.6,
    sourceUrl: "https://docs.together.ai/docs/serverless/models",
    verifiedDate: VERIFIED_DATE,
    conditionalPricingNote:
      "Batch jobs for serverless text models run at standard rates.",
  },
];

const MODELS_BY_PROVIDER = new Map<Provider, ModelPricingEntry[]>();
const MODEL_PRICING_BY_KEY = new Map<string, ModelPricingEntry>();

for (const provider of PROVIDERS) {
  MODELS_BY_PROVIDER.set(provider, []);
}

for (const entry of MODEL_CATALOG) {
  MODELS_BY_PROVIDER.get(entry.provider)?.push(entry);
  MODEL_PRICING_BY_KEY.set(`${entry.provider}::${entry.modelId}`, entry);
}

export function getModelsByProvider(provider: Provider): ModelPricingEntry[] {
  return MODELS_BY_PROVIDER.get(provider) ?? [];
}

export function findModelPricing(
  provider: Provider,
  modelId: string,
): ModelPricingEntry | undefined {
  return MODEL_PRICING_BY_KEY.get(`${provider}::${modelId}`);
}

export function getDefaultModelId(provider: Provider): string {
  return getModelsByProvider(provider)[0]?.modelId ?? "";
}
