# TokenMeter

An LLM Cost Optimizer web application built with Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, Zod, and server-side Google Gemini extraction.

## Completed Features

- **Multi-Workload Cost Calculator:** Configure one or more independent AI workloads with 9 validated fields (`AI Provider`, `AI Model`, `Monthly API requests`, `Input tokens per request`, `Output tokens per request`, `Task Type`, `Quality Requirement`, `Repeated Prefix Percentage`, and `Batch Eligible Percentage`) plus automatic `localStorage` persistence (`src/lib/storage.ts`).
- **6-Provider Model Catalog (`2026-12-18`):** 16 priced models plus one explicitly unavailable DeepSeek alias across OpenAI, Anthropic, Google Gemini, Mistral AI, DeepSeek, and Together AI (`src/data/pricing.ts`, `PRICING_SOURCES.md`).
- **Plain-English AI Workload Extraction (`/api/extract-workload`):** Uses `@google/genai` server-side with `GEMINI_API_KEY`, bounded request/output sizes, Zod schema validation, database-backed IP throttling and atomic `$5.00/day` spend reservations (`src/lib/extraction-guard.ts`), `AI inferred` badges, and strict unavailable-model warnings without silent replacement.
- **Task-Specific Model Quality Tiers (`MODEL_TIERS.md`):** Deterministic `Frontier` / `Good` / `Basic` classifications across all 6 task types, decoupled from provider pricing tiers (`src/lib/model-tiers.ts`).
- **5-Strategy Non-Double-Counted Optimization Pipeline:**
  1. **Model Switching (`src/lib/recommendations.ts`):** Up to 3 cheaper verified alternatives meeting task quality and capability requirements.
  2. **Prompt Caching (`src/lib/prompt-caching.ts`):** Applies verified cached read rates, minimum prefix floors (`64`–`4,096` tokens), write multipliers (`1.25x` / `1.0x`), and a disclosed `80%` cache-hit assumption on repeated prefixes.
  3. **Batch Processing (`src/lib/batch-processing.ts`):** Applies verified batch discounts while stacking only where officially supported (Anthropic) and keeping output costs/traffic splits isolated elsewhere.
  4. **Dynamic Routing (`src/lib/dynamic-routing.ts`):** Configurable split (default `70%` simple / `30%` complex assumption) comparing split routing (with recalculated caching and batch) against Full Model Switching and rejecting routing when Full Switching is cheaper.
  5. **Committed Capacity (`src/lib/committed-capacity.ts`):** Opt-in, disabled-by-default illustrative flat `20%` list-price discount evaluated on a non-stacking basis against caching and batch savings.
- **SaaS Multi-Screen Workflow:** Connected conversion landing page (`/`) with illustrative demo preview, dedicated workspace (`/calculator`) stepping cleanly between workload configuration, interactive Optimization Results dashboard (with 12-month Spend Trajectory Chart, Strategy Contribution Chart, per-workload table, and expandable 5-strategy accordions), Save & Share (`/calculator`), `/sample-report`, and anonymized `/report/[shareId]` pages.
- **Savings Visualization & Conversion Backends:** Responsive Recharts **12-Month Spend Trajectory Chart** (`src/components/calculator/SpendTrajectoryChart.tsx`), **Savings Breakdown Chart** (`src/components/calculator/SavingsBreakdownChart.tsx`), standardized USD formatting (`formatUsd`), and threshold-driven next-step collection backed by `POST /api/consultations` (Meterline consultation request persistence with duplicate prevention) and `POST /api/price-alerts` (price-drop alert signup persistence with duplicate prevention) in Supabase (`supabase/migrations/20261218_create_conversion_tables.sql`). Automatic meeting booking and scheduled background price monitoring are not yet implemented.
- **Saved Reports & Public Sharing:** Server-side Supabase persistence via `POST /api/reports` (`public.leads` and `public.reports` inserted atomically via RPC with server-side cost recalculation and IP rate limiting), privacy-allowlisted public report pages at `/report/[shareId]` (`src/app/report/[shareId]/page.tsx`), `Copy Report Link`, `Share`, and `View Report` actions, clean 404 handling, and dynamic Open Graph / Twitter cards.
- **Transactional Report Emails:** Post-save Resend HTML report emails (`src/lib/email-service.ts`, `src/lib/email-template.ts`) featuring server-calculated savings and a direct `View Full Report` link, with SHA-256 duplicate-submission protection and fail-safe preservation of the saved report if email delivery fails.

## Pending Automation & Operational Notes

- **Conversion Collection vs Automation:** `POST /api/consultations` and `POST /api/price-alerts` persist validated consultation requests and price-alert signups in Supabase with optional Resend acknowledgment emails; automatic calendar booking and scheduled background price-change monitoring/alerting are not implemented yet.
- **Optional External Scheduling Link:** Set `METERLINE_CALENDAR_URL` in `.env.local` if you want consultation confirmations to include an external booking calendar link.

## Tech Stack

- **Framework:** Next.js `16.5.1` (App Router)
- **UI & Charts:** React `19.3.1`, Tailwind CSS `4.3.3`, Recharts `3.11.3`
- **Language & Validation:** TypeScript `^5`, Zod `^4.6.7`
- **AI Extraction:** `@google/genai` (server-side only)
- **Database & Email:** `@supabase/supabase-js` `^2.120.1` (server-only), `resend` `^6.48.0` (server-only)
- **Linting & Testing:** ESLint (`eslint-config-next`), `node --test`

## Project Structure

```text
.
├── public/               # Static assets
├── src/
│   ├── app/              # App Router pages, layouts, /report/[shareId], and /api/{extract-workload,reports}
│   ├── components/       # UI, calculator, and public report components
│   ├── data/             # Verified 6-provider model catalog and pricing data
│   ├── lib/              # Deterministic 5-strategy engine, Supabase/Resend services, privacy allowlists, guardrails, storage
│   └── types/            # Shared TypeScript interfaces and types
├── supabase/
│   └── migrations/       # Reproducible SQL migrations for leads, reports, and atomic RPC
├── tests/                # Unit tests across 15 test suites (69 passing tests)
├── .env.example          # Environment variable template (no real secrets)
├── BUILD_LOG.md          # Chronological development log and decisions
├── MODEL_TIERS.md        # Task-specific quality tier classifications & evidence
├── PRICING_SOURCES.md    # Official provider pricing URLs, caching, batch & commitment rules
├── PROMPTS.md            # Gemini extraction prompt, schema, and guardrails
├── TESTS.md              # Automated test suite inventory and latest verified run
└── package.json          # Project dependencies and scripts
```

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from the template and configure your server-side credentials:

   ```bash
   cp .env.example .env.local
   ```

   - **Gemini extraction:** Set `GEMINI_API_KEY="your-key-here"` in `.env.local` (never commit `.env.local`). Optionally adjust `GEMINI_MODEL` (defaults to `gemini-3.5-flash-lite`) or `GEMINI_DAILY_SPEND_CAP_USD` (hard-capped at `$5.00`/day).
   - **Supabase persistence and security guards:** Set `SUPABASE_URL` and server-only `SUPABASE_SECRET_KEY`. Apply the migrations in `supabase/migrations/` in date order, including `20261219_create_security_guards.sql` and `20261220_revoke_untrusted_table_privileges.sql`, in your Supabase project SQL editor. AI extraction and report/conversion writes fail closed until the security functions are installed.
   - **Resend report emails:** Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Note: Resend's test/onboarding sender (`onboarding@resend.dev`) only delivers to the Resend account owner's verified email address; sending reports to arbitrary external recipients in production requires verifying a custom sending domain in Resend (SPF/DKIM) and setting `RESEND_FROM_EMAIL` to an address on that domain.

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint checks
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm test` — Run all unit tests (`tests/*.test.ts`)
