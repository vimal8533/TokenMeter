# Pricing Sources — TokenMeter

Rates are checked against official provider pricing documentation as of the date below. Rows with conflicting official billing guidance are explicitly unpriced in `src/data/pricing.ts`; null rates are not treated as confirmed prices or used for optimization.

**Verification Date:** 2026-12-19

---

## Official Source URLs

- **OpenAI:** https://developers.openai.com/api/docs/pricing
- **Anthropic (Pricing):** https://platform.claude.com/docs/en/about-claude/pricing
- **Anthropic (Models Overview):** https://platform.claude.com/docs/en/about-claude/models/overview
- **Google Gemini:** https://aistudio.google.com/docs/pricing
- **Mistral AI (Inference Pricing):** https://docs.mistral.ai/inference/pricing
- **Mistral AI (Overview & Batch Policy):** https://mistral.ai/pricing/
- **Mistral AI (Models Directory):** https://docs.mistral.ai/models
- **DeepSeek (Pricing):** https://api-docs.deepseek.com/quick_start/pricing
- **DeepSeek (Change Log / Updates):** https://api-docs.deepseek.com/updates/
- **Together AI (Serverless Models & Pricing):** https://docs.together.ai/docs/serverless/models
- **Together AI (Batch Processing):** https://docs.together.ai/docs/inference/batch/overview

---

## Verified Model Catalog (USD per 1M Tokens, Standard Tier)

| Provider | Model ID | Display Name | Category | Input / 1M | Output / 1M | Cached Input / 1M | Batch (In / Out) / 1M | Notes / Conditional Pricing |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| OpenAI | `gpt-6.3-astra` | GPT-6.3 Astra | flagship | `$8.00` | `$40.00` | `$0.40` | `$4.00` / `$20.00` | Standard tier |
| OpenAI | `gpt-6.2-sol` | GPT-6.2 Sol | mid-range | `$2.00` | `$10.00` | `$0.10` | `$1.00` / `$5.00` | Standard tier |
| OpenAI | `gpt-6-luna` | GPT-6 Luna | small | `$0.10` | `$0.50` | `$0.01` | `$0.05` / `$0.25` | Standard tier |
| Anthropic | `claude-opus-5-5` | Claude Opus 5.5 | flagship | `$4.00` | `$20.00` | `$0.20` | `$2.00` / `$10.00` | Standard tier; 50% Batch discount |
| Anthropic | `claude-sonnet-5-5` | Claude Sonnet 5.5 | mid-range | `$2.00` | `$10.00` | `$0.10` | `$1.00` / `$5.00` | Standard tier; 50% Batch discount |
| Anthropic | `claude-haiku-5-5` | Claude Haiku 5.5 | small | `$0.10` | `$0.50` | `$0.01` | `$0.05` / `$0.25` | Conditional: prompts `>100K` tokens cost `$0.50` in / `$2.50` out (`$0.05` cached, `$0.25`/`$1.25` batch) |
| Google Gemini | `gemini-4-carbon` | Gemini 4 Carbon | flagship | `$4.00` | `$20.00` | `$0.20` | `$2.00` / `$10.00` | Paid Standard rates; implicit caching only; output includes thinking tokens |
| Google Gemini | `gemini-4-hydrogen` | Gemini 4 Hydrogen | mid-range | `$1.50` | `$7.50` | `$0.075` | `$0.75` / `$3.75` | Paid Standard rates; implicit caching only; output includes thinking tokens |
| Google Gemini | `gemini-3.5-flash-lite` | Gemini 3.5 Flash-Lite | small | `$0.30` | `$2.50` | `$0.03` | `$0.15` / `$1.25` | Current paid Standard rates; explicit caching adds `$1.00/1M/hr` storage |
| Mistral AI | `mistral-large-4-0` | Mistral Large 4 | flagship | `$0.70` | `$2.10` | `$0.07` | `$0.35` / `$1.05` | Global base rates (`+10%` for regional EU/US); Batch `-50%` |
| Mistral AI | `mistral-small-4-0-26-03` | Mistral Small 4 | mid-range | `$0.15` | `$0.60` | Not supported | `$0.075` / `$0.30` | Cached input not listed; Batch `-50%`; regional `+10%` |
| Mistral AI | `ministral-3-14b-25-12` | Ministral 3 (14B) | small | `$0.20` | `$0.20` | Not supported | `$0.10` / `$0.10` | Cached input not listed; Batch `-50%`; regional `+10%` |
| Mistral AI | `ministral-3-8b-25-12` | Ministral 3 (8B) | small | `$0.15` | `$0.15` | Not supported | `$0.075` / `$0.075` | Cached input not listed; Batch `-50%`; regional `+10%` |
| Mistral AI | `ministral-3-3b-25-12` | Ministral 3 (3B) | small | `$0.10` | `$0.10` | Not supported | `$0.05` / `$0.05` | Cached input not listed; Batch `-50%`; regional `+10%` |
| DeepSeek | `deepseek-v4-pro` | DeepSeek V4 Pro | flagship | `$1.32` | `$3.96` | `$0.044` | Not supported | Peak UTC conservative default shown; Off-peak is 50% lower (`$0.66` / `$1.98` / `$0.022`); Change Log confirms V4 Pro service & billing continue after Sep 14, 2026 |
| DeepSeek | `deepseek-flash` | DeepSeek V4.1 Flash | small | `$0.30` | `$1.20` | `$0.006` | Not supported | Peak UTC shown; Off-peak is 50% lower (`$0.15` / `$0.60` / `$0.003`) |
| Together AI | `moonshotai/Kimi-K3.1-Pro` | Kimi K3.1 Pro | flagship | `$2.00` | `$10.00` | `$0.20` | `$2.00` / `$10.00` | Official serverless rates; model not on discounted batch list, so standard-rate batch; US-only endpoints carry `1.25x` |
| Together AI | `zai-org/GLM-5.3` | GLM-5.3 | mid-range | `$1.26` | `$3.96` | `$0.234` | `$1.26` / `$3.96` | Official serverless rates; model not on discounted batch list, so standard-rate batch |
| Together AI | `MiniMaxAI/MiniMax-M3.1-Flash` | MiniMax M3.1 Flash | small | `$0.15` | `$0.60` | `$0.015` | `$0.15` / `$0.60` | Official serverless rates; model not on discounted batch list, so standard-rate batch |

---

## Verified Prompt Caching Specifications (Verified 2026-12-19)

| Provider | Models | Min Prefix Length | Cache Write Multiplier | Additional Official Conditions |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | `gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna` | `1,024` tokens | `1.25x` (30m default TTL) | 128-token increments after 1,024 tokens; 12h retention bills writes at `2.5x`; prompts `>272K` input tokens scale input/write/read rates by `2x`. |
| **Anthropic** | `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5` | `512` tokens | `1.25x` (5m default TTL) | Requires explicit cache breakpoints; 1h TTL writes bill at `2x`; `claude-haiku-5-5` prompts `>100K` tokens use `$0.50` base / `$0.625` write / `$0.05` cached per 1M. |
| **Google Gemini** | `gemini-4-carbon`, `gemini-4-hydrogen` | `4,096` tokens | `1.0x` (current rate card; no write surcharge listed) | Implicit caching only; no separate storage fee; Google announced cache-write `1.25x` pricing effective January 12, 2027. |
| **Google Gemini** | `gemini-3.5-flash-lite` | `4,096` tokens | `1.0x` (implicit/standard) | Implicit caching incurs no storage fee; explicit TTL caching adds `$1.00 / 1M tokens per hour` storage fee. |
| **Mistral AI** | `mistral-large-4-0` | `64` tokens | `1.0x` (no write surcharge) | Evaluated in 64-token cache blocks (`prompt_cache_key` supported); cached read rate is `10%` of base input. |
| **Mistral AI** | `mistral-small-4-0-26-03`, `ministral-3-14b-25-12`, `ministral-3-8b-25-12`, `ministral-3-3b-25-12` | Not supported | N/A | Official Mistral pricing does not list cached input rates (`null` in `MODEL_CATALOG`). |
| **DeepSeek** | `deepseek-v4-pro`, `deepseek-flash` | `64` tokens | `1.0x` (no write surcharge) | Automatic context caching on disk in 64-token prefix units; off-peak rates are 50% lower. |
| **Together AI** | `moonshotai/Kimi-K3.1-Pro`, `zai-org/GLM-5.3`, `MiniMaxAI/MiniMax-M3.1-Flash` | Unspecified | `1.0x` (none stated) | Best-effort automatic shared cache; minimum token threshold and separate write surcharges are not stated in official documentation. |

---

## Verified Batch Processing & Caching Combination Policies (Verified 2026-12-19)

| Provider | Batch Support | Batch Discount | Stacks with Prompt Caching? | Official Policy & Notes |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI** | Supported (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna`) | `50%` off input & output | **No** | 24-hour asynchronous Batch API discount does not stack with prompt caching; batch requests pay batch rates only, while synchronous traffic retains caching. |
| **Anthropic** | Supported (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`) | `50%` off input & output | **Yes** | Official Message Batches API stacks its 50% discount on top of prompt caching read/write pricing tiers (1h cache TTL is recommended for asynchronous batch runs). |
| **Google Gemini** | Supported (`gemini-4-carbon`, `gemini-4-hydrogen`, `gemini-3.5-flash-lite`) | `50%` off input & output | **No** *(for implicit caching)* | Gemini Batch API supports explicit `cached_content` resources (which incur `$1.00 / 1M / hr` storage on `gemini-3.5-flash-lite`), whereas Gemini 4 uses implicit caching only and does not stack implicit caching with asynchronous batch rates in this model. |
| **Mistral AI** | Supported (`mistral-large-4-0`, `mistral-small-4-0-26-03`, `ministral-3-14b-25-12`, `ministral-3-8b-25-12`, `ministral-3-3b-25-12`) | `50%` off input & output | **No** | Mistral documentation does not formally endorse stacking Batch API and prompt caching discounts; batch-eligible requests use batch rates and remaining requests stay real-time. |
| **DeepSeek** | Not offered | N/A | N/A | DeepSeek pricing documentation does not list a Batch API (`null` batch rates). |
| **Together AI** | Supported for most serverless models | `0%` for these catalog text models | Not established | The current discounted-model list contains only `openai/whisper-large-v3` and `nvidia/parakeet-tdt-0.6b-v3`; other models run at standard rates. |

---

## Committed Capacity Assumption

- **Discount Rate:** Assumed flat `20%` discount on standard list pricing (`0.80x` list cost), opt-in and **disabled by default**.
- **Scope & Disclaimer:** This `20%` discount is an illustrative planning assumption rather than a published provider rate card quote or guaranteed contract rate. Official enterprise committed capacity / provisioned throughput agreements require minimum spend or TPM commitments and vary by provider, region, and term length.
- **Non-Stacking Rule:** Commitment pricing does not automatically stack on top of prompt caching or batch discounts. Whenever active caching/batch discounts already beat or match `80%` of list pricing, commitment is rejected so final spend never increases and savings are never double-counted.

---

## Replaced Retired / Deprecated Models

The earlier prototype dropdown included legacy models (`gpt-4o`, `gpt-4o-mini`, `o3-mini`, `Gemini 2.5 Pro`, `Gemini 2.5 Flash`, `Gemini 2.0 Flash`, `Claude 3.7 Sonnet`, `Claude 3.5 Haiku`, `Claude 3 Opus`) that were retired, deprecated, or unlisted on current official pricing tables. Those have been replaced with active, verified models from each provider's current catalog.
