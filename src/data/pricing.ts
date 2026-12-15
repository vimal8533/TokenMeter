export interface ModelPricing {
  inputPerMillion: number | null;
  outputPerMillion: number | null;
  note?: string;
}

/**
 * Official standard-tier pricing in USD per 1 million tokens.
 * Models marked null are deprecated/retired or absent from the provider's
 * current official pricing table as of the verification date in PRICING_SOURCES.md.
 */
export const MODEL_PRICING: Record<string, ModelPricing> = {
  // OpenAI
  "GPT-4o": {
    inputPerMillion: 2.5,
    outputPerMillion: 10.0,
  },
  "GPT-4o mini": {
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
  },
  "o3-mini": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: o3-mini is not listed on OpenAI's official pricing page.",
  },

  // Google
  "Gemini 2.5 Pro": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: Gemini 2.5 Pro is deprecated and no longer listed in Google's active text pricing table.",
  },
  "Gemini 2.5 Flash": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: Gemini 2.5 Flash is deprecated and no longer listed in Google's active text pricing table.",
  },
  "Gemini 2.0 Flash": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: Gemini 2.0 Flash was retired on June 1, 2026 and removed from Google's pricing page.",
  },

  // Anthropic
  "Claude 3.7 Sonnet": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: Claude 3.7 Sonnet was retired on February 19, 2026 and removed from Anthropic's pricing page.",
  },
  "Claude 3.5 Haiku": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: Claude 3.5 Haiku was retired on February 19, 2026 and removed from Anthropic's pricing page.",
  },
  "Claude 3 Opus": {
    inputPerMillion: null,
    outputPerMillion: null,
    note: "Pricing unavailable: Claude 3 Opus was retired on January 5, 2026 and removed from Anthropic's pricing page.",
  },
};
