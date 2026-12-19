# TokenMeter Project Retrospective

These drafts use facts available in source files, `BUILD_LOG.md`, and Git history. They do not assert private feelings or events the project record cannot establish. Replace each **Author input needed** note with your own account before submitting this reflection.

## 1. Hardest bug and debugging process

The clearest high-impact bug in the project history was report creation failing because the application generated base64url text share IDs while the Supabase `reports.share_id` column was a UUID. The Build Log records the initial API failure as `PGRST202` while the live schema inspection separately exposed the type mismatch. The debugging process was useful because it checked both the missing RPC and the actual database column rather than treating the first error as the only defect. The fix changed ID generation to `crypto.randomUUID()`, changed the migration RPC parameter to `uuid`, removed the obsolete text overload, set a controlled `search_path`, and added schema reload notification. Tests then covered UUID shape, atomic insert success, missing RPC, malformed results, and persistence errors. The record also says a live save verified matching lead/report IDs and server-calculated totals.

This is a source-supported account of the technical investigation, not a claim about the author's emotional experience. **Author input needed:** What made this issue hardest for you personally, what did you inspect first, and what would you do differently the next time a production integration disagrees with local types?

## 2. A reversed engineering decision

The early implementation used file-backed locks and local files for request limits, daily Gemini spend accounting, and duplicate protection. This was convenient for a single development process and allowed deterministic tests with temporary state paths, but it did not coordinate independent serverless instances. The final runtime path now uses Supabase RPCs: IP keys are hashed, PostgreSQL advisory/row locks serialize rate and spend reservations, and a persistent deduplication table prevents duplicate writes. The optional file-backed path remains available to injected tests; production calls use the database path and fail closed if required database protection is unavailable.

The decision reversed was treating local filesystem state as suitable for deployed production enforcement. The database migration and the current `database-guards.ts`, `extraction-guard.ts`, and `reports-guard.ts` paths are evidence of that change. A trade-off followed: production checks now depend on Supabase availability and add a database round trip, while gaining shared state across application instances. The conservative Gemini reservation can also consume budget headroom for the rest of a day if usage reconciliation cannot complete.

**Author input needed:** Was there a particular deployment failure, review comment, or capacity concern that prompted the change? The repository shows the architectural result, not the author's original trigger or timing.

## 3. Evolution of the AI extraction prompt

The current prompt is generated in `src/lib/extraction-schema.ts`, not maintained as a free-form static string. It injects the supported model catalog and allowed provider, task, and quality values at request time. Its rules now address multi-workload descriptions, preservation of explicitly requested model names, exact catalog matching, missing critical numbers as `null`, explicit marking of contextual inference, and prohibition on returning cost estimates. Zod validates the structured response before it becomes calculator state. The conversion step keeps unavailable user-requested models visible and leaves missing numeric inputs blank instead of silently substituting models or inventing usage.

The version history shows prompt/schema work entering with the calculator and AI intake milestone and later being maintained alongside the catalog. `PROMPTS.md` documents the output schema and reasoning. These safeguards separate language-model interpretation from deterministic pricing: Gemini extracts workload fields, while the local catalog and calculation code determine costs. Prompt quality still cannot ensure a user's description is complete or that an inferred task classification is right, so inferred fields are surfaced for human review.

**Author input needed:** Add one genuine example of prompt wording that changed after a bad extraction, test case, or manual review. The repository supports the current prompt rules but does not preserve a complete iteration diary or real user prompt examples.

## 4. AI coding tools, limitations, and mistakes

The original Build Log discloses Antigravity assistance for scaffolding, React/TypeScript work, pricing-source review, backend integrations, tests, and verification. Codex assistance is also part of the later documented project work. These tools can accelerate repetitive implementation and help trace code across modules, but their output still needs verification against the installed framework version, database schema, provider sources, and actual test results. The commit history and Build Log record concrete mistakes that illustrate this: a real Gemini API key was once placed in `.env.example` and then replaced with a placeholder; the report ID representation disagreed with the UUID database column; a Recharts v3 tooltip type mismatch needed correction; and parallel extraction tests showed transient Windows lock contention before a rerun passed.

The project addressed these through secret scanning/review, schema inspection, explicit typed adapters, and tests around failure cases. However, passing local tests does not prove live permissions, provider pricing, email delivery, or serverless capacity. Automated suggestions can also make obsolete assumptions sound plausible, especially when framework APIs or provider models change. Every claim in the final assignment should therefore be traceable to source, an official provider document, a test, or a clearly marked hypothesis.

**Author input needed:** Confirm the exact tools and versions you personally used, which AI suggestions you rejected, and whether other assistants or code-generation tools should be disclosed. The Build Log names Antigravity; Codex is evidenced in later assistance, but the author's complete tool-use account is not available here.

## 5. Self-assessment

Repository evidence suggests several strengths in engineering discipline: the project has a staged deterministic optimizer, explicit model/task capability filters, input validation, server-side recalculation, privacy allowlists, database-backed abuse controls, error-path tests, and CI commands for lint, typecheck, tests, and build. The UI work preserves manual entry when extraction is unavailable and reports Resend queue/failure states without claiming delivery. Product thinking is visible in the distinct calculator, shareable report, consultation request, and low-savings signup paths, alongside documentation that distinguishes a consultation request from an actual booking and a stored price alert from automated monitoring.

The evidence also points to unfinished work: the supplied production URL was reachable and displayed the deployed application during the final readiness pass, but recorded real customer interview evidence is absent, no analytics implementation is established, and database/provider operations still need ongoing verification. The pricing catalog requires ongoing source review, and quality tiers need customer-specific evaluation. This is an artifact-based assessment, not a score of the author's personal discipline, collaboration, visual judgment, or decision-making under pressure.

**Author input needed:** Add your own ratings and examples for discipline, code quality, design, problem-solving, and product thinking. Include one specific strength, one mistake you own, one feedback example, and one change you would make to your next project. Do not submit this paragraph as a personal claim until you have supplied those details.
