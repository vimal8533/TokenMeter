# Build Log — TokenMeter

This document tracks development progress across project phases. Update entries only after work is completed and verified.

## Phase Checklist

- [x] Phase 1: Project Initialization
- [x] Phase 2: Landing Page & `/calculator` Placeholder Route
- [x] Day 1: Workload Calculator, Official Pricing Lookup, Input Validation & B2B UI

---

## AI Assistance Disclosure

AI assistance (Antigravity) was used during Day 1 development to scaffold the Next.js workspace, author and refactor TypeScript/React/Tailwind components, verify official provider pricing pages, run calculation/validation test scripts, and execute lint, typecheck, and production build checks. All code, pricing sources, and verification outputs were reviewed in the workspace.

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
