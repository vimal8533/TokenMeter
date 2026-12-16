"use client";

import { useState } from "react";
import type { CombinedCommittedCapacitySummary } from "@/lib/committed-capacity";
import {
  resolveSavingsCta,
  type SavingsCtaDescriptor,
} from "@/lib/savings-cta";

interface SavingsCtaSectionProps {
  optimization: CombinedCommittedCapacitySummary | null;
}

function SavingsCtaCardContent({
  descriptor,
}: {
  descriptor: SavingsCtaDescriptor;
}) {
  const [showPendingNotice, setShowPendingNotice] = useState(false);

  return (
    <section
      aria-labelledby="savings-cta-heading"
      className={
        descriptor.isProminent
          ? "mt-6 rounded-lg border border-[#0f2942]/30 border-l-4 border-l-[#0f2942] bg-white p-6 shadow-2xs"
          : "mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-2xs"
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p
            className={
              descriptor.isProminent
                ? "text-xs font-semibold tracking-wider text-emerald-700 uppercase"
                : "text-xs font-semibold tracking-wider text-slate-500 uppercase"
            }
          >
            {descriptor.eyebrow}
          </p>
          <h2
            id="savings-cta-heading"
            className="mt-1 text-base font-semibold text-slate-900"
          >
            {descriptor.headline}
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-slate-600">
            {descriptor.description}
          </p>
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setShowPendingNotice((prev) => !prev)}
            aria-expanded={showPendingNotice}
            className={
              descriptor.isProminent
                ? "w-full cursor-pointer rounded-md bg-[#0f2942] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none sm:w-auto"
                : "w-full cursor-pointer rounded-md border border-[#0f2942] bg-white px-4 py-2 text-sm font-medium text-[#0f2942] hover:bg-slate-50 focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none sm:w-auto"
            }
          >
            {descriptor.ctaLabel}
          </button>
        </div>
      </div>

      {showPendingNotice && (
        <div
          role="status"
          className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-700"
        >
          <span className="font-semibold text-slate-900">
            Backend integration pending:
          </span>{" "}
          {descriptor.pendingIntegrationNotice}
        </div>
      )}
    </section>
  );
}

/**
 * Displays a deterministic next-step CTA below the TokenMeter results based
 * on the final optimized monthly savings across all active strategies.
 */
export function SavingsCtaSection({ optimization }: SavingsCtaSectionProps) {
  if (!optimization || optimization.pricedCount === 0) {
    return null;
  }

  const descriptor = resolveSavingsCta({
    finalMonthlySavings: optimization.totalMonthlySavings,
    finalAnnualSavings: optimization.totalAnnualSavings,
    baselineMonthlyCost: optimization.baselineMonthlyCost,
    optimizedMonthlyCost: optimization.finalOptimizedMonthlyCost,
  });

  return (
    <SavingsCtaCardContent
      key={descriptor.variant}
      descriptor={descriptor}
    />
  );
}
