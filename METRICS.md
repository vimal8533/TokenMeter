# Product and growth metrics

## North Star

Track **weekly qualified consultation requests tied to a completed, server-recalculated savings assessment**. Count a request once after the consultation API successfully persists it; exclude validation failures, duplicate submissions, and failed saves. This is closer to TokenMeter’s B2B lead-generation purpose than page views or raw estimate volume. It measures requested follow-up, not booked meetings, qualified sales acceptance, or revenue.

## Supporting input metrics

1. **Calculation completion rate:** unique calculator starts that reach a completed results view divided by unique starts. Segment manual entry and AI-assisted extraction without recording user-entered descriptions.
2. **Report save/share rate:** completed analyses that successfully create a saved report or produce an explicit share action, divided by completed analyses. Keep report-save and share-link actions separately observable.
3. **Consultation conversion rate:** successful non-duplicate consultation requests divided by eligible high-savings consultation CTA views. Track price-alert submissions separately; they express interest but do not indicate consultation intent or an active automated alert.

## Instrument first

The repository currently has no analytics SDK or event-tracking calls. Instrumentation below is a proposal, not an implemented capability. Start with `calculator_started`, `extraction_succeeded` / `extraction_failed`, `calculation_completed`, `report_saved` (including safe email-queue status), `share_action`, `consultation_cta_viewed`, `consultation_submitted`, and `price_alert_submitted`. Include event outcome, coarse workload count, manual/AI path, and aggregated savings band where useful. Do not send emails, company names, notes, workload descriptions, prompts, or raw report contents to analytics. Decide retention and consent requirements before choosing a vendor or persisting events.

## Decision thresholds

Use these as initial operating rules, not industry benchmarks. After at least 100 calculator starts, a completion rate below 25% should trigger a review of form friction and extraction fallback. After 100 completed analyses, a save/share rate below 10% should trigger review of report value, privacy copy, and CTA placement. After 30 eligible consultation CTA views, a successful request rate below 10% should trigger review of eligibility clarity and form friction. If a channel produces fewer than 20 completed analyses per 100 qualified visits after two cohorts, change its message or stop spending founder time there. Small samples are directional; confirm with user feedback before a major product change.
