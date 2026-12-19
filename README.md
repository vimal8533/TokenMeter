# TokenMeter — LLM Cost Optimizer

TokenMeter is a workload-based cost estimator for technical teams choosing and operating large language models. It is aimed at CTOs, engineering leads, and technical founders who need to compare model spend, inspect optimization assumptions, and share a cost estimate before changing production traffic.

**Live deployment:** [https://token-meter-phi.vercel.app/](https://token-meter-phi.vercel.app/) — verified reachable with HTTP 200 in the final readiness pass.

**Repository:** [https://github.com/vimal8533/TokenMeter](https://github.com/vimal8533/TokenMeter) — verified reachable with HTTP 200 in the final readiness pass.

## What it does

- Configure and persist multiple workloads in the browser, or use server-side Gemini to extract fields from a description. Manual entry remains available when AI is not configured or fails.
- Estimate monthly and annual cost from the maintained six-provider catalog. Pricing is not fetched live; see [PRICING_SOURCES.md](PRICING_SOURCES.md) for provider references and verification notes.
- Compare five deterministic strategies: model switching, prompt caching, batch processing, dynamic routing, and optional committed capacity. Quality tiers are estimates, not prompt-evaluation guarantees.
- Save server-recalculated reports, email a report link, and share an anonymized public report with dynamic social preview images.
- Submit a Meterline consultation request or register interest in price drops. Consultation requests do not book a meeting. Price-alert signups are stored, but automatic price monitoring and notification delivery are not implemented.

## Technology

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Recharts, Zod, Google Gemini (`@google/genai`), Supabase PostgreSQL, and Resend. See [ARCHITECTURE.md](ARCHITECTURE.md) for system design and operational limitations.

## Local setup

Requirements: Node.js 22 (the CI workflow uses Node 22) and npm.

```bash
npm ci
```

Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`; macOS/Linux: `cp .env.example .env.local`) and fill only the variables needed for the integrations you enable. `.env.local` is ignored by Git. Keep all credentials server-side; never prefix secrets with `NEXT_PUBLIC_`.

| Variable | Requirement and purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Set to the canonical HTTPS app URL in production; used for metadata and absolute report email links. |
| `SUPABASE_URL` | Required for report/conversion persistence and database-backed security guards. |
| `SUPABASE_SECRET_KEY` | Required server-only Supabase secret key for privileged persistence and RPC calls. |
| `GEMINI_API_KEY` | Required only to enable AI workload extraction. |
| `GEMINI_MODEL` | Optional; defaults to `gemini-3.5-flash-lite` and must be in the server allowlist. |
| `GEMINI_DAILY_SPEND_CAP_USD` | Optional lower cap; the implementation never permits more than $5 per UTC day. |
| `RESEND_API_KEY` | Optional; enables transactional email after successful persistence. |
| `RESEND_FROM_EMAIL` | Optional with Resend; use a sender on a verified domain for external recipients. |
| `METERLINE_CALENDAR_URL` | Optional external scheduling link shown after a consultation request is saved. |

`NEXT_PUBLIC_APP_NAME` is present in `.env.example` but is not currently read by application code. Missing Gemini or Resend configuration disables those integrations; missing Supabase configuration causes guarded persistence/AI actions to fail safely. Manual calculator entry remains available.

Apply the four SQL files in `supabase/migrations/` in filename order to the intended Supabase project before enabling production persistence: the lead/report schema, conversion tables, security guards, and privilege correction. The last migration revokes direct access from `PUBLIC`, `anon`, and `authenticated`; do not expose the Supabase secret to browser code.

Run the app and checks:

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run start
```

## Deployment (Vercel)

1. Import the GitHub repository into Vercel and use the Next.js preset, Node.js 22, `npm ci` for installation, and `npm run build` for the production build.
2. Apply and verify the Supabase migrations before directing traffic to a production deployment.
3. Add the environment variables above in Vercel's project settings for the required environments. Set `NEXT_PUBLIC_APP_URL` to the canonical HTTPS origin and set Supabase/Gemini/Resend secrets as server environment variables only.
4. Configure a verified Resend sending domain if report or confirmation emails must reach arbitrary recipients. Set `RESEND_FROM_EMAIL` to that domain. Test report save, public sharing, API failure behavior, and optional conversion flows on the deployed preview before promoting it.

This repository contains deployment instructions, not evidence of a completed Vercel deployment. CI configuration is in [.github/workflows/ci.yml](.github/workflows/ci.yml); GitHub Actions has not been represented here as passing unless a run is linked.

## Five technical trade-offs

1. **Maintained pricing catalog over live price discovery:** estimates remain deterministic and auditable, but require careful source updates and can lag provider changes.
2. **Browser local storage over accounts:** workload drafts work without login or a database round trip, but do not sync across browsers/devices and can be cleared by the user.
3. **Server recalculation over trusting browser totals:** persisted reports reflect validated server calculations, at the cost of duplicated calculation work and an API round trip.
4. **PostgreSQL-backed atomic guards over process memory:** concurrent app instances share rate, spending, and deduplication state; protected operations depend on Supabase and fail closed when it is unavailable. Conservative Gemini reservations may temporarily underuse the daily cap when usage reconciliation is missing.
5. **Inline Resend dispatch over a background queue:** fewer moving parts and immediate status feedback, but provider latency can extend a request, and API acceptance is not proof of inbox delivery.

## Screenshots and demo

-## Screenshots

### Homepage
![TokenMeter Homepage](screenshots/homepage.png.png)

### Workload Calculator
![Workload Calculator](screenshots/calculator.png.png)

### Optimization Results
![Optimization Results](screenshots/optimization-results.png.png)

### Public Savings Report
![Public Savings Report](screenshots/public-report.png.png)

## Demo Video

Watch the complete TokenMeter demonstration, including AI workload extraction, cost calculation, model recommendations, optimization strategies, and public report sharing.

[Watch Project Demo Video](https://drive.google.com/file/d/1YHAehqbYk0EQEhVBZGl81VaBJvwjsqPL/view?usp=sharing)

- Genuine customer interviews: **Pending; no interview evidence is claimed**.

No application screenshot files or demo-video URL were available in the repository during this readiness pass. Do not treat illustrative sample-report figures as customer results.

## Project documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — system diagram, flows, controls, scaling plan, limitations.
- [BUILD_LOG.md](BUILD_LOG.md) — dated development milestones and verified checks.
- [TESTS.md](TESTS.md) — test inventory and latest recorded results.
- [PROMPTS.md](PROMPTS.md) — extraction prompt, schema, and guardrails.
- [PRICING_SOURCES.md](PRICING_SOURCES.md) — official pricing evidence for all 19 verified models across 6 providers.
- [MODEL_TIERS.md](MODEL_TIERS.md) — task-specific quality-tier evidence.
- [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), [METRICS.md](METRICS.md) — explicitly hypothetical go-to-market, economics, and proposed measurement.
- [RETRO.md](RETRO.md) — evidence-based retrospective draft with personal-input markers.
- [LANDING_COPY.md](LANDING_COPY.md) — landing-page copy.
