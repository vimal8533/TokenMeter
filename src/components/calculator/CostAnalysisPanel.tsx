import { memo } from "react";
import { ArrowRightIcon, AlertTriangleIcon, CheckIcon } from "@/components/ui/Icons";
import { InlineSpinner } from "@/components/ui/LoadingStates";
import {
  formatUsd,
  validateAndCalculateWorkload,
  type WorkloadErrors,
  type WorkloadInput,
  type WorkloadResult,
} from "@/lib/calculator";

interface CostAnalysisPanelProps {
  workloads: WorkloadInput[];
  evaluatedWorkloads?: Array<{
    errors: WorkloadErrors;
    result: WorkloadResult | null;
  }>;
  hasValidationError: boolean;
  onCalculateClick: () => void;
  onPreloadResults?: () => void;
  isCalculating?: boolean;
}

/**
 * Sticky 4-column Baseline Summary card on Screen 2 showing live workload count,
 * total requests, current monthly/annual baseline spend, validation state, and Calculate CTA.
 */
export const CostAnalysisPanel = memo(function CostAnalysisPanel({
  workloads,
  evaluatedWorkloads,
  hasValidationError,
  onCalculateClick,
  onPreloadResults,
  isCalculating = false,
}: CostAnalysisPanelProps) {
  const evaluated =
    evaluatedWorkloads ??
    workloads.map((w, idx) => validateAndCalculateWorkload(w, idx));
  const validResults = evaluated
    .map((entry) => entry.result)
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const allWorkloadsValid =
    workloads.length > 0 && validResults.length === workloads.length;
  const totalRequests = validResults.reduce(
    (acc, item) => acc + item.monthlyRequests,
    0,
  );
  const liveMonthlyCost = validResults.reduce(
    (acc, item) => acc + (item.costs?.monthlyCost ?? 0),
    0,
  );
  const liveYearlyCost = liveMonthlyCost * 12;
  const pricedCount = validResults.filter((item) => item.costs !== null).length;

  const isCalculateDisabled =
    workloads.length === 0 || !allWorkloadsValid || hasValidationError;

  return (
    <aside
      aria-labelledby="baseline-summary-heading"
      className="rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_10px_30px_rgba(15,35,58,0.07)] lg:sticky lg:top-20"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4">
        <div>
          <h2
            id="baseline-summary-heading"
            className="text-sm font-semibold text-[#0F172A]"
          >
            Baseline Summary
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Estimated current API run rate
          </p>
        </div>
        <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#0F172A] tabular-nums">
          {workloads.length} {workloads.length === 1 ? "Workload" : "Workloads"}
        </span>
      </div>

      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <p className="text-[11px] font-medium text-[#64748B]">
              Workloads
            </p>
            <p className="mt-1 text-lg font-semibold text-[#0F172A] tabular-nums">
              {workloads.length}
            </p>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <p className="text-[11px] font-medium text-[#64748B]">
              Monthly requests
            </p>
            <p className="font-mono-code mt-1 text-lg font-semibold text-[#0F172A] tabular-nums">
              {workloads.length > 0 && validResults.length > 0
                ? totalRequests.toLocaleString()
                : "—"}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200/80 bg-[#EAF7F1] p-4 sm:p-5">
          <p className="text-xs font-medium text-[#64748B]">
            Current monthly spend
          </p>
          <p className="mt-1 text-3xl font-semibold tracking-[-0.035em] text-[#102238] tabular-nums">
            {pricedCount > 0 ? formatUsd(liveMonthlyCost) : "—"}
          </p>

          <div className="mt-3 flex items-center justify-between border-t border-emerald-200/70 pt-3 text-xs">
            <span className="text-[#596A7E]">Projected annual spend</span>
            <span className="font-semibold text-[#102238] tabular-nums">
              {pricedCount > 0 ? formatUsd(liveYearlyCost) : "—"}
            </span>
          </div>
        </div>

        {/* Validation Status */}
        {workloads.length === 0 ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#64748B]">
            Add at least one workload to calculate optimization opportunities.
          </div>
        ) : hasValidationError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-[#DC2626]"
          >
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Fix the highlighted validation errors in your workload cards
              before calculating.
            </span>
          </div>
        ) : !allWorkloadsValid ? (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-3 text-xs text-[#64748B]">
            Complete monthly requests, token averages, and a supported model for
            all workloads to enable calculation.
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3.5 py-3 text-xs text-[#047857]">
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              All {workloads.length}{" "}
              {workloads.length === 1 ? "workload is" : "workloads are"} valid
              and ready for optimization analysis.
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={isCalculateDisabled || isCalculating}
          aria-busy={isCalculating}
          aria-label={isCalculating ? "Calculating cost" : undefined}
          onClick={onCalculateClick}
          onMouseEnter={onPreloadResults}
          onFocus={onPreloadResults}
          className="relative inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
        >
          <span className={isCalculating ? "opacity-0" : ""}>Calculate Cost</span>
          {isCalculating ? <InlineSpinner className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" /> : <ArrowRightIcon className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  );
});
