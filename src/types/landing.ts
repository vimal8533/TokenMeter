export interface NavLink {
  label: string;
  href: string;
}

export interface ExamplePreviewRow {
  label: string;
  modelTier: string;
  monthlyCostLabel: string;
  note: string;
  isOptimized?: boolean;
}

export interface HowItWorksStep {
  stepNumber: string;
  title: string;
  description: string;
}

export interface AiProvider {
  id: string;
  name: string;
  shortCode: string;
  summary: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}
