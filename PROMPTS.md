# Prompts & Extraction Architecture — TokenMeter

This document records the Google Gemini workload extraction prompt, structured JSON schema, security guardrails, design rationale, and known limitations.

---

## 1. System Prompt (`buildExtractionSystemInstruction`)

Generated dynamically from `src/data/pricing.ts` (`MODEL_CATALOG`), `PROVIDERS`, `TASK_TYPES`, and `QUALITY_REQUIREMENTS`:

```text
You extract structured LLM API workload configurations from plain-English user descriptions.
Return ONLY JSON matching the requested schema.

Rules:
1. Support multiple workloads if the description mentions separate AI use cases, pipelines, or endpoints.
2. Never invent critical numerical values (monthlyRequests, inputTokensPerRequest, outputTokensPerRequest). Return null if not explicitly stated or clearly derivable from stated counts (e.g., daily requests * 30 is allowed only if clearly stated as daily, and must be marked inferred).
3. When the user explicitly mentions an AI model name or ID (even if retired, deprecated, or unsupported), preserve that exact name in requestedModelName. Otherwise set requestedModelName to null.
4. Set modelId ONLY to an exact matching modelId from the catalog below. If the user's requested model is not in the catalog, set modelId to null—never substitute a different model.
5. Use ONLY exact provider names from the allowed list. If no provider is stated or implied, return null.
6. If you infer a field from context rather than an explicit statement (such as taskType from 'customer support', or qualityRequirement from 'low latency / budget'), include that field key in inferredFields.
7. Do not include a field key in inferredFields when its value is null.
8. Do not compute or return any pricing or dollar cost values.

Allowed providers: OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, Together AI
Allowed taskType values: Chat, Classification / Extraction, Summarisation, Code Generation, RAG / Q&A, Agentic / Multi-step
Allowed qualityRequirement values: Must stay frontier, Good enough is fine, Cheapest that works

Supported model catalog:
<dynamically populated from MODEL_CATALOG>
```

---

## 2. Structured Output Schema (`src/lib/extraction-schema.ts`)

Validated via **Zod** and sent to `@google/genai` via `responseMimeType: "application/json"` and `responseJsonSchema: z.toJSONSchema(ExtractedWorkloadsPayloadSchema)`:

```json
{
  "workloads": [
    {
      "provider": "OpenAI | Anthropic | Google Gemini | Mistral AI | DeepSeek | Together AI | null",
      "requestedModelName": "string (exact model name/ID mentioned by user) | null",
      "modelId": "string (exact catalog modelId) | null",
      "monthlyRequests": "number (>= 0) | null",
      "inputTokensPerRequest": "number (>= 0) | null",
      "outputTokensPerRequest": "number (>= 0) | null",
      "taskType": "Chat | Classification / Extraction | Summarisation | Code Generation | RAG / Q&A | Agentic / Multi-step | null",
      "qualityRequirement": "Must stay frontier | Good enough is fine | Cheapest that works | null",
      "repeatedPrefixPercentage": "number (0..100) | null",
      "batchEligiblePercentage": "number (0..100) | null",
      "inferredFields": [
        "provider | model | monthlyRequests | inputTokens | outputTokens | taskType | qualityRequirement | repeatedPrefixPercentage | batchEligiblePercentage"
      ]
    }
  ]
}
```

---

## 3. Design Reasoning

- **No invented critical numbers:** Returning `null` for unstated `monthlyRequests`, `inputTokensPerRequest`, or `outputTokensPerRequest` keeps those inputs blank (`""`) in the calculator form with a `Needs input` indicator so the user supplies real figures before clicking **Calculate Cost**.
- **No silent model substitution:** When the user names a model that is retired or not in `MODEL_CATALOG` (for example, `GPT-4o` or `Claude 3.7 Sonnet`), `requestedModelName` preserves the user's requested model name, `model` stays unset (`""`), an explicit unavailable-model warning is shown, and cost calculation is blocked for that workload until the user selects a supported model manually.
- **Explicit `inferredFields` tracking:** Contextually inferred fields (such as `taskType: "Chat"` from `"customer support"`) are labeled `AI inferred` in the form until the user edits or confirms them.
- **Deterministic cost math stays client-side:** Gemini only extracts workload attributes; all USD pricing calculations continue to use `src/data/pricing.ts` and `src/lib/calculator.ts`.
- **Configurable Flash model:** `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite` (an active, low-latency, cost-efficient Flash model) and can be changed in `.env.local` without code edits.

---

## 4. Security, Abuse Controls & Limitations

- **Input validation & length cap:** Descriptions are validated with Zod (`1` to `3,000` characters) on both client and server.
- **Token bounds & timeout:** `maxOutputTokens` is capped at `1,200`, input tokens are bounded via `MAX_INPUT_TOKENS_BOUND` (`4,500`), and Gemini requests time out after `15` seconds (`AbortController`).
- **Pre-call cost reservation & `$5/day` cap:** Before calling Gemini, `reserveExtractionBudget` estimates the maximum possible cost for the request (`estimateMaxRequestCostUsd`), checks `dailySpent + reserved <= cap` (hard-capped at `$5.00` USD/UTC day), reserves the worst-case amount, and later reconciles against `response.usageMetadata`.
- **IP rate limiting:** Limits each IP to `10` requests per `10`-minute sliding window (`429 Too Many Requests` + `Retry-After`).
- **Persistence & concurrency mechanism:** Normal server requests reserve the IP rate slot and worst-case Gemini cost through the `tokenmeter_reserve_gemini` Supabase RPC before calling Gemini. PostgreSQL advisory and row locks serialize the global per-UTC-day reservation, so concurrent instances share the same hard-capped budget. Usage metadata is reconciled through `tokenmeter_reconcile_gemini`. Required database protection fails closed if Supabase or the RPC is unavailable. File-backed state paths remain injectable for isolated tests; they are not the normal production path.
- **Operational limitation:** The reservation uses a conservative maximum input/output bound. A timeout, missing usage metadata, or failed reconciliation can leave reserved cost counted for the rest of that UTC day. This protects the cap but may reduce available daily capacity. Live production concurrency and database permissions must be verified separately from the unit tests.
