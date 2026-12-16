import { formatUsd } from "@/lib/calculator";

export const CTA_HIGH_SAVINGS_THRESHOLD_USD = 1_000;
export const CTA_LOW_SAVINGS_THRESHOLD_USD = 50;
const ZERO_SAVINGS_EPSILON = 1e-9;

export type SavingsCtaVariant = "book-call" | "notify-price-drop" | "save-report";

export interface SavingsCtaInput {
  finalMonthlySavings: number;
  finalAnnualSavings: number;
  baselineMonthlyCost: number;
  optimizedMonthlyCost: number;
  isAlreadyOptimized?: boolean;
}

export interface SavingsCtaDescriptor {
  variant: SavingsCtaVariant;
  isProminent: boolean;
  eyebrow: string;
  headline: string;
  description: string;
  ctaLabel: string;
  pendingIntegrationNotice: string;
  formattedMonthlySavings: string;
  formattedAnnualSavings: string;
}

/**
 * Selects the appropriate CTA deterministically from final optimized monthly savings:
 * - > $1,000/mo -> Book a Call with Meterline (prominent)
 * - < $50/mo or already optimized -> Notify Me When Prices Drop (honest message)
 * - $50/mo to $1,000/mo (inclusive) -> Save Your Savings Report
 */
export function resolveSavingsCta(
  input: SavingsCtaInput,
): SavingsCtaDescriptor {
  const safeMonthlySavings =
    Number.isFinite(input.finalMonthlySavings) &&
    input.finalMonthlySavings > ZERO_SAVINGS_EPSILON
      ? input.finalMonthlySavings
      : 0;
  const safeAnnualSavings =
    Number.isFinite(input.finalAnnualSavings) &&
    input.finalAnnualSavings > ZERO_SAVINGS_EPSILON
      ? input.finalAnnualSavings
      : 0;

  const formattedMonthlySavings = formatUsd(safeMonthlySavings);
  const formattedAnnualSavings = formatUsd(safeAnnualSavings);
  const alreadyOptimized =
    Boolean(input.isAlreadyOptimized) ||
    safeMonthlySavings <= ZERO_SAVINGS_EPSILON;

  if (safeMonthlySavings > CTA_HIGH_SAVINGS_THRESHOLD_USD) {
    return {
      variant: "book-call",
      isProminent: true,
      eyebrow: "High-impact optimization opportunity",
      headline: `Unlock ${formattedMonthlySavings}/mo (${formattedAnnualSavings}/yr) in estimated savings`,
      description:
        "Your workloads qualify for substantial model-cost reductions. Review architecture trade-offs, prompt caching setup, and rollout safeguards with Meterline before migrating production traffic.",
      ctaLabel: "Book a Call with Meterline",
      pendingIntegrationNotice:
        "Calendar scheduling backend integration with Meterline is not connected yet — no call has been booked.",
      formattedMonthlySavings,
      formattedAnnualSavings,
    };
  }

  if (alreadyOptimized || safeMonthlySavings < CTA_LOW_SAVINGS_THRESHOLD_USD) {
    const headline = alreadyOptimized
      ? "Your workloads are already optimized for your quality requirements"
      : `Estimated savings are modest (${formattedMonthlySavings}/mo)`;
    const description = alreadyOptimized
      ? "Based on current verified rates and your selected task quality requirements, switching models or configurations yields $0.00 in additional savings right now. Get alerted when providers release lower rates or new models."
      : `At ${formattedMonthlySavings}/mo (${formattedAnnualSavings}/yr), immediate migration effort may not justify switching today. We can track provider rate changes and notify you when larger savings open up.`;

    return {
      variant: "notify-price-drop",
      isProminent: false,
      eyebrow: alreadyOptimized ? "Already cost-efficient" : "Low-savings tier",
      headline,
      description,
      ctaLabel: "Notify Me When Prices Drop",
      pendingIntegrationNotice:
        "Price-alert notification backend integration is not connected yet — no email alert has been registered.",
      formattedMonthlySavings,
      formattedAnnualSavings,
    };
  }

  return {
    variant: "save-report",
    isProminent: false,
    eyebrow: "Optimization summary ready",
    headline: `Save your ${formattedMonthlySavings}/mo (${formattedAnnualSavings}/yr) optimization plan`,
    description:
      "Keep a structured record of your workload baseline, recommended models, caching assumptions, batch eligibility, and routing comparisons to review with your engineering team.",
    ctaLabel: "Save Your Savings Report",
    pendingIntegrationNotice:
      "Saved report persistence and email export backend integration are not connected yet — no report has been stored or emailed.",
    formattedMonthlySavings,
    formattedAnnualSavings,
  };
}
