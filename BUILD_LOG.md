# Build Log — TokenMeter

This document tracks development progress across project phases. Update entries only after work is completed and verified.

## Phase Checklist

- [x] Phase 1: Project Initialization
- [x] Phase 2: Landing Page & `/calculator` Placeholder Route
- [x] Day 1 Calculator Form & Verified Cost Estimation (`src/app/page.tsx`, `src/data/pricing.ts`)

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
  - Simplified `src/app/page.tsx` into a Tailwind-styled TokenMeter workload calculator form with `AI Provider` (`OpenAI`, `Google`, `Anthropic`), `AI Model`, `Monthly API requests`, `Input tokens per request`, `Output tokens per request`, `Repeated Prefix Percentage` (0–100 validation), and `Batch Eligible Percentage` (0–100 validation).
  - Added `src/data/pricing.ts` and `PRICING_SOURCES.md` using official provider pricing pages verified on `2026-12-15` (`GPT-4o` and `GPT-4o mini` priced; deprecated/retired/unlisted models marked unavailable with an explanatory message).
  - Added USD input cost, output cost, total monthly cost, and yearly cost display below the form.
- **Known Gaps / Open Items:**
  - Only 7 of 9 requested workload fields exist on `src/app/page.tsx`; `Task Type` and `Quality Requirement` are not yet implemented.
  - 7 of the 9 dropdown models (`o3-mini`, `Gemini 2.5 Pro`, `Gemini 2.5 Flash`, `Gemini 2.0 Flash`, `Claude 3.7 Sonnet`, `Claude 3.5 Haiku`, `Claude 3 Opus`) do not have active official pricing on current provider pages and display an unavailable-pricing notice.
  - Numeric token/request fields rely on HTML `min="0"` and coerce blank values to `0` without JS-side empty/negative error messages.
- **Files Changed:** `.env.example`, `.gitignore`, `BUILD_LOG.md`, `LANDING_COPY.md`, `PRICING_SOURCES.md`, `README.md`, `next.config.ts`, `package.json`, `package-lock.json`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/calculator/page.tsx`, `src/components/*`, `src/data/*`, `src/lib/.gitkeep`, `src/types/*`, `tests/.gitkeep`.
- **Verification:** `npm run lint`, `npm run typecheck`, `npm run build`, and token/cost calculation script checks passed.
