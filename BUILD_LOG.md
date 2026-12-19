# Build Log — TokenMeter

This document tracks development progress across project phases. Update entries only after work is completed and verified.

## Phase Checklist

- [x] Phase 1: Project Initialization
- [x] Phase 2: Landing Page & `/calculator` Placeholder Route
- [x] Day 1: Workload Calculator, Official Pricing Lookup, Input Validation & B2B UI
- [x] Day 2: Multi-Workload, 6-Provider Catalog, Gemini Intake, 5-Strategy Optimization Pipeline, Chart & Dynamic CTA
- [x] Day 3: Supabase Report Persistence, Shareable Public Reports & Resend Email Delivery
- [x] Day 4: End-to-End Verification, Conversion Guardrails, Pricing Audit & Wrap-Up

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

---

## SaaS UI/UX Redesign & Conversion Backend Integration

- **Summary:** Redesigned TokenMeter into a cohesive light-mode `#F8FAFC` / `#FFFFFF` / `#0F172A` / `#059669` B2B SaaS interface using `Inter` and `Source Code Pro` across five connected screens (`/` Landing Page, `/calculator` Cost Calculator -> Optimization Results -> Save & Share, and `/report/[shareId]` + `/sample-report` Public Reports) while preserving all existing deterministic optimization logic, Gemini extraction, Supabase reports, and Resend email workflows.
- **Redesigned Screens & Navigation:**
  - **Design System & Shared Chrome:** Configured optimized Google Fonts (`Inter`, `Source Code Pro`) in `src/app/layout.tsx`, light-mode tokens and reduced-motion rules in `src/app/globals.css`, geometric navy/emerald `BrandLogo`, zero-dependency Lucide-style icons (`src/components/ui/Icons.tsx`), accessible hover/focus tooltips (`Tooltip.tsx`), `LandingNavbar`, sticky 3-step `AppNavbar`, and `SiteFooter`.
  - **Screen 1 — Landing Page (`/`) & Sample Report (`/sample-report`):** Hero `"Spend less on AI. Build more."`, CTAs (`Calculate Your Savings`, `View Sample Report`), embedded `Illustrative Demo Data` 3-workload dashboard preview computed deterministically via `src/data/sample-report.ts`, 6 catalog providers, 3-step How It Works, and 5-question FAQ.
  - **Screen 2 — Cost Calculator (`/calculator`):** Header with `Clear All` confirmation and `Add Workload`, 8/4 desktop grid (`WorkloadDescriptionSection` with `Auto-fill Parameters`, `WorkloadForm` with editable names, tooltips, and live cost badges, sticky `CostAnalysisPanel` Baseline Summary), and empty-state recovery (`Add First Workload`).
  - **Screen 3 — Optimization Results:** 4 KPI cards, 12-month `SpendTrajectoryChart` (`Annual Cumulative` / `Monthly Breakdown` toggle), `SavingsBreakdownChart` (`Monthly` / `Annual` toggle), Per-Workload Optimization Summary table, Top 3 Recommended Models cards, and 5 expandable Strategy Accordions disclosing evaluation order and double-counting prevention.
  - **Screen 4 & 5 — Save/Share & Public Report:** Two-column `SaveShareReportView` distinguishing report persistence vs email queued/failed states, plus `PublicReportView` and `/sample-report` with interactive `ShareReportButton`, strict PII exclusion, and dynamic OG/Twitter images.
- **Business Conversion Backends (`POST /api/consultations`, `POST /api/price-alerts`):** Implemented validated Zod schemas (`src/lib/conversions-schema.ts`), server-side savings recalculation (`src/lib/conversions-service.ts`), IP rate limiting, Supabase persistence (`supabase/migrations/20261218_create_conversion_tables.sql`), and optional Resend confirmations without fake success states.
- **Limitations & Manual Configuration Notes:**
  - `supabase/migrations/20261218_create_conversion_tables.sql` must be executed in the Supabase SQL Editor before live `POST /api/consultations` and `POST /api/price-alerts` requests succeed in production.
  - Google Chrome remote debugging (`DevToolsActivePort`) was unavailable in this environment, so live browser visual screenshots and Lighthouse scores were not captured.
- **Verification:** `npm run lint`, `npm run typecheck`, `npm test` (`68` passed across `15` test files, `0` failed, `0` skipped), and `npm run build` passed.

---

## Day 4: Final Testing, Conversion Guardrails, Security Audit & Pricing Verification

- **Summary (historical):** Tested conversion persistence, duplicate submissions, IP rate limits, server-side calculations, responsive layouts, Gemini/Resend/public-report security, and pricing at that time. Subsequent direct permission checks found table grants not captured by the earlier RLS/policy checks; see the current security status below.
- **Bugs Identified & Fixed (No UI Redesign):**
  - **Duplicate Consultation & Price-Alert Prevention (`src/lib/conversions-service.ts`, `src/app/api/{consultations,price-alerts}/route.ts`, `src/components/calculator/SavingsCtaSection.tsx`):** Added persistent SHA-256 request deduplication locks (`15`-minute window via `reserveEmailDispatch` / `completeEmailDispatch`) before Supabase insertion so rapid or repeated identical submissions return `409 Conflict` without creating duplicate database rows or duplicate Resend emails; lock automatically clears if a DB insert fails. Added HTML entity escaping (`escapeHtml`) on optional confirmation email content and double-submit `loading` guards in React forms.
  - **Mobile Tooltip Viewport Containment (`src/components/ui/Tooltip.tsx`):** Adjusted mobile tooltip positioning (`left-0 max-w-[calc(100vw-2rem)] sm:left-1/2 sm:-translate-x-1/2`) so tooltips inside workload forms do not clip or overflow horizontally on `375px` viewports.
  - **Accurate Non-Overclaiming Status Copy (`src/components/calculator/SavingsCtaSection.tsx`, `src/lib/conversions-service.ts`):** Clarified success messaging to reflect `"signup saved"` / `"signup has been recorded"` rather than implying active background price monitoring or automatic calendar booking.
- **Security, RLS, Server Math & Threshold Audit:**
  - Earlier SQL checks confirmed RLS enabled on the four named tables and no `anon`/`authenticated` policies, but those checks did not establish restricted direct table grants. A later permission audit found direct privileges on the conversion tables. The corrective migration was subsequently reported executed; only the six RPC execute grants have been manually confirmed since then.
  - Verified Zod schemas (`reports-schema.ts`, `conversions-schema.ts`) strip client-submitted financial fields and recompute baseline spend, optimized spend, monthly/annual savings, and percentages deterministically on the server.
  - The earlier tests covered IP rate limits (`10` req / `10` min) and the `$5.00/day` Gemini spend cap. Concurrency reservation results are not carried forward as a current verified status here; zero secret keys were found in `NEXT_PUBLIC_` variables or `"use client"` components.
  - Verified CTA thresholds (`> $1,000/mo` -> Meterline consultation request; `< $50/mo` or `$0` -> Price-drop notification signup; `$50–$1,000/mo` -> Save Your Savings Report) in automated tests.
- **Official Pricing & Capability Audit (`2026-12-18`):**
  - Cross-checked active catalog rates (`src/data/pricing.ts`) against official docs: OpenAI (`gpt-6.3-astra`, `gpt-6.2-sol`, `gpt-6-luna`), Anthropic (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`), Google Gemini (`gemini-4-carbon`, `gemini-4-hydrogen`, `gemini-3.5-flash-lite`), Mistral AI (`mistral-large-4-0`, `mistral-small-4-0-26-03`, `ministral-3-3b-25-12`), and Together AI (`Kimi-K3.1-Pro`, `MiniMax-M3.1-Flash`) match verified specifications.
  - **Flagged Discrepancies & Unsupported Entries:**
    - **DeepSeek live rate delta:** Current DeepSeek pricing docs (`api-docs.deepseek.com/quick_start/pricing`) list `DeepSeek-V4-Pro` at `$0.435` input miss / `$0.003625` cache hit / `$0.87` output and `DeepSeek-V4-Flash` at `$0.14` / `$0.0028` / `$0.28`, lower than our `2026-12-16` snapshot (`$1.32`/`$3.96` peak Pro and `$0.30`/`$1.20` V4.1 Flash); DeepSeek Batch API remains **unsupported** (`null`).
    - **Mistral Small 4 & Ministral 3 (3B):** Cached input pricing remains **unsupported** (`null`).
    - **Together AI (`GLM-5.3` & batch):** Together AI serverless text batch runs at **standard rates (0% discount)**; third-party aggregator snippets show slight `GLM-5.3` drift (`~$1.40`/`$4.40` vs `$1.26`/`$3.96` catalog snapshot).
    - **Retired/Unlisted Models (`GPT-4o`, etc.):** Flagged cleanly by `matchCatalogModel` as `unavailableRequestedModel` warnings without silent substitution.
- **Scope & Limitations (Truthful Disclosure):**
  - Consultation request collection (`POST /api/consultations`) and price-drop alert signup persistence (`POST /api/price-alerts`) are verified and working, **not** automatic calendar meeting booking or scheduled background price-change monitoring/alert dispatch.
  - Chrome remote debugging (`DevToolsActivePort`) was unavailable in this environment, so live browser visual screenshots and Lighthouse audits were not captured.
- **Files Changed:** `src/lib/conversions-service.ts`, `src/app/api/{consultations,price-alerts}/route.ts`, `src/components/calculator/SavingsCtaSection.tsx`, `src/components/ui/Tooltip.tsx`, `tests/conversions.test.ts`, `BUILD_LOG.md`, `README.md`, `TESTS.md`.
- **Verification:** `npm run lint`, `npm run typecheck`, `npm test` (`69` passed across `15` test files, `0` failed, `0` skipped), and `npm run build` passed.

---

## CI and Production Deployment Preparation

- **Date:** 2026-12-18
- **Summary:** Added `.github/workflows/ci.yml` for pushes to `main` and pull requests targeting `main`. The workflow uses Node.js 22, read-only repository permissions, `npm ci`, lint, typecheck, all tests, and production build. It defines no production secrets or deployment steps.
- **Git and Secret Review:** Reviewed the existing dirty working tree (modified pricing/catalog/docs, Gemini and Supabase guard code, migrations, verification SQL, and tests); no files were staged. `.env.local` is ignored by `.gitignore` and is not tracked. Scanned 116 tracked files, 6 untracked project files, and 0 staged files with high-confidence provider credential patterns; no matches were found. No credential values were printed.
- **Deployment Configuration:** No `vercel.json` is present; the app uses the standard Next.js build/start scripts and requires platform configuration through environment variables. Required for protected persistence and guard RPCs: `SUPABASE_URL` and server-only `SUPABASE_SECRET_KEY`. Set `NEXT_PUBLIC_APP_URL` to the production origin. `GEMINI_API_KEY` enables extraction; `GEMINI_MODEL` and `GEMINI_DAILY_SPEND_CAP_USD` are optional (default model and hard-capped `$5/day`). `RESEND_API_KEY` and `RESEND_FROM_EMAIL` enable email delivery; `METERLINE_CALENDAR_URL` is optional. CI does not need these values.
- **Pricing status at the earlier review:** Gemini, Together AI, and DeepSeek had not yet been rechecked. See the follow-up section for official-source results and the unresolved DeepSeek Pro conflict.
- **Security status at the earlier review:** A separate audit had found anon/authenticated table privileges on consultation_requests and price_drop_alerts. The user has since reported successful migration execution and manually confirmed the six RPC grants. Direct table grants/RLS flags and concurrency reservation behavior remain unverified after that migration.
- **Verification:** `npm run lint` passed, `npm run typecheck` passed, `npm test` passed (`72` passed, `0` failed), and `npm run build` passed. The local build emitted the existing Turbopack worker-thread warning on Node `24.16.0`; the CI job is pinned to Node `22`. `git diff --check` passed. GitHub Actions itself has not run because no commit or push was performed.
- **Deployment Status at that review:** CI configuration was ready for review; it had not yet run on GitHub.

## Follow-up: Official Pricing and Security Status

- **Date:** 2026-12-18
- **Google Gemini:** Rechecked the current Google AI Studio pricing page. Gemini 4 Carbon remains `$4.00` input / `$20.00` output / `$0.20` cached input with `$2.00` / `$10.00` batch rates; Gemini 4 Hydrogen is `$1.50` / `$7.50` / `$0.075`, batch `$0.75` / `$3.75`; Gemini 3.5 Flash-Lite is `$0.30` / `$2.50` / `$0.03`, batch `$0.15` / `$1.25`. These are paid Standard rates. Gemini 4 uses implicit caching only, and the current rate card lists no separate cache-write surcharge; 1.25x cache-write pricing is announced effective Jan 12, 2027, so the current estimator uses 1.0x. Gemini 3.5 Flash-Lite explicit caching has `$1.00 / 1M tokens / hour` storage.
- **Together AI:** Official serverless catalog rates remain Kimi K3.1 Pro `$2.00` / `$10.00` (cached `$0.20`), GLM-5.3 `$1.26` / `$3.96` (cached `$0.234`), and MiniMax M3.1 Flash `$0.15` / `$0.60` (cached `$0.015`). Current batch documentation says most serverless models support batch, but only two listed audio models receive a 50% discount. These three text models remain at standard batch rates.
- **DeepSeek:** Its pricing page lists V4 Pro rates, but its routing notice says `deepseek-v4-pro` requests route to V4.1 Flash and are charged at Flash rates. Because official sources conflict, `deepseek-v4-pro` is now unpriced with no cache rate and is excluded from cost optimization. The separate `deepseek-flash` row retains the published peak rates (`$0.30` input / `$1.20` output / `$0.006` cached; off-peak is 50% lower). No conflicting Pro rate is presented as confirmed.
- **Security (user-confirmed):** User reports the corrective migration `20261220_revoke_untrusted_table_privileges.sql` completed successfully and manually verified all six security RPC execution ACLs: false for `PUBLIC`, `anon`, and `authenticated`; true for `service_role`. Direct table grants/RLS state have not been re-queried after migration, and concurrency reservations are not claimed as newly verified in this pass.
- **CI/runtime:** `.github/workflows/ci.yml` targets main pushes and pull requests, runs `npm ci`, lint, typecheck, tests and build with Node 22 and no secrets. Installed Next requires Node `>=20.9.0`, which Node 22 satisfies. GitHub Actions has not run because no commit or push was made.
- **Files changed in this follow-up:** `src/data/pricing.ts`, `src/lib/prompt-caching.ts`, `tests/pricing.test.ts`, `tests/prompt-caching.test.ts`, `tests/batch-processing.test.ts`, `PRICING_SOURCES.md`, `MODEL_TIERS.md`, `README.md`, and `BUILD_LOG.md`.
- **Remaining deployment blockers:** Re-run read-only SQL verification for all eight tables, RLS flags, and direct table privileges after the corrective migration; re-test concurrent spending reservations before claiming that protection verified; obtain unambiguous official billing guidance for the DeepSeek Pro alias if it must be priced; configure production environment variables for enabled features and verify the Resend sender domain for external email; trigger CI through GitHub before release. No commit, push, or deployment was performed.
- **Targeted verification:** `npm run lint` and `npm run typecheck` passed. Three relevant test files (`pricing.test.ts`, `prompt-caching.test.ts`, `batch-processing.test.ts`) passed: 16 tests, 0 failures. A first targeted run exposed two stale pricing expectations; they were corrected before the passing run. Full tests and production build were not rerun because this follow-up limited verification to the affected pricing, caching, and batch logic. GitHub Actions has not run.
- **Git and secret review:** 116 tracked files and 6 untracked files were scanned; `.env.local` remains ignored and untracked. High-confidence token-pattern matches were confined to the `.env.example` placeholder and the email test fixture; no production credential was identified. `git diff --check` passed. No files were staged.

### Loading Feedback and Documentation Completion
- **Date:** 2026-12-19
- **History evidence:** Commit `cd3e6da` is dated 2026-12-18 and adds the navigation progress bar, reduced-motion skeleton shimmer, route loading skeletons, and pending-button spinners. The existing loading behavior does not add artificial delays; the navigation bar waits briefly before appearing and the calculation spinner is limited to asynchronous module loading.
- **Verification:** The 2026-12-18 maintenance run reported `npm run lint`, `npm run typecheck`, `npm test` (`72` passed, `0` failed), `npm run build`, and `git diff --check` passed after the loading changes. Browser access was unavailable, so network-throttled visual verification was not completed. No application tests were rerun during this 2026-12-19 documentation-only update.
- **Documentation updates:** Added `ARCHITECTURE.md` and an evidence-based `RETRO.md`; completed setup/deployment, environment variable, trade-off, and pending media sections in `README.md`; recorded the latest known test inventory/results in `TESTS.md`; corrected the current database-backed Gemini guard description in `PROMPTS.md`.
- **Current limitations:** The supplied production URL was reachable and displayed the deployed application in the final readiness pass. Application screenshots, demo video, recorded customer interview evidence, and a 10,000-report/day load test remain unavailable. Personal reflection details remain marked for author input. Production table permissions and concurrency have not been independently re-queried in this documentation pass. Historic entries above are preserved; early entries that describe file-backed security guards describe the earlier implementation, which was later superseded by the Supabase RPC path.

### Final Submission Readiness Pass
- **Date:** 2026-12-19
- **Responsive fixes:** Reduced spend-chart tick density, shortened strategy chart axis labels, added narrow-screen workload comparison cards for calculator and public reports, improved recommendation text wrapping, stacked consultation/alert actions on mobile, and aligned the site footer for small screens. No pricing, calculations, APIs, database, security, or dependency changes were made.
- **Verification:** `npm run lint` passed; `npm run typecheck` passed; `npm test` passed all 72 tests; `npm run build` passed after allowing the existing Inter Google Font fetch; `git diff --check` passed. The initial sandboxed build could not fetch Google Fonts; the network-enabled retry completed successfully. Visual checks at specific viewport widths were unavailable in the browser tooling, so the responsive changes were not manually inspected at 320/375/390/768/desktop sizes.
- **Submission evidence:** The supplied app and repository URLs returned HTTP 200, and the deployed app page was inspected. No genuine screenshots, demo video, or customer interview evidence were present. `.env.local` is ignored and untracked; no staged files or secrets were found in the pending application diff.
