# TokenMeter — Landing Page Copy

This document records the approved landing page copy for **TokenMeter** (Phase 2). All preview figures are clearly labeled as illustrative examples; no customer testimonials or guaranteed savings claims are included.

---

## Navbar

- **Brand:** TokenMeter
- **Links:** How It Works (`/#how-it-works`), Providers (`/#providers`), FAQ (`/#faq`)
- **Primary CTA:** Calculate My Savings (`/calculator`)

---

## Hero Section

- **Eyebrow:** LLM Cost Optimizer · No login required
- **Headline (`H1`):** Stop Overpaying for AI.
- **Subheadline:** TokenMeter helps engineering and product teams estimate monthly LLM API spend, compare pricing across six leading AI providers, and spot lower-cost model tiers that fit your actual prompt and output workloads.
- **Primary CTA:** Calculate My Savings (`/calculator`)
- **Secondary Action:** See How It Works (`/#how-it-works`)
- **Micro-note:** Free workload cost estimator · No signup, no credit card, and no API keys required.

### Illustrative Savings Preview (Example Only)

- **Badge:** Illustrative Example · Example Only
- **Sample Workload:** Example workload: 10M input + 2M output tokens / month
- **Row 1 — Illustrative baseline:** Single flagship reasoning model for all tasks → `~$150 / mo` *(Example only)*
- **Row 2 — Illustrative optimized mix:** Flagship for complex tasks + lightweight tier for routine prompts → `~$42 / mo` *(Example only)*
- **Disclaimer:** Illustrative example only — figures are sample estimates to show the comparison format, not live pricing or a guaranteed savings claim.

---

## How It Works (`#how-it-works`)

- **Section Heading:** From token estimates to clear cost comparisons in three steps
- **Intro:** No complex SDK setup or billing exports needed—estimate your API economics before committing to a model tier.

1. **01 — Enter Your Workload:** Specify your estimated monthly request volume, average prompt length, and expected output size—no API keys or account required.
2. **02 — Compare Model Pricing:** TokenMeter calculates side-by-side monthly cost estimates across supported providers and model tiers using transparent per-token math.
3. **03 — Optimize Your Spend:** See where faster, lower-cost models fit routine workloads so you can reserve flagship models for high-complexity reasoning.

---

## Supported Providers (`#providers`)

- **Section Heading:** Compare six leading AI model providers side by side
- **Intro:** Evaluate cost tradeoffs across frontier, mid-tier, and fast inference models without vendor lock-in.

1. **OpenAI:** Flagship reasoning, multimodal, and high-throughput mini tiers.
2. **Anthropic:** Claude model family spanning deep analysis to fast, low-cost tiers.
3. **Google Gemini:** Long-context Pro and cost-efficient Flash models.
4. **Mistral:** Efficient open-weight and enterprise instruction models.
5. **DeepSeek:** Cost-competitive chat and reasoning models for scale.
6. **Groq:** Ultra-low-latency inference across hosted open models.

---

## FAQ (`#faq`)

1. **How does TokenMeter handle my data privacy?**  
   TokenMeter does not require your API keys, prompt contents, or an account login. You only enter high-level workload estimates (such as request volume and token counts), keeping sensitive prompts and proprietary data completely out of the tool.

2. **How accurate are the cost calculations?**  
   Calculations are transparent estimates derived from your stated token counts and publicly listed per-token input and output rates. Actual provider bills can differ based on prompt caching, batch discounts, rate changes, or variations in real-world token length.

3. **Do I need to create an account or sign in?**  
   No. TokenMeter is open to use with zero login, signup, or credit card required. You can jump straight into the calculator when it is ready.

4. **Which AI providers are supported?**  
   TokenMeter is built to compare workloads across six major LLM providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.

5. **Does lowering AI costs mean sacrificing output quality?**  
   Not necessarily. Many teams overpay by sending every classification, summarization, or extraction call to an expensive flagship model. TokenMeter helps you evaluate cost differences across tiers so you can match model capability to each task.

---

## Closing CTA Banner

- **Heading:** Ready to benchmark your LLM workload?
- **Subtext:** Explore model cost differences across six AI providers—with no account, no signup, and no API keys required.
- **CTA:** Calculate My Savings (`/calculator`)

---

## Footer

- **Brand:** TokenMeter
- **Tagline:** Transparent LLM cost estimation across leading AI providers. No login required.
- **Links:** How It Works, Providers, FAQ, Calculator
- **Note:** TokenMeter provides illustrative cost modeling and transparent estimates. Always verify current rates with your AI provider before making production changes.

---

## `/calculator` Route (Phase 2 Placeholder)

- **Heading:** TokenMeter Cost Calculator
- **Description:** This route is connected to the landing page CTA and reserved for the upcoming interactive LLM workload form and cost comparison engine.
- **Status Note:** Coming in the next phases — Workload inputs, provider pricing tables, and optimization calculations will be added here in later phases.
- **Action:** Back to Home (`/`)
