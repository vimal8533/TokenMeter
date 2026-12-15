# Pricing Sources — TokenMeter

All prices in `src/data/pricing.ts` were checked directly against official provider documentation. No prices were invented or estimated for models that are retired, deprecated, or missing from active official pricing tables.

**Verification Date:** 2026-12-15

---

## Official Source URLs

- **OpenAI:** https://developers.openai.com/api/docs/pricing
- **Google (Gemini API Pricing):** https://aistudio.google.com/docs/pricing
- **Google (Gemini API Deprecations):** https://aistudio.google.com/docs/deprecations
- **Anthropic (Claude Pricing):** https://platform.claude.com/docs/en/about-claude/pricing
- **Anthropic (Model Deprecations):** https://platform.claude.com/docs/en/about-claude/model-deprecations

---

## Verified Model Pricing (USD per 1M Tokens, Standard Tier)

| Provider | Model | Input / 1M | Output / 1M | Verification Status | Source |
| :--- | :--- | :--- | :--- | :--- | :--- |
| OpenAI | GPT-4o | `$2.50` | `$10.00` | Verified (listed in Standard tier table, marked deprecated) | OpenAI Pricing |
| OpenAI | GPT-4o mini | `$0.15` | `$0.60` | Verified (listed in Standard tier table, marked deprecated) | OpenAI Pricing |
| OpenAI | o3-mini | Unavailable | Unavailable | Not listed on OpenAI's official pricing page | OpenAI Pricing |
| Google | Gemini 2.5 Pro | Unavailable | Unavailable | Deprecated; no longer in Google's active text pricing table | Google Pricing & Deprecations |
| Google | Gemini 2.5 Flash | Unavailable | Unavailable | Deprecated; no longer in Google's active text pricing table | Google Pricing & Deprecations |
| Google | Gemini 2.0 Flash | Unavailable | Unavailable | Retired June 1, 2026 and removed from pricing table | Google Pricing & Deprecations |
| Anthropic | Claude 3.7 Sonnet | Unavailable | Unavailable | Retired February 19, 2026 and removed from pricing table | Anthropic Pricing & Deprecations |
| Anthropic | Claude 3.5 Haiku | Unavailable | Unavailable | Retired February 19, 2026 and removed from pricing table | Anthropic Pricing & Deprecations |
| Anthropic | Claude 3 Opus | Unavailable | Unavailable | Retired January 5, 2026 and removed from pricing table | Anthropic Pricing & Deprecations |
