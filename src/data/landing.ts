import type {
  AiProvider,
  FaqItem,
  HowItWorksStep,
  NavLink,
} from "@/types/landing";

export const NAV_LINKS: NavLink[] = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Providers", href: "/#providers" },
  { label: "FAQ", href: "/#faq" },
];

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    stepNumber: "01",
    title: "Describe your AI workloads",
    description:
      "Paste a plain-English description to auto-fill parameters with Gemini, or configure monthly requests, token sizes, task types, caching prefixes, and batch windows manually.",
  },
  {
    stepNumber: "02",
    title: "Evaluate models and optimization strategies",
    description:
      "TokenMeter deterministically compares eligible models against task-specific quality tiers and applies model switching, prompt caching, batch processing, dynamic routing, and optional commitment discounts without double-counting.",
  },
  {
    stepNumber: "03",
    title: "Discover and share your savings",
    description:
      "Inspect your baseline vs optimized spend, review quality and performance trade-offs, save server-verified reports, email stakeholders, and share anonymized public report links.",
  },
];

export const SUPPORTED_PROVIDERS: AiProvider[] = [
  {
    id: "openai",
    name: "OpenAI",
    shortCode: "OA",
    summary:
      "GPT-6 series flagship reasoning, mid-range balanced, and ultra-fast small tiers with automatic caching and batch rates.",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    shortCode: "AN",
    summary:
      "Claude 5.5 Opus, Sonnet, and Haiku tiers supporting stackable prompt caching breakpoints and 50% async batch pricing.",
  },
  {
    id: "google-gemini",
    name: "Google Gemini",
    shortCode: "GG",
    summary:
      "Gemini 4 Carbon, Hydrogen, and 3.5 Flash-Lite tiers with implicit/explicit context caching and batch support.",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    shortCode: "DS",
    summary:
      "DeepSeek V4 Pro and V4.1 Flash models offering competitive peak/off-peak rates and automatic disk context caching.",
  },
  {
    id: "mistral-ai",
    name: "Mistral AI",
    shortCode: "MS",
    summary:
      "Mistral Large 4, Small 4, and Ministral 3 (3B) tiers for multilingual chat, extraction, and 50% batch discounts.",
  },
  {
    id: "together-ai",
    name: "Together AI",
    shortCode: "TG",
    summary:
      "Hosted open-weight inference including Kimi K3.1 Pro, GLM-5.3, and MiniMax M3.1 Flash with serverless caching rates.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "calculation-accuracy",
    question: "How accurate are the savings estimates?",
    answer:
      "All cost totals and savings are calculated deterministically using official provider per-token pricing tables, documented cache write/read multipliers, minimum prefix thresholds, and provider-specific batch stacking rules. Assumptions such as an 80% cache hit rate on repeated prefixes, 70/30 default routing splits, and opt-in 20% committed capacity discounts are explicitly disclosed.",
  },
  {
    id: "quality-impact",
    question: "Will cheaper models affect response quality?",
    answer:
      "TokenMeter filters candidate models against task-specific quality tiers (Frontier, Good, Basic) and your selected quality requirement (Must stay frontier, Good enough is fine, or Cheapest that works). Recommendations also surface explicit capability trade-offs so you never silently downgrade mission-critical prompts.",
  },
  {
    id: "api-key-needed",
    question: "Do I need to provide an API key?",
    answer:
      "No. You never need to enter your own provider API keys, billing credentials, or an account password. You only supply workload volume and token estimates.",
  },
  {
    id: "multiple-workloads",
    question: "Can I analyze multiple workloads?",
    answer:
      "Yes. You can configure multiple independent workloads—each with its own provider, model, request count, token length, task type, and quality requirement—and inspect both per-workload optimization breakdowns and combined monthly and annual totals.",
  },
  {
    id: "data-privacy",
    question: "How is my workload and report information protected?",
    answer:
      "Workloads are saved locally in your browser until you explicitly save a report. When saving a report, contact fields (email, company, role) are stored privately and excluded from public /report/[shareId] URLs via an explicit server-side allowlist. API keys remain strictly server-side.",
  },
];
