# Build Log — TokenMeter

This document tracks development progress across project phases. Update entries only after work is completed and verified.

## Phase Checklist

- [x] Phase 1: Project Initialization
- [x] Phase 2: Landing Page & `/calculator` Placeholder Route
- [x] Day 1: Workload Calculator, Official Pricing Lookup, Input Validation & B2B UI
- [x] Day 2: Multi-Workload, 6-Provider Catalog, Gemini Intake, 5-Strategy Optimization Pipeline, Chart & Dynamic CTA
- [x] Day 3: Supabase Report Persistence, Shareable Public Reports & Resend Email Delivery

---

## AI Assistance Disclosure

AI assistance (Antigravity) was used during Day 1, Day 2, and Day 3 development to scaffold the Next.js workspace, author and refactor TypeScript/React/Tailwind components, verify official provider pricing and capability documentation, implement server-side Gemini workload extraction with security/spend guardrails, build the deterministic 5-strategy optimization engine and Recharts visualization, integrate server-side Supabase report persistence, public `/report/[shareId]` pages with Open Graph/Twitter images, and Resend transactional email delivery, author unit test suites, and execute lint, typecheck, test, and production build checks. All code, pricing sources, database migrations, and verification outputs were reviewed in the workspace.

---

## Entry Template

```markdown
### [Phase / Milestone Title]
- **Date:** YYYY-MM-DD
- **Summary:** Brief description of what was implemented.
- **Files Changed:** List of key files added or updated.
- **Verification:** Commands run and observed results.
```

---

## Entries

### Day 1: Project Initialization, Landing Page, and Basic Workload Cost Calculator
- **Date:** 2026-12-15
- **Summary:**
  - Initialized Next.js `16.5.1` (App Router), React `19.3.1`, TypeScript, Tailwind CSS `4.3.3`, ESLint, Git, `.gitignore`, `.env.example`, `README.md`, `BUILD_LOG.md`, and `src/` + `tests/` directory structure.
  - Added `experimental.turbopackPluginRuntimeStrategy: "forceWorkerThreads"` in `next.config.ts` so `next build` avoids local loopback socket `EACCES` errors with `@tailwindcss/turbopack`.
  - Built Phase 2 landing page components and `/calculator` placeholder route (`LANDING_COPY.md`), and renamed branding to `TokenMeter`.
  - Implemented the two-column B2B workload calculator UI (`src/components/calculator/AppHeader.tsx`, `src/components/calculator/WorkloadForm.tsx`, `src/components/calculator/CostAnalysisPanel.tsx`, `src/app/page.tsx`) with `AI Provider`, `AI Model`, `Monthly API requests`, `Input tokens per request`, `Output tokens per request`, `Repeated Prefix Percentage` (0–100), and `Batch Eligible Percentage` (0–100).
  - Added `parseNonNegativeNumber` and `parsePercentage` validation in `src/app/page.tsx` to reject empty, negative, non-finite, and out-of-range inputs with inline error messages and panel validation states.
  - Added `src/data/pricing.ts` and `PRICING_SOURCES.md` using official provider pricing pages verified on `2026-12-15` (`GPT-4o` and `GPT-4o mini` priced; retired/deprecated/unlisted models marked unavailable with an explanatory notice).
  - Added USD input cost, output cost, total monthly cost, yearly cost, cost distribution bar, and reset action.
- **Remaining Issues:**
  - `Task Type` and `Quality Requirement` fields (expected in a 9-field workload form) are not yet implemented, and their assignment option lists are not present in the repository.
  - 7 of the 9 dropdown models (`o3-mini`, `Gemini 2.5 Pro`, `Gemini 2.5 Flash`, `Gemini 2.0 Flash`, `Claude 3.7 Sonnet`, `Claude 3.5 Haiku`, `Claude 3 Opus`) do not have active official pricing on current provider pages (`2026-12-15`) and display an unavailable-pricing notice.
  - Phase 2 landing/placeholder files (`src/components/Navbar.tsx`, `src/components/Footer.tsx`, `src/components/landing/*`, `src/data/landing.ts`, `src/types/landing.ts`, `src/app/calculator/page.tsx`) remain in the repository from Phase 2.
- **Files Changed:** `BUILD_LOG.md`, `src/app/page.tsx`, `src/components/calculator/AppHeader.tsx`, `src/components/calculator/WorkloadForm.tsx`, `src/components/calculator/CostAnalysisPanel.tsx` (plus earlier Day 1 commit `08ec030`).
- **Verification:** `npm run lint`, `npm run typecheck`, `npm run build`, and Node calculation/validation tests passed.

### Day 2: Multi-Workload Calculator, Verified 6-Provider Catalog, Gemini AI Intake & Full 5-Strategy Optimization Pipeline
- **Date:** 2026-12-16
- **Summary:**
  - Completed all 9 workload input fields (`Task Type`, `Quality Requirement`, `Repeated Prefix Percentage`, `Batch Eligible Percentage`, etc.), added multi-workload support (`+ Add Workload` / `Remove`), and added safe `localStorage` persistence (`src/lib/storage.ts`) with corrupted-data sanitization and confirmation-guarded reset.
  - Expanded `src/data/pricing.ts` (`MODEL_CATALOG`) and `PRICING_SOURCES.md` to 17 active verified models across 6 providers (`OpenAI`, `Anthropic`, `Google Gemini`, `Mistral AI`, `DeepSeek`, `Together AI`), replacing retired models and documenting cached input, batch rates, and conditional rules.
  - Implemented plain-English workload intake (`WorkloadDescriptionSection.tsx`) wired to `/api/extract-workload` (`@google/genai` server-side only, 3,000-character limit, Zod validation, persistent file-locked IP rate limit and `$5.00/day` spend cap in `src/lib/extraction-guard.ts`, `AI inferred` badges, and strict unavailable-model warnings without silent replacement).
  - Implemented deterministic task-specific model quality tiers (`src/lib/model-tiers.ts`, `MODEL_TIERS.md`) and five non-double-counted optimization stages: Model Switching (`src/lib/recommendations.ts`), Prompt Caching (`src/lib/prompt-caching.ts`), Batch Processing (`src/lib/batch-processing.ts`), Dynamic Routing (`src/lib/dynamic-routing.ts`), and opt-in 20% Committed Capacity (`src/lib/committed-capacity.ts`).
  - Added the Recharts **Savings Breakdown Chart** (`src/components/calculator/SavingsBreakdownChart.tsx`, `src/lib/savings-chart.ts`) with Monthly/Annual toggle immediately below the **Combined Savings Overview**, plus the threshold-based **Savings CTA** (`src/components/calculator/SavingsCtaSection.tsx`, `src/lib/savings-cta.ts`).
  - Standardized `formatUsd` (`src/lib/calculator.ts`) to 2 decimal places for values `>= $0.01`, extended precision (`4`–`6` decimals) for tiny nonzero sub-cent values, and eliminated `-$0.00` display.
- **Decisions:**
  - Kept task quality tiers (`Frontier`, `Good`, `Basic`) independent of provider pricing tiers (`flagship`, `mid-range`, `small`) and enforced capability/context limits before recommending models.
  - Evaluated optimizations sequentially (`Model Switching` vs mutually exclusive `Dynamic Routing` → `Prompt Caching` → `Batch Processing` → opt-in `Committed Capacity`) so savings contributions always reconcile cleanly to `Baseline Monthly Cost − Final Optimized Monthly Cost`.
  - Disclosed conservative modeling assumptions explicitly (`80%` assumed cache-hit rate with verified minimum prefixes and `1.25x` write multipliers; Anthropic-only caching+batch stacking; configurable `70%/30%` routing assumption; disabled-by-default non-stacking `20%` committed capacity; separate hypothetical stacked callout excluded from verified totals).
  - Replaced fake action handlers on the dynamic CTAs with explicit disclosures of pending backend integrations.
- **Challenges & Fixes:**
  - Fixed leading zeros (`010` → `10`) while allowing temporary cleared numeric inputs during editing (`normalizeNumericInput`).
  - Sanitized a real Gemini API key mistakenly present in `.env.example` back to a placeholder and confirmed `.env.local`, `.next`, `node_modules`, `*.tsbuildinfo`, and `next-env.d.ts` are ignored by `.gitignore`.
  - Fixed a TypeScript mismatch on Recharts v3 `Tooltip` custom `content` props by passing explicit `active` and `payload` props rather than spreading internal `TooltipContentProps`.
  - Fixed two initial test arithmetic expectations in `tests/dynamic-routing.test.ts` and noted one transient Windows lock-contention flakiness in `tests/extraction.test.ts` during parallel test runs that passed on re-run.
- **Pending Backend Integrations:**
  - Calendar booking integration with Meterline (`> $1,000/mo` CTA: `Book a Call with Meterline`).
  - Email price-drop subscription backend (`< $50/mo` or already optimized CTA: `Notify Me When Prices Drop`).
  - Report persistence, email delivery, and shareable public report links (`$50–$1,000/mo` CTA: `Save Your Savings Report` and future Day 3 scope).
- **Files Changed:** `src/app/page.tsx`, `src/app/api/extract-workload/route.ts`, `src/data/pricing.ts`, `src/lib/{calculator,storage,extraction-schema,extraction-guard,model-tiers,recommendations,prompt-caching,batch-processing,dynamic-routing,committed-capacity,savings-chart,savings-cta}.ts`, `src/components/calculator/{WorkloadDescriptionSection,WorkloadForm,CostAnalysisPanel,RecommendedModelsSection,SavingsBreakdownChart,PromptCachingSection,BatchProcessingSection,DynamicRoutingSection,CommittedCapacitySection,SavingsCtaSection}.tsx`, `tests/*.test.ts` (`11` test suites), `.env.example`, `README.md`, `BUILD_LOG.md`, `TESTS.md`, `PRICING_SOURCES.md`, `PROMPTS.md`, `MODEL_TIERS.md`, `package.json`, `package-lock.json`.
- **Verification:** `npm run lint`, `npm run typecheck`, `npm test` (`49` passed across `11` test files, `0` failed, `0` skipped), and `npm run build` passed.

---

## Day 3: Supabase Report Persistence, Shareable Public Reports & Resend Email Delivery

- **Summary:** Connected the `"Save Your Savings Report"` workflow to server-side Supabase persistence (`POST /api/reports`), launched public read-only shareable report pages (`/report/[shareId]`) with dynamic Open Graph and Twitter/X preview cards, and integrated transactional savings report emails via the Resend SDK.
- **Database Migration Issue & Resolution:** Initial `POST /api/reports` testing returned `502` because the `public.create_lead_and_report` RPC function did not yet exist in Supabase (`PGRST202`), and live OpenAPI schema inspection showed `public.reports.share_id` is typed as `uuid` (with `gen_random_uuid()` default) whereas the initial code and migration generated `base64url` `text` IDs. Resolved by switching `generateShareId()` to `crypto.randomUUID()`, updating `supabase/migrations/20261217_create_leads_and_reports.sql` (`p_share_id uuid`, `DROP FUNCTION` for prior `text` overload, `SET search_path = public, extensions`, and `NOTIFY pgrst, 'reload schema'`), and adding sanitized server-side error logging (`code`, `message`, `details`, `hint` without secrets or lead PII). Live verification confirmed `public.leads` (`1` row) and `public.reports` (`1` row) persisted with matching `lead_id` and server-computed savings (`$120` → `$22.50`, `81.25%`).
- **Privacy, Guardrails & Architecture Decisions:**
  - **Server-Side Recalculation & Atomic Persistence:** `POST /api/reports` (`src/app/api/reports/route.ts`, `src/lib/reports-service.ts`, `src/lib/reports-schema.ts`) validates payloads with Zod, enforces request size bounds and persistent file-locked IP rate limits (`10` requests / `10` min via `src/lib/reports-guard.ts`), recalculates all 5 optimization strategies server-side via the deterministic engine (ignoring client-submitted totals), and inserts into `public.leads` and `public.reports` atomically via Supabase RPC using server-only `SUPABASE_URL` and `SUPABASE_SECRET_KEY`.
  - **Strict Public Report Allowlist & 404 Handling:** `src/lib/public-reports.ts` queries only `public.reports` using `PUBLIC_REPORT_SELECT_COLUMNS` (never querying `public.leads`, `id`, or `lead_id`), validates UUID format before querying, strips any unexpected properties via `sanitizePublicReportRow`, and renders a clean 404 (`notFound()` + `src/app/report/[shareId]/not-found.tsx`) for invalid or unknown `shareId` values.
  - **Next.js 16 Cache Components Compatibility:** Updated `/report/[shareId]/page.tsx`, `opengraph-image.tsx`, and `twitter-image.tsx` to omit `export const runtime`, call `await connection()`, and wrap dynamic Supabase reads inside `<Suspense>` so `npm run build` succeeds under `cacheComponents: true`.
  - **Transactional Email Delivery & Deduplication:** `src/lib/email-service.ts` and `src/lib/email-template.ts` build a responsive HTML report email from server-computed savings and the shareable `/report/[shareId]` URL, sent via Resend only after Supabase persistence succeeds. `src/lib/reports-guard.ts` enforces deterministic SHA-256 `emailDispatches` deduplication (`15`-minute window, `30`-second in-flight lock) plus Resend `idempotencyKey: "tokenmeter-report-<shareId>"`. Failed email sends release the lock for retries while preserving the saved Supabase report and shareable link, and the UI distinguishes email sent vs failed without falsely claiming inbox delivery merely because Resend queued the request.
- **Trade-offs & Limitations:**
  - **Resend Test Sender Restriction:** Using Resend's default onboarding/test sender (`onboarding@resend.dev`) or an unverified sender restricts delivery to the Resend account owner's verified email address. Production delivery to external lead emails requires verifying a custom domain (SPF/DKIM DNS records) in Resend and configuring `RESEND_FROM_EMAIL` on that domain.
  - **Asynchronous Delivery Acceptance:** Resend API acceptance confirms queueing, not final recipient inbox placement (bounce/delivery tracking would require webhook integration).
  - **Single-Instance File Locks:** `src/lib/reports-guard.ts` uses local filesystem locking for rate limits and duplicate-email prevention; multi-instance serverless deployments should back rate limits and dispatch locks with shared storage (e.g., Redis or Postgres).
  - **Remaining Pending CTAs:** `"Book a Call with Meterline"` (`> $1,000/mo`) and `"Notify Me When Prices Drop"` (`< $50/mo` or already optimized) still disclose pending backend integrations.
- **Files Changed:** `.env.example`, `package.json`, `package-lock.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/api/reports/route.ts`, `src/app/report/[shareId]/{page,not-found,opengraph-image,twitter-image}.tsx`, `src/components/calculator/SavingsCtaSection.tsx`, `src/components/report/PublicReportView.tsx`, `src/lib/{extraction-guard,supabase-server,reports-schema,reports-guard,reports-service,public-reports,report-og,email-service,email-template}.ts`, `supabase/migrations/20261217_create_leads_and_reports.sql`, `tests/{reports,public-report,email-reports}.test.ts`, `BUILD_LOG.md`, `README.md`, `TESTS.md`.
- **Verification:** `npm run lint`, `npm run typecheck`, `npm test` (`64` passed across `14` test files, `0` failed, `0` skipped), and `npm run build` passed.
