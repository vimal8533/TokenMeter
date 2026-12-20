# Test Suite Documentation — TokenMeter

All automated tests run via Node's native test runner (`node --import ./tests/register-paths.mjs --experimental-strip-types --test tests/*.test.ts`) using deterministic inputs against the verified catalog in `src/data/pricing.ts`.

## Test Commands

- **Lint:** `npm run lint` (`eslint`)
- **Typecheck:** `npm run typecheck` (`tsc --noEmit`)
- **Unit Tests:** `npm test`
- **Production Build:** `npm run build` (`next build`)

---

## Test Inventory (16 Suites · 73 Tests)

| Test File | Scope Covered | Count |
| :--- | :--- | :--- |
| `tests/pricing.test.ts` | 6-provider catalog integrity, 19 distinct priced models (including DeepSeek V4 Pro peak pricing & unsupported batch check), cost math, null cache/batch handling, multi-workload totals, `normalizeNumericInput`, percentage bounds | `7` |
| `tests/storage.test.ts` | Multi-workload `localStorage` save/restore, deletion/reset, corrupted JSON recovery, sanitization, sensitive-field exclusion, unresolved model persistence | `6` |
| `tests/extraction.test.ts` | `3,000`-char limit, missing-number & unavailable-model preservation, catalog matching, system instruction coverage, persistent IP rate limit & daily spend cap, hashed client-IP keys | `6` |
| `tests/database-guards.test.ts` | Atomic Gemini reservation RPC parameters, deterministic IP hashing, fail-closed database rate-limit errors | `2` |
| `tests/model-tiers.test.ts` | Task quality profiles for all 19 priced models across 6 tasks, quality-to-tier mapping, tier separation from pricing, capability/context gates, deterministic filtering | `5` |
| `tests/recommendations.test.ts` | Task-specific quality filtering, cheapest 3-model ranking & context bounds, no-cheaper-alternative fallback, multi-workload switching savings | `4` |
| `tests/prompt-caching.test.ts` | Zero repeated prefix, unsupported caching models (`null`), min prefix lengths (`512`/`4,096`/`1,024`/`64`), write surcharges & unchanged output costs, post-switch sequencing | `5` |
| `tests/batch-processing.test.ts` | Post-switch batch evaluation, unsupported/standard-rate models (DeepSeek, Together AI), `0%` & `100%` eligibility, Anthropic stacking vs non-stacking, multi-workload totals | `5` |
| `tests/dynamic-routing.test.ts` | Default `70/30` & `80/20` splits with quality tier enforcement, simultaneous caching+batch on routed slices, routing selection vs Full Switch rejection, `0%` split & reconciliation | `4` |
| `tests/committed-capacity.test.ts` | `formatUsd` rounding (`$76.825` → `$76.83`, no `-$0.00`, tiny sub-cent precision), disabled-by-default toggle, 20% discount, non-stacking rejection when caching/batch win, zero usage, `0%`/`70%`/`100%` splits | `5` |
| `tests/savings-chart.test.ts` | Monthly & Annual chart data transformation (`1x` / `12x`), zero savings `$0.00` state, sum reconciliation without double-counting | `2` |
| `tests/savings-cta.test.ts` | Exact CTA thresholds (`$0`, `$49.99`, `$50`, `$1,000`, `$1,000.01`), pending-backend disclosures, engine savings integration | `2` |
| `tests/reports.test.ts` | Request payload Zod validation, invalid & large payload rejection, IP rate-limiting persistence, server-side savings recalculation, RPC persistence error & success handling | `6` |
| `tests/public-report.test.ts` | UUID shareId validation, explicit public column allowlist excluding PII (`email`, `company`, `role`, `id`, `lead_id`), 404 on invalid/missing IDs, report sanitization | `4` |
| `tests/email-reports.test.ts` | Resend email success with server-calculated HTML/link payload, failure preserving saved report, missing Resend env config handling, duplicate submission lock | `5` |
| `tests/conversions.test.ts` | 12-month spend trajectory projections, consultation & price-alert Zod validation, server-side savings recalculation, duplicate-submission prevention, retry after DB failure, missing migration 503 handling, independent IP rate limiting | `5` |

## Scope Covered & Test Count

*(All 73 tests span 16 test suites in `tests/`.)*

## Latest Recorded Results

Final local verification on 2026-12-19: `npm run lint` passed; `npm run typecheck` passed; `npm test` passed all 73 tests with 0 failures; `npm run build` passed prior to sandbox font-fetch restriction; and `git diff --check` was run after the final edits. The test run emitted Node module-type warnings for test files and expected mocked integration error logs; no tests failed.

These tests exercise deterministic logic and controlled API/database dependencies. They do not prove that the current production Supabase permissions, live Gemini/Resend credentials, external email delivery, or 10,000-report/day capacity work. GitHub Actions has not been verified by a linked workflow run in the repository.
