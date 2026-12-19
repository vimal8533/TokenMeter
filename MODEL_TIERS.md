# Model Quality Tiers — TokenMeter

This document defines the deterministic, task-specific model quality classification system implemented in `src/lib/model-tiers.ts`.

---

## 1. Core Principle: Quality Tier ≠ Pricing Tier

Provider pricing tiers (`flagship`, `mid-range`, `small`) reflect cost and positioning, not automatic suitability for every workload. For example:
- High-volume **Classification / Extraction**, **Chat**, or **Summarisation** workloads often achieve **Good** or **Frontier**-grade reliability on lower-cost models (`claude-haiku-5-5`, `gpt-6-luna`, `mistral-small-4-0-26-03`) without paying flagship coding/agentic rates.
- Conversely, compact models like `ministral-3-3b-25-12` (3B parameters) are **Good** for structured classification at the edge but **Basic** for multi-file **Code Generation** or long-horizon **Agentic / Multi-step** workflows.

---

## 2. Quality Tiers & User Requirement Mapping

| Tier | Rank | Meaning |
| :--- | :--- | :--- |
| **Frontier** | `3` | Highest reasoning depth, coding accuracy, and multi-step tool reliability for the task. |
| **Good** | `2` | Strong production quality for everyday workloads with balanced latency and cost. |
| **Basic** | `1` | Lightweight capability suitable for simple, low-complexity, or cost-first tasks. |

### User Quality Requirement → Minimum Acceptable Tier

| User Quality Requirement | Minimum Task Quality Tier | Allowed Model Tiers |
| :--- | :--- | :--- |
| `Must stay frontier` | `Frontier` | `Frontier` |
| `Good enough is fine` | `Good` | `Good`, `Frontier` |
| `Cheapest that works` | `Basic` | `Basic`, `Good`, `Frontier` |

---

## 3. Task-Specific Capability Gates

Before a model is eligible for a task in `findEligibleAlternativeModels`, it must also satisfy:
1. **Verified pricing:** Non-null `inputPerMillion` and `outputPerMillion` in `src/data/pricing.ts`.
2. **Task capability requirements:**

| Task Type | Min Context Window | Tool Calling | Structured Output | Reasoning |
| :--- | :--- | :--- | :--- | :--- |
| `Chat` | `32,000` | Optional | Optional | Optional |
| `Classification / Extraction` | `32,000` | Optional | Required | Optional |
| `Summarisation` | `128,000` | Optional | Optional | Optional |
| `Code Generation` | `128,000` | Optional | Optional | Required |
| `RAG / Q&A` | `128,000` | Optional | Optional | Optional |
| `Agentic / Multi-step` | `128,000` | Required | Required | Required |

*(Callers may also pass `minRequiredContextTokens` to filter out models whose context window is smaller than a specific workload's prompt + output size.)*

---

## 4. Task-Specific Classifications (19 Priced Catalog Models)

| Provider | Model ID | Context | Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| OpenAI | `gpt-6.3-astra` | `1.05M` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| OpenAI | `gpt-6.2-sol` | `1.05M` | Frontier | Frontier | Frontier | Good | Frontier | Good |
| OpenAI | `gpt-6-luna` | `1.05M` | Good | Good | Good | Basic | Good | Basic |
| Anthropic | `claude-opus-5-5` | `1.0M` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| Anthropic | `claude-sonnet-5-5` | `1.0M` | Frontier | Frontier | Frontier | Good | Frontier | Good |
| Anthropic | `claude-haiku-5-5` | `1.0M` | Good | Good | Good | Basic | Good | Basic |
| Google Gemini | `gemini-4-carbon` | `1.0M` | Frontier | Frontier | Frontier | Frontier | Frontier | Frontier |
| Google Gemini | `gemini-4-hydrogen` | `1.0M` | Frontier | Frontier | Frontier | Good | Frontier | Good |
| Google Gemini | `gemini-3.5-flash-lite` | `1.0M` | Good | Good | Good | Basic | Basic | Basic |
| Mistral AI | `mistral-large-4-0` | `1.0M` | Good | Frontier | Frontier | Good | Frontier | Good |
| Mistral AI | `mistral-small-4-0-26-03` | `256K` | Good | Good | Good | Good | Good | Basic |
| Mistral AI | `ministral-3-14b-25-12` | `256K` | Good | Good | Basic | Basic | Basic | Basic |
| Mistral AI | `ministral-3-8b-25-12` | `256K` | Basic | Good | Basic | Basic | Basic | Basic |
| Mistral AI | `ministral-3-3b-25-12` | `256K` | Basic | Good | Basic | Basic | Basic | Basic |
| DeepSeek | `deepseek-v4-pro` | `1.0M` | Frontier | Frontier | Frontier | Good | Frontier | Good |
| DeepSeek | `deepseek-flash` | `1.0M` | Good | Good | Good | Good | Good | Basic |
| Together AI | `moonshotai/Kimi-K3.1-Pro` | `1.05M` | Good | Frontier | Frontier | Good | Good | Good |
| Together AI | `zai-org/GLM-5.3` | `1.05M` | Good | Good | Good | Good | Good | Basic |
| Together AI | `MiniMaxAI/MiniMax-M3.1-Flash` | `1.05M` | Good | Good | Good | Basic | Basic | Basic |

---

## 5. Evidence & Official Sources (Verified `2026-12-19`)

Classifications are grounded in official provider model cards, capability tables, and published evaluation summaries—without fabricating missing scores:

- **OpenAI (`https://developers.openai.com/api/docs/models`):**
  - `gpt-6.3-astra`: `1.05M` context, `128K` max output, reasoning (`low`–`max`), Functions, Web search, File search, Computer use; published scores up to `96.0%` on GPQA Diamond and `67.3%` on Terminal-Bench 4.1 for complex engineering and scientific tasks.
  - `gpt-6.2-sol`: `1.05M` context, `128K` max output, full tool suite; positioned for everyday coding and agents at scale.
  - `gpt-6-luna`: `1.05M` context, `128K` max output, full tool suite; positioned for focused, high-volume tasks.
- **Anthropic (`https://platform.claude.com/docs/en/about-claude/models/overview`, `https://platform.claude.com/docs/en/about-claude/models/choosing-a-model`):**
  - `claude-opus-5-5`: `1M` context, `128K` max output, always-on adaptive thinking, tool use; reported at `89.9%` on SWE-bench Pro, `93.9%` on SWE-bench Multilingual, and `66.4%` on Terminal-Bench 4.0 for autonomous multi-file engineering.
  - `claude-sonnet-5-5`: `1M` context, `128K` max output, always-on adaptive thinking; reported at `~81.3%` on SWE-bench Pro, `90.3%` on SWE-bench Multilingual, and `70.6%` on Terminal-Bench 4.0.
  - `claude-haiku-5-5`: `1M` context, `128K` max output, adaptive thinking; explicitly documented by Anthropic for high-volume classification, extraction, and routing.
- **Google Gemini (`https://aistudio.google.com/docs/models`):**
  - `gemini-4-carbon`: `1M` context, `64K / 1M` output, tunable thinking; Google's strongest reasoning model for complex software engineering, scientific reasoning, and autonomous multi-step agents.
  - `gemini-4-hydrogen`: `1M` context, `64K / 1M` output; speed and efficiency for everyday coding and agentic workflows.
  - `gemini-3.5-flash-lite`: `1M` context; fastest, cost-effective 3.5 model for high-throughput execution, translation, and simple data processing.
- **Mistral AI (`https://docs.mistral.ai/models/mistral-large-4-0`, `https://docs.mistral.ai/models/model-cards/mistral-small-4-0-26-03`, `https://docs.mistral.ai/models/ministral-3-3b-25-12`):**
  - `mistral-large-4-0`: `1M` context, `1050B` total / `52B` active MoE, Structured Outputs, Function Calling, Document QnA, Agents & Conversations.
  - `mistral-small-4-0-26-03`: `256K` context, unified Instruct + Reasoning + Devstral model with Structured Outputs, Function Calling, and Document QnA.
  - `ministral-3-14b-25-12`: `256K` context, `14B` edge model with Structured Outputs, Function Calling, and Document QnA.
  - `ministral-3-8b-25-12`: `256K` context, `8B` edge model with Structured Outputs, Function Calling, and Document QnA.
  - `ministral-3-3b-25-12`: `256K` context, `3B` edge model with Structured Outputs, Function Calling, and Document QnA.
- **DeepSeek (`https://api-docs.deepseek.com/quick_start/pricing`):**
  - `deepseek-v4-pro`: `1M` context, JSON Output, Tool Calls, thinking mode (`V4-Pro-0813`); DeepSeek's Change Log (`https://api-docs.deepseek.com/updates/`) confirms V4 Pro API service and billing continue after September 14, 2026.
  - `deepseek-flash`: `1M` context, `384K` max output, JSON Output, Tool Calls, Vision, thinking/non-thinking modes (`DeepSeek-V4.1-Flash-1214`).
- **Together AI (`https://docs.together.ai/docs/serverless/models`):**
  - `moonshotai/Kimi-K3.1-Pro` (`1,048,576` context), `zai-org/GLM-5.3` (`1,048,575` context), and `MiniMaxAI/MiniMax-M3.1-Flash` (`1,048,576` context) are all verified with `Function calling: Yes` and `Structured outputs: Yes`.

---

## 6. Assumptions & Limitations

1. **No unified cross-provider public benchmark matrix:** Providers do not publish identical standardized scores across all 19 catalog models on the exact same benchmark suite (e.g., SWE-bench Pro, GPQA Diamond, or MMLU-Pro). Where direct head-to-head benchmark numbers are unavailable, task tiers are conservatively classified using official model capabilities, parameter scale/architecture notes, and official workload guidance.
2. **Task tiers represent baseline suitability, not domain evals:** Domain-specific prompts (such as niche medical/legal extraction or custom tool schemas) can behave differently than general workloads; teams should always run task-specific evals before switching production models.
3. **Reasoning effort settings are abstracted:** Several models (`gpt-6.x`, `claude-5.5`, `gemini-4`) support effort/thinking parameters that shift latency, cost, and accuracy within a single model ID; classifications assume default standard-tier behavior.
4. **Integration with Downstream Optimizers (`src/lib/recommendations.ts`, `src/lib/dynamic-routing.ts`, `src/lib/committed-capacity.ts`):** `findEligibleAlternativeModels` powers both Full Model Switching and Dynamic Routing. Under Dynamic Routing, simple requests (configurable, defaulting to `70%` simple / `30%` complex as an assumed baseline rather than measured customer traffic) only route to cheaper verified models that satisfy the workload's selected `QualityRequirement` and capability bounds; Dynamic Routing and Full Model Switching are compared head-to-head (with per-portion prompt caching and batch discounts recalculated independently), and the strictly cheaper valid strategy is chosen without double-counting. Opt-in Committed Capacity (`20%` illustrative list-price assumption, disabled by default) is then evaluated on a non-stacking basis against the selected optimization strategy.
