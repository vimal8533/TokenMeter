# TokenMeter — Build Log

## Project Overview

TokenMeter is an LLM Cost Optimizer designed to help businesses understand their AI API expenses and identify practical ways to reduce costs.

I divided the project into smaller development tasks, starting with the basic calculator and gradually adding AI extraction, optimization strategies, backend services, reporting, and performance improvements.

---

## Day 1 — 2026-12-15

- **Hours worked:** 5 hours

- **Shipped today:**
  - Set up the project using Next.js, TypeScript and Tailwind CSS.
  - Created the TokenMeter landing page.
  - Built the basic workload calculator.
  - Added provider selection, model selection, monthly requests and input/output tokens.
  - Implemented monthly and annual cost calculations.
  - Added basic input validation.
  - Configured GitHub and pushed the initial code.

- **Learned:** Understood how LLM providers charge for input and output tokens and how monthly request volume affects the total cost.

- **Stuck on:** Initially, the project became more complicated than necessary. I decided to simplify the interface and complete the core calculator first. I also faced a README merge conflict while pushing the project to GitHub.

- **Tomorrow:** Add multiple workloads, improve the pricing catalog and start working on optimization strategies.

---

## Day 2 — 2026-12-16

- **Hours worked:** 5 hours

- **Shipped today:**
  - Added support for multiple workloads.
  - Implemented task type and quality requirement fields.
  - Expanded the pricing catalog to six AI providers.
  - Added local storage to preserve workload information.
  - Integrated Gemini for plain-English workload extraction.
  - Implemented structured output validation and editable extracted fields.
  - Added manual input fallback.
  - Implemented model recommendations and five optimization strategies.
  - Added savings charts and workload-based recommendations.

- **Learned:** Realized that choosing the cheapest model is not always the right solution. Task complexity, quality requirements and provider capabilities are also important. Understood how caching, batching and routing can reduce API expenses.

- **Stuck on:** Selecting suitable models and combining multiple optimization strategies without counting the same savings twice. Also worked through numeric input validation and chart-related TypeScript issues.

- **Tomorrow:** Implement database storage, email delivery and public report sharing.

---

## Day 3 — 2026-12-17

- **Hours worked:** 5 hours

- **Shipped today:**
  - Connected Supabase to store leads and savings reports.
  - Integrated Resend for transactional emails.
  - Implemented unique report identifiers.
  - Added public report pages.
  - Implemented report sharing and social preview images.
  - Added server-side validation and cost recalculation.
  - Protected private customer information from public reports.
  - Tested report persistence and email delivery.

- **Learned:** Understood how frontend information reaches the backend, gets stored in a database and becomes accessible through a shareable URL. Also learned why financial calculations should be verified on the server.

- **Stuck on:** The report-saving API initially failed because of database RPC configuration and UUID compatibility issues. I worked through the database changes and successfully received a test report email. Resend's test sender restrictions remained a limitation for external recipients.

- **Tomorrow:** Complete testing, security checks, conversion features and deployment preparation.

---

## Day 4 — 2026-12-18

- **Hours worked:** 5 hours

- **Shipped today:**
  - Improved the overall application interface.
  - Implemented consultation requests and price-drop alert signups.
  - Added duplicate submission protection.
  - Improved server-side rate limiting and API validation.
  - Introduced database-backed security guards.
  - Configured GitHub Actions for automated verification.
  - Deployed the application on Vercel.
  - Improved JavaScript loading and rendering performance.
  - Added loading indicators and skeleton states.
  - Prepared business and entrepreneurial documentation.
  - Completed automated testing with 72 passing tests.

- **Learned:** Understood lazy loading, bundle splitting, memoization, accessibility and CI/CD. I also realized that pricing information should not be presented as confirmed when official sources are inconsistent.

- **Stuck on:** High JavaScript bundle size, accessibility contrast issues and differences in provider pricing information. I also faced limitations with email delivery because a verified custom sender domain was not available.

- **Tomorrow:** Improve mobile responsiveness, verify the production application and prepare submission evidence.

---

## Day 5 — 2026-12-19

- **Hours worked:** 5 hours

- **Shipped today:**
  - Fixed overlapping chart labels on mobile screens.
  - Improved responsive workload comparison cards.
  - Corrected form button alignment and footer spacing.
  - Improved recommendation card text wrapping.
  - Completed architecture and retrospective documentation.
  - Updated README with project information and setup instructions.
  - Verified the production build using Lighthouse.
  - Captured screenshots of the application.
  - Recorded and uploaded the project demonstration video.
  - Added screenshots and the demo video link to README.
  - Pushed the latest changes to GitHub.
  - Verified that the latest GitHub CI workflow completed successfully.

- **Learned:** I initially received a Lighthouse performance score of 75 while running the development server. After creating and testing a production build, the score improved to 99. This helped me understand the difference between development and production environments.

- **Stuck on:** Mobile chart readability, Lighthouse tracing errors and Google Drive video processing. I verified that the video link was publicly accessible, but online playback still required processing.

- **Tomorrow:** Complete customer research, verify the remaining documentation and perform final submission checks.


## Day 6 — 2026-12-20

**Hours worked:** 5

**Shipped today:**
- Conducted three customer conversations with professionals from Alpha Droid, Learning Routes, and GALE.
- Consolidated 37 minutes of customer feedback and prepared CUSTOMER_CONVERSATIONS.md.
- Tested dynamic routing and investigated its strategy selection logic.
- Audited model catalog coverage and the $5 daily Gemini spending cap.
- Verified Git commit history and remote branch synchronization.
- Reviewed the project against the assignment requirements and identified remaining documentation corrections.

**Learned:**
Reducing AI expenditure alone is not enough. Developers also consider accuracy, reliability, latency, and privacy before switching models. Customer feedback highlighted the importance of transparent calculations, actual usage imports, and historical cost tracking.

**Stuck on:**
Dynamic routing was initially rejected during manual testing. After investigating the algorithm, I identified a batch-eligible workload where routing was selected. I also identified a limitation in comparing model prices before applying discounts. DeepSeek's limited model catalog remains a documented constraint.

**Tomorrow:**
The six-day development period is complete. Final submission is planned for today after documentation, CI, deployment, and submission checks. Future improvements will focus on effective-cost model selection, usage imports, and model quality evaluation.





---

## Technical Decisions

### 1. Simple Workload Configuration

I started with a single-workload calculator rather than implementing every feature together. Once the basic calculation was understandable and working, I expanded it to support multiple workloads.

### 2. Deterministic Cost Calculations

I kept cost calculations and optimization recommendations separate from the AI extraction process. Gemini is used to convert plain-English descriptions into structured workload information, while the calculation engine uses deterministic rules.

### 3. Quality-Based Recommendations

Instead of selecting models only by their prices, the recommendation system considers task type, quality requirements and model capabilities.

### 4. Avoiding Double-Counted Savings

The optimization engine evaluates model switching, prompt caching, batch processing, dynamic routing and committed capacity without automatically combining incompatible discounts.

Committed capacity uses an optional illustrative discount rather than claiming a guaranteed provider rate.

### 5. Report Privacy

Public reports display workload analysis and estimated savings without exposing private customer email, company or role information.

### 6. Performance

I prioritized lazy loading, optimized JavaScript delivery and reduced unnecessary rendering. Charts and secondary application views are loaded when required.

### 7. Backend Security

The application uses server-side validation, rate limiting and duplicate submission protection. Financial results are recalculated on the server before storing reports.

---

## Development Tools and Approach

I used Antigravity and Codex to assist with implementation, debugging and code improvements.

I worked on understanding the requirements, identifying problems, reviewing possible solutions and testing the results. I also handled application verification, GitHub commits, deployment and documentation.

My main focus was to build a practical application that solves the business problem instead of adding unnecessary features.

This project helped me improve my understanding of LLM pricing, cost optimization, backend integration and web performance.

---

## Verification Summary

- ESLint: Passed
- TypeScript: Passed
- Automated tests: 72 passed, 0 failed
- Production build: Passed
- GitHub Actions: Passed on the latest reviewed commit
- Vercel deployment: Available
- Application screenshots: Added
- Demo video link: Added

### Local Production Lighthouse Results

Homepage tested on December 19, 2026:

| Metric | Score |
|--------|-------|
| Performance | 99 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

Lighthouse scores may vary depending on the device, browser and network conditions.

---

## Current Limitations

- The pricing catalog contains 16 priced models across six providers. DeepSeek Pro is excluded from cost calculations until its billing information can be confirmed reliably.
- Model quality tiers are based on documented capabilities and engineering judgment. Businesses should perform workload-specific evaluations before changing production models.
- Resend test sender delivery is restricted to permitted recipients until a custom sender domain is verified.
- Consultation requests and price-drop alert signups are stored, but automated calendar booking and scheduled price monitoring are not implemented.
- Production database permissions and concurrent spending reservations require additional independent verification.
- A full 10,000-report-per-day load test has not been performed.
- Genuine customer interview evidence remains pending.
- Demo video online playback requires final confirmation.

---

## Project Links

- Live Application: https://token-meter-phi.vercel.app/

- GitHub Repository: https://github.com/vimal8533/TokenMeter

- Demo Video: https://drive.google.com/file/d/1YHAehqbYk0EQEhVBZGl81VaBJvwjsqPL/view?usp=sharing
