# TokenMeter Architecture

## System diagram

```mermaid
flowchart LR
  U[Visitor / analyst browser]
  subgraph Next[Next.js App Router]
    UI[Landing, calculator, sample and report pages]
    CALC[Client calculator and deterministic optimizer]
    API[Server Route Handlers]
    GUARD[Server validation, rate and duplicate guards]
    SERVICE[Server report and conversion services]
  end
  CAT[Versioned model and pricing catalog]
  GEM[Google Gemini API]
  DB[(Supabase PostgreSQL)]
  MAIL[Resend API]
  CAL[Optional external Meterline calendar]
  U --> UI
  UI --> CALC
  CALC --> CAT
  CALC -->|POST description| API
  API --> GUARD
  GUARD -->|reserve / reconcile RPC| DB
  API -->|bounded extraction request| GEM
  GEM -->|structured JSON| API
  API -->|validated workloads| CALC
  CALC -->|workloads and settings| API
  API --> SERVICE
  SERVICE -->|server recalculation, atomic persistence| DB
  SERVICE -->|optional transactional email| MAIL
  DB -->|allowlisted report fields| UI
  SERVICE -->|optional URL only| CAL
```

## End-to-end data flow

1. The browser configures one or more workloads. The calculator persists editable workload inputs in browser `localStorage`; this is local to that browser and is not an account or cross-device sync system.
2. Optional plain-language extraction posts a description to `/api/extract-workload`. The server validates the request, reserves rate and spending capacity, calls Gemini, validates structured output with Zod, reconciles reported usage when available, and returns workload fields. Missing numbers remain blank for manual completion. The Gemini key and provider call remain server-side.
3. Cost calculation and the five optimization stages run deterministically in the application using the catalog in `src/data/pricing.ts`. The sequence is model switching, caching, batch processing, dynamic routing comparison, then optional committed capacity. Routing competes with full switching, and the final capacity check is non-stacking. The engine preserves intermediate totals so reported savings reconcile to baseline minus final optimized cost.
4. On report save, consultation, or price-alert signup, the browser submits inputs, not trusted totals. The server validates and recalculates. Reports persist a lead and report atomically through `create_lead_and_report`; conversion requests are inserted into their respective tables. Persistent request-deduplication RPCs protect writes.
5. Public report rendering reads only an explicit report-column allowlist and sanitizes the result. Lead contact details are excluded. Invalid or missing share IDs return the not-found view. Email is attempted after report persistence; Resend acceptance is reported as queued/accepted, not confirmed inbox delivery. A calendar URL is optional and opens an external scheduler; the request itself is not a booking. Price-alert signups are stored, but automated price monitoring and notifications are not implemented.

## Stack and rationale

- **Next.js App Router, React, TypeScript:** one application for server-rendered report pages, interactive calculator components, and same-origin Route Handlers. Client code stays around interactive state; pages and integrations can execute on the server.
- **Tailwind CSS 4:** existing utility-based design system without another UI dependency.
- **Supabase PostgreSQL:** durable shared state for rate windows, Gemini reservations, duplicate keys, leads, reports, consultations, and price-alert signups. SQL transactions and RPCs coordinate work across application instances.
- **Google Gemini (`@google/genai`):** extracts workload fields from natural language; it does not choose prices or calculate savings.
- **Zod:** validates untrusted request bodies and model output at API boundaries.
- **Recharts:** responsive charts for spend trajectories and savings breakdowns; imported lazily on the client.
- **Resend:** optional transactional email delivery after a successful database write.
- **Node's built-in test runner and ESLint:** no additional test framework dependency.

## Deterministic optimization pipeline

Pricing lookup uses explicit model IDs and stored per-million input/output rates. Baseline monthly cost is `(monthly requests × average input tokens × input rate + monthly requests × average output tokens × output rate) / 1,000,000`. Yearly cost multiplies by 12. The optimizer evaluates only catalog alternatives that satisfy task-specific quality, capability, and context constraints. It then applies model switching, prompt caching (including cache-prefix minimums and stated hit assumptions), provider-supported batch pricing, dynamic routing as an alternative to full switching, and opt-in committed capacity. These estimates depend on catalog data and user inputs; quality tiers and savings are not production prompt-evaluation results or provider invoices.

## Gemini cost and latency controls

The extraction route accepts descriptions up to 3,000 characters and request bodies up to 16 KiB, restricts the configured model to an allowlist, requests JSON Schema output, caps output at 1,200 tokens, and uses a 15-second abort timeout. It reserves a conservative maximum request amount against the global UTC-day budget (hard ceiling $5) before calling Gemini. PostgreSQL advisory and row locks serialize reservations; usage metadata reconciles the reservation after a response. IP rate limiting is 10 requests per 10 minutes. If the guard database is unavailable, extraction fails closed while manual entry remains available. A timeout or response without usable usage metadata can leave the conservative reservation counted for that UTC day; the cap is protected at the expense of potentially underusing that day's budget.

## Database, API, security, and email

The four migrations create eight application tables: leads, reports, consultation requests, price-drop alerts, and four security/deduplication tables. RLS is enabled, direct table access is revoked from `PUBLIC`, `anon`, and `authenticated`, and server-only `service_role` access is retained. Six RPCs support atomic lead/report creation and rate, reservation, reconciliation, and deduplication guards. The server-only Supabase client reads `SUPABASE_URL` and `SUPABASE_SECRET_KEY`; no browser client is used for privileged data. Route handlers validate, limit body sizes where applicable, rate-limit requests, recalculate submitted workloads server-side, and return sanitized errors. Resend credentials are server-side; email failure does not roll back a saved report. The source tree and test suite establish these controls, but this documentation pass did not re-query production database permissions or exercise live provider calls.

## Scaling toward 10,000 reports per day

10,000 saves/day averages about 0.12 saves/second, but peak traffic and email latency matter more than the average. The current shape is a reasonable prototype: deterministic calculations are inexpensive, writes are indexed, lead/report creation is transactional, and rate/dedup state is shared in PostgreSQL. Before treating this target as supported, load-test burst patterns and database connection behavior; use Supabase's pooled connection endpoint, review query plans and index selectivity, bound retention for security records, and monitor RPC latency, lock waits, error rates, and Resend responses. Move email dispatch to a durable queue/outbox so a slow email provider does not extend the save request. Add caching for immutable public report reads and generated social images only after confirming safe cache headers and invalidation. Add alerting and a tested restore plan. These are scaling recommendations, not features currently claimed as implemented; no 10,000-report load test or capacity benchmark is recorded.

## Limitations and trade-offs

- Prices and provider capabilities are a maintained catalog, not live price discovery. Entries with unresolved official billing ambiguity remain unpriced; source and verification dates are documented separately.
- Quality tiers are estimates from documented capabilities and internal classifications, not benchmark guarantees. Teams should evaluate representative prompts.
- Local storage is simple and private to the device, but has no login, sync, or server-side draft recovery.
- Persistent database guards make concurrency decisions shared across instances, but introduce database availability and latency dependencies; fail-closed behavior can temporarily disable protected submissions.
- Report saves and optional Resend dispatch currently share a request path, so email latency can affect response time. Resend acceptance does not prove delivery.
- Existing tests are deterministic unit/integration-style tests using controlled dependencies; they do not establish production database permissions, live Gemini/Resend behavior, or peak capacity. Historical project notes record user-confirmed RPC ACL checks, but table permissions and concurrency behavior were not independently re-verified for this document.
