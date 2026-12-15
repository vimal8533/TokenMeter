import type {
  AiProvider,
  ExamplePreviewRow,
  FaqItem,
  HowItWorksStep,
  NavLink,
} from "@/types/landing";

export const NAV_LINKS: NavLink[] = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Providers", href: "/#providers" },
  { label: "FAQ", href: "/#faq" },
];

export const EXAMPLE_WORKLOAD_SUMMARY =
  "Example workload: 10M input + 2M output tokens / month";

export const EXAMPLE_PREVIEW_ROWS: ExamplePreviewRow[] = [
  {
    label: "Illustrative baseline",
    modelTier: "Single flagship reasoning model for all tasks",
    monthlyCostLabel: "~$150 / mo",
    note: "Example only",
    isOptimized: false,
  },
  {
    label: "Illustrative optimized mix",
    modelTier: "Flagship for complex tasks + lightweight tier for routine prompts",
    monthlyCostLabel: "~$42 / mo",
    note: "Example only",
    isOptimized: true,
  },
];

export const EXAMPLE_DISCLAIMER =
  "Illustrative example only — figures are sample estimates to show the comparison format, not live pricing or a guaranteed savings claim.";

export const HOW_IT_WORKS_STEPS: HowItWorksStep[] = [
  {
    stepNumber: "01",
    title: "Enter Your Workload",
    description:
      "Specify your estimated monthly request volume, average prompt length, and expected output size—no API keys or account required.",
  },
  {
    stepNumber: "02",
    title: "Compare Model Pricing",
    description:
      "TokenMeter calculates side-by-side monthly cost estimates across supported providers and model tiers using transparent per-token math.",
  },
  {
    stepNumber: "03",
    title: "Optimize Your Spend",
    description:
      "See where faster, lower-cost models fit routine workloads so you can reserve flagship models for high-complexity reasoning.",
  },
];

export const SUPPORTED_PROVIDERS: AiProvider[] = [
  {
    id: "openai",
    name: "OpenAI",
    shortCode: "OA",
    summary: "Flagship reasoning, multimodal, and high-throughput mini tiers.",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    shortCode: "AN",
    summary: "Claude model family spanning deep analysis to fast, low-cost tiers.",
  },
  {
    id: "google-gemini",
    name: "Google Gemini",
    shortCode: "GG",
    summary: "Long-context Pro and cost-efficient Flash models.",
  },
  {
    id: "mistral",
    name: "Mistral",
    shortCode: "MS",
    summary: "Efficient open-weight and enterprise instruction models.",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    shortCode: "DS",
    summary: "Cost-competitive chat and reasoning models for scale.",
  },
  {
    id: "groq",
    name: "Groq",
    shortCode: "GQ",
    summary: "Ultra-low-latency inference across hosted open models.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "data-privacy",
    question: "How does TokenMeter handle my data privacy?",
    answer:
      "TokenMeter does not require your API keys, prompt contents, or an account login. You only enter high-level workload estimates (such as request volume and token counts), keeping sensitive prompts and proprietary data completely out of the tool.",
  },
  {
    id: "calculation-accuracy",
    question: "How accurate are the cost calculations?",
    answer:
      "Calculations are transparent estimates derived from your stated token counts and publicly listed per-token input and output rates. Actual provider bills can differ based on prompt caching, batch discounts, rate changes, or variations in real-world token length.",
  },
  {
    id: "no-signup",
    question: "Do I need to create an account or sign in?",
    answer:
      "No. TokenMeter is open to use with zero login, signup, or credit card required. You can jump straight into the calculator when it is ready.",
  },
  {
    id: "supported-providers",
    question: "Which AI providers are supported?",
    answer:
      "TokenMeter is built to compare workloads across six major LLM providers: OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek, and Groq.",
  },
  {
    id: "quality-tradeoffs",
    question: "Does lowering AI costs mean sacrificing output quality?",
    answer:
      "Not necessarily. Many teams overpay by sending every classification, summarization, or extraction call to an expensive flagship model. TokenMeter helps you evaluate cost differences across tiers so you can match model capability to each task.",
  },
];
