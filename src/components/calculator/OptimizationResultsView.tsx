"use client";

import { BatchProcessingSection } from "@/components/calculator/BatchProcessingSection";
import { CommittedCapacitySection } from "@/components/calculator/CommittedCapacitySection";
import { DynamicRoutingSection } from "@/components/calculator/DynamicRoutingSection";
import { PromptCachingSection } from "@/components/calculator/PromptCachingSection";
import { SavingsBreakdownChart } from "@/components/calculator/SavingsBreakdownChart";
import { SavingsCtaSection } from "@/components/calculator/SavingsCtaSection";
import { SpendTrajectoryChart } from "@/components/calculator/SpendTrajectoryChart";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  ClockIcon,
  DatabaseIcon,
  GitBranchIcon,
  LayersIcon,
  ShieldCheckIcon,
} from "@/components/ui/Icons";
import type { CombinedBatchOptimizationSummary } from "@/lib/batch-processing";
import {
  formatUsd,
  type CombinedResults,
  type WorkloadInput,
} from "@/lib/calculator";
import type { CombinedCommittedCapacitySummary } from "@/lib/committed-capacity";
import type { CombinedDynamicRoutingSummary } from "@/lib/dynamic-routing";
import type { CombinedOptimizationSummary } from "@/lib/prompt-caching";
import {
  formatSavingsPercentage,
  type CombinedRecommendationsSummary,
} from "@/lib/recommendations";

interface OptimizationResultsViewProps {
  workloads: WorkloadInput[];
  results: CombinedResults;
  recommendations: CombinedRecommendationsSummary;
  cachingOptimization: CombinedOptimizationSummary;
  batchOptimization: CombinedBatchOptimizationSummary;
  routingOptimization: CombinedDynamicRoutingSummary;
  committedOptimization: CombinedCommittedCapacitySummary;
  simpleRoutingInput: string;
  validSimpleRoutingPct: number;
  routingSplitError: string;
  committedCapacityEnabled: boolean;
  onSimpleRoutingChange: (value: string) => void;
  onCommittedCapacityToggle: (enabled: boolean) => void;
  onEditWorkloads: () => void;
  onSaveShareClick: () => void;
}

function StrategyAccordion({
  icon: Icon,
  title,
  summaryText,
  savingsMonthly,
  eligibilityLabel,
  defaultOpen = false,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  summaryText: string;
  savingsMonthly: number;
  eligibilityLabel: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_4px_16px_rgba(15,35,58,0.04)]"
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F172A] sm:px-6 [&::-webkit-details-marker]:hidden">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
              <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                {eligibilityLabel}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">{summaryText}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] text-[#64748B]">Monthly savings</p>
            <p
              className={
                savingsMonthly > 0
                  ? "text-sm font-semibold text-[#047857] tabular-nums"
                  : "text-sm font-semibold text-[#0F172A] tabular-nums"
              }
            >
              {formatUsd(savingsMonthly)} / mo
            </p>
          </div>
          <ChevronDownIcon className="h-4 w-4 text-[#64748B] transition-transform duration-200 group-open:rotate-180" />
        </div>
      </summary>

      <div className="border-t border-[#E2E8F0] bg-[#F8FAFC]/60 p-4 sm:p-5">
        {children}
      </div>
    </details>
  );
}

/**
 * Screen 3 — Optimization Results Dashboard displaying KPIs, 12-month trajectory chart,
 * strategy contribution chart, top 3 recommended models per workload, per-workload
 * mapping table, 5 strategy accordions, and threshold-driven business CTAs.
 */
export function OptimizationResultsView({
  workloads,
  results,
  recommendations,
  cachingOptimization,
  batchOptimization,
  routingOptimization,
  committedOptimization,
  simpleRoutingInput,
  validSimpleRoutingPct,
  routingSplitError,
  committedCapacityEnabled,
  onSimpleRoutingChange,
  onCommittedCapacityToggle,
  onEditWorkloads,
  onSaveShareClick,
}: OptimizationResultsViewProps) {
  const totalMonthlyRequests = results.workloads.reduce(
    (acc, w) => acc + w.monthlyRequests,
    0,
  );
  const currentMonthly = committedOptimization.baselineMonthlyCost;
  const optimizedMonthly = committedOptimization.finalOptimizedMonthlyCost;
  const monthlySavings = committedOptimization.totalMonthlySavings;
  const annualSavings = committedOptimization.totalAnnualSavings;
  const reductionPct = committedOptimization.totalSavingsPercentage;

  return (
      <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
            Optimization Results
          </h1>
          <p className="mt-1 text-sm text-[#64748B] tabular-nums">
            {results.workloads.length}{" "}
            {results.workloads.length === 1 ? "workload" : "workloads"} &middot;{" "}
            {totalMonthlyRequests.toLocaleString()} monthly requests &middot;
            Verified deterministic rate evaluation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onEditWorkloads}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#0F172A]"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>Edit Workloads</span>
          </button>
          <button
            type="button"
            onClick={onSaveShareClick}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
          >
            <span>Save &amp; Share Report</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Four Primary KPI Cards */}
      <section aria-label="Key optimization metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_5px_18px_rgba(15,35,58,0.04)] sm:p-6">
            <p className="text-xs font-medium text-[#64748B]">
              Current Monthly Cost
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {formatUsd(currentMonthly)}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              {formatUsd(currentMonthly * 12)} / yr baseline
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_5px_18px_rgba(15,35,58,0.04)] sm:p-6">
            <p className="text-xs font-medium text-[#64748B]">
              Optimized Monthly Cost
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {formatUsd(optimizedMonthly)}
            </p>
            <p className="mt-1 text-xs text-[#64748B] tabular-nums">
              {formatUsd(optimizedMonthly * 12)} / yr projected
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-[#EAF7F1] p-5 shadow-[0_8px_24px_rgba(8,122,88,0.07)] sm:p-6">
            <p className="text-xs font-medium text-[#047857]">
              Monthly &amp; Annual Savings
            </p>
            <p
              className={
                monthlySavings > 0
                  ? "mt-1.5 text-2xl font-semibold tracking-tight text-[#047857] tabular-nums"
                  : "mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums"
              }
            >
              {formatUsd(monthlySavings)} / mo
            </p>
            <p className="mt-1 text-xs font-medium text-[#047857] tabular-nums">
              {formatUsd(annualSavings)} / yr estimated
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-[#EAF7F1] p-5 shadow-[0_8px_24px_rgba(8,122,88,0.07)] sm:p-6">
            <p className="text-xs font-medium text-[#047857]">
              Cost Reduction
            </p>
            <p
              className={
                reductionPct > 0
                  ? "mt-1.5 text-2xl font-semibold tracking-tight text-[#047857] tabular-nums"
                  : "mt-1.5 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums"
              }
            >
              {formatSavingsPercentage(reductionPct)}
            </p>
            <p className="mt-1 text-xs text-[#047857]">
              Net reduction without double-counting
            </p>
          </div>
        </div>
      </section>

      {/* Spend Trajectory & Strategy Contribution Charts */}
      <section
        aria-label="Spend trajectory and savings breakdown charts"
        className="grid grid-cols-1 gap-6 lg:grid-cols-2"
      >
        <SpendTrajectoryChart
          currentMonthlyCost={currentMonthly}
          optimizedMonthlyCost={optimizedMonthly}
        />

        <SavingsBreakdownChart
          savings={{
            modelSwitchingMonthly:
              committedOptimization.modelSwitchingMonthlySavings,
            promptCachingMonthly:
              committedOptimization.promptCachingMonthlySavings,
            batchProcessingMonthly: committedOptimization.batchMonthlySavings,
            dynamicRoutingMonthly:
              committedOptimization.dynamicRoutingMonthlySavings,
            committedCapacityMonthly:
              committedOptimization.committedCapacityMonthlySavings,
            totalMonthlySavings: monthlySavings,
          }}
        />
      </section>

      {/* Per-Workload Optimization Summary Table */}
      <section
        aria-labelledby="per-workload-summary-heading"
        className="overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_5px_20px_rgba(15,35,58,0.045)]"
      >
        <div className="border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <h2
            id="per-workload-summary-heading"
            className="text-sm font-semibold text-[#0F172A]"
          >
            Per-Workload Optimization Summary
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Side-by-side comparison across all five optimization steps per
            workload.
          </p>
        </div>

        <div className="space-y-3 p-4 sm:p-5 lg:hidden">
          {results.workloads.map((w, idx) => {
            const rec = recommendations.workloads[idx];
            const routing = routingOptimization.workloads[idx];
            const committed = committedOptimization.workloads[idx];
            const currentCost = w.costs?.monthlyCost ?? null;
            const finalCost = committed?.estimatedCostAfterCommitment ?? null;
            const savings = currentCost !== null && finalCost !== null
              ? Math.max(0, currentCost - finalCost)
              : 0;
            let recommendedLabel = `${w.provider} ${w.modelDisplayName}`;
            if (routing?.selectedStrategy === "dynamic-routing" && routing.simpleModel) {
              recommendedLabel = `${routing.simplePercentage}% ${routing.simpleModel.modelDisplayName} / ${routing.complexPercentage}% ${w.modelDisplayName}`;
            } else if (rec?.recommendedAlternative) {
              recommendedLabel = `${rec.recommendedAlternative.provider} ${rec.recommendedAlternative.modelDisplayName}`;
            }
            const reason = routing?.selectedStrategy === "dynamic-routing"
              ? routing.selectionReason
              : rec?.recommendedAlternative?.reason ?? rec?.noAlternativeReason ?? "Retained current model";

            return (
              <article key={w.id} className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <h3 className="break-words text-sm font-semibold text-[#0F172A]">{w.name}</h3>
                <p className="mt-1 break-words text-xs leading-5 text-[#64748B]">{w.taskType} / {w.qualityRequirement}</p>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-[#E2E8F0] py-3 text-xs">
                  <div className="min-w-0"><dt className="text-[#64748B]">Current model</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A]">{w.provider} {w.modelDisplayName}</dd></div>
                  <div className="min-w-0"><dt className="text-[#64748B]">Recommended</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A]">{recommendedLabel}</dd></div>
                  <div><dt className="text-[#64748B]">Current / month</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A] tabular-nums">{currentCost !== null ? formatUsd(currentCost) : "-"}</dd></div>
                  <div><dt className="text-[#64748B]">Optimized / month</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A] tabular-nums">{finalCost !== null ? formatUsd(finalCost) : "-"}</dd></div>
                  <div className="col-span-2"><dt className="text-[#64748B]">Estimated savings / month</dt><dd className="mt-0.5 font-semibold text-[#047857] tabular-nums">{formatUsd(savings)}</dd></div>
                </dl>
                <p className="mt-3 break-words text-xs leading-5 text-[#64748B]">{reason}</p>
              </article>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-5 py-3 font-medium">Workload</th>
                <th className="px-5 py-3 font-medium">Current Model</th>
                <th className="px-5 py-3 font-medium">Recommended Model</th>
                <th className="px-5 py-3 text-right font-medium">Current</th>
                <th className="px-5 py-3 text-right font-medium">Optimized</th>
                <th className="px-5 py-3 text-right font-medium">Savings</th>
                <th className="px-5 py-3 font-medium">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {results.workloads.map((w, idx) => {
                const rec = recommendations.workloads[idx];
                const routing = routingOptimization.workloads[idx];
                const committed = committedOptimization.workloads[idx];
                const currentCost = w.costs?.monthlyCost ?? null;
                const finalCost = committed?.estimatedCostAfterCommitment ?? null;
                const totalWorkloadSavings =
                  currentCost !== null && finalCost !== null
                    ? Math.max(0, currentCost - finalCost)
                    : 0;

                let recommendedLabel = `${w.provider} ${w.modelDisplayName}`;
                if (
                  routing?.selectedStrategy === "dynamic-routing" &&
                  routing.simpleModel
                ) {
                  recommendedLabel = `${routing.simplePercentage}% ${routing.simpleModel.modelDisplayName} / ${routing.complexPercentage}% ${w.modelDisplayName}`;
                } else if (rec?.recommendedAlternative) {
                  recommendedLabel = `${rec.recommendedAlternative.provider} ${rec.recommendedAlternative.modelDisplayName}`;
                }

                const reasonSummary =
                  routing?.selectedStrategy === "dynamic-routing"
                    ? routing.selectionReason
                    : rec?.recommendedAlternative?.reason ??
                      rec?.noAlternativeReason ??
                      "Retained current model";

                return (
                  <tr key={w.id} className="align-top">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#0F172A]">{w.name}</p>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        {w.taskType} &middot; {w.qualityRequirement}
                      </p>
                    </td>
                    <td className="font-mono-code px-5 py-3.5 text-[#64748B]">
                      {w.provider} {w.modelDisplayName}
                    </td>
                    <td className="font-mono-code px-5 py-3.5 font-medium text-[#0F172A]">
                      {recommendedLabel}
                    </td>
                    <td className="px-5 py-3.5 text-right text-[#64748B] tabular-nums">
                      {currentCost !== null ? formatUsd(currentCost) : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-[#0F172A] tabular-nums">
                      {finalCost !== null ? formatUsd(finalCost) : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-[#047857] tabular-nums">
                      {formatUsd(totalWorkloadSavings)}
                    </td>
                    <td className="max-w-xs px-5 py-3.5 text-[#64748B]">
                      {reasonSummary}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recommended AI Models (Top 3 per workload) */}
      <section
        aria-labelledby="recommended-ai-models-heading"
        className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_8px_28px_rgba(15,23,42,0.05)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <div>
            <h2
              id="recommended-ai-models-heading"
              className="text-sm font-semibold text-[#0F172A]"
            >
              Recommended AI Models
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-[#475569]">
              Up to three eligible verified models ranked by lowest monthly
              cost matching your task type, quality tier, and context limits.
            </p>
            <p className="mt-1 text-[11px] leading-4 text-[#64748B]">
              Quality tiers are estimates based on documented capabilities;
              evaluate production prompts before switching.
            </p>
          </div>
          <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs font-medium text-[#0F172A] tabular-nums">
            {recommendations.optimizedWorkloadCount} of{" "}
            {recommendations.workloads.length} with model-switch savings
          </span>
        </div>

        <div className="divide-y divide-[#E2E8F0]">
          {recommendations.workloads.map((item) => {
            const workloadName =
              results.workloads[item.workloadIndex]?.name ??
              `Workload ${item.workloadIndex + 1}`;
            return (
              <div key={item.workloadId} className="p-5 sm:p-6">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h3 className="break-words text-sm font-semibold text-[#0F172A]">
                      {workloadName}
                    </h3>
                    <p className="mt-0.5 break-words text-xs leading-5 text-[#64748B]">
                      Baseline: {item.currentProvider} {item.currentModelDisplayName}
                      <span className="font-mono-code"> ({item.currentModelId})</span>
                      {" "}&middot;{" "}
                      Task: {item.taskType} &middot; Minimum required tier:{" "}
                      {item.minimumRequiredTier}
                    </p>
                  </div>

                  {item.hasCheaperAlternative && item.recommendedAlternative && (
                    <span className="max-w-full break-words rounded-md border border-emerald-200 bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold leading-5 text-[#047857] tabular-nums sm:text-right">
                      Model switch saves {formatUsd(item.monthlySavings)} / mo
                    </span>
                  )}
                </div>

                {item.hasCheaperAlternative ? (
                  <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                    {item.alternatives.map((option) => (
                      <div
                        key={option.modelId}
                        className={
                          option.isRecommended
                            ? "flex flex-col justify-between rounded-2xl border border-emerald-300 bg-[#F7FCF9] p-4 shadow-[0_8px_24px_rgba(4,120,87,0.09)] ring-1 ring-emerald-100"
                            : "flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.025)]"
                        }
                      >
                        <div>
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-medium text-[#64748B]">
                                {option.provider}
                              </p>
                              <h4 className="mt-0.5 break-words text-sm font-semibold leading-5 text-[#0F172A] sm:text-base">
                                {option.modelDisplayName}
                              </h4>
                              <p className="font-mono-code mt-1 break-all text-[10px] leading-4 text-[#64748B] sm:text-[11px]">
                                {option.modelId}
                              </p>
                            </div>
                            <span
                              className={
                                option.isRecommended
                                  ? "max-w-[7rem] shrink-0 rounded-full bg-[#047857] px-2 py-1 text-center text-[10px] font-semibold leading-4 text-white sm:text-[11px]"
                                  : "shrink-0 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#64748B] sm:text-[11px]"
                              }
                            >
                              {option.isRecommended
                                ? "Recommended"
                                : `Option #${option.rank}`}
                            </span>
                          </div>

                          <dl className="mt-3 grid grid-cols-2 gap-2 border-y border-[#E2E8F0] py-2.5 text-xs">
                            <div>
                              <dt className="text-[11px] text-[#64748B]">
                                Best-fit task
                              </dt>
                              <dd className="font-medium text-[#0F172A]">
                                {item.taskType}
                              </dd>
                            </div>
                            <div className="text-right">
                              <dt className="text-[11px] text-[#64748B]">
                                Quality tier
                              </dt>
                              <dd className="font-semibold text-[#0F172A]">
                                {option.taskQualityTier}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[11px] text-[#64748B]">
                                Est. monthly cost
                              </dt>
                              <dd className="font-semibold text-[#0F172A] tabular-nums">
                                {formatUsd(option.estimatedMonthlyCost)}
                                <span className="block text-[10px] font-normal text-[#64748B]">
                                  {formatUsd(option.estimatedMonthlyCost * 12)} / yr projected
                                </span>
                              </dd>
                            </div>
                            <div className="text-right">
                              <dt className="text-[11px] text-[#64748B]">
                                Monthly savings
                              </dt>
                              <dd className="font-semibold text-[#047857] tabular-nums">
                                {formatUsd(option.monthlySavings)} (
                                {formatSavingsPercentage(
                                  option.savingsPercentage,
                                )}
                                )
                              </dd>
                            </div>
                          </dl>

                          <div className="mt-3 space-y-2 text-xs leading-5">
                            <div>
                              <p className="font-medium text-[#0F172A]">
                                Why recommended
                              </p>
                              <p className="text-[#64748B]">{option.reason}</p>
                            </div>
                            <div>
                              <p className="font-medium text-[#0F172A]">
                                Quality &amp; capability trade-offs
                              </p>
                              <p className="text-[#64748B]">
                                {option.tradeOffs}
                              </p>
                            </div>
                          </div>
                        </div>

                        <p className="font-mono-code mt-3 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#64748B] tabular-nums">
                          Rates: ${option.inputRatePerMillion} in / $
                          {option.outputRatePerMillion} out per 1M
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    role="status"
                    className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs leading-5 text-[#64748B]"
                  >
                    <p className="font-semibold text-[#0F172A]">
                      Retaining {item.currentProvider}{" "}
                      {item.currentModelDisplayName}
                    </p>
                    <p className="mt-1">{item.noAlternativeReason}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Five Optimization Strategies (Expandable Accordions) */}
      <section aria-labelledby="optimization-strategies-heading" className="space-y-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-6">
          <h2
            id="optimization-strategies-heading"
            className="text-sm font-semibold text-[#0F172A]"
          >
            Five Optimization Strategies
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#64748B]">
            <span className="font-semibold text-[#0F172A]">
              Evaluation order &amp; double-counting prevention:
            </span>{" "}
            TokenMeter evaluates (1) Model Switching first, then applies (2)
            Prompt Caching (input-only with 80% cache-hit assumption) and (3)
            Batch Processing sequentially on the selected model respecting
            provider stacking rules. (4) Dynamic Routing is evaluated as a
            mutually exclusive alternative to Full Model Switching and selects the
            cheaper path. (5) Committed Capacity (opt-in 20% assumed list-price
            discount) never stacks on top of caching or batch discounts.
          </p>
        </div>

        {/* 1. Model Switching */}
        <StrategyAccordion
          icon={LayersIcon}
          title="1. Model Switching"
          summaryText="Routes workloads to lower-cost models meeting task-specific quality tiers and context limits."
          savingsMonthly={committedOptimization.modelSwitchingMonthlySavings}
          eligibilityLabel={`${recommendations.optimizedWorkloadCount} of ${recommendations.workloads.length} switched`}
          defaultOpen
        >
          <div className="space-y-3 rounded-lg border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#64748B]">
            <p>
              Model switching accounts for{" "}
              <span className="font-semibold text-[#047857] tabular-nums">
                {formatUsd(committedOptimization.modelSwitchingMonthlySavings)} /
                mo
              </span>{" "}
              ({formatUsd(committedOptimization.modelSwitchingAnnualSavings)} /
              yr) in net savings after selecting between full model switching
              and dynamic routing per workload.
            </p>
            <p>
              Candidates are restricted to verified catalog models whose
              documented task quality tier meets or exceeds your workload&apos;s
              quality requirement and request token context length.
            </p>
          </div>
        </StrategyAccordion>

        {/* 2. Prompt Caching */}
        <StrategyAccordion
          icon={DatabaseIcon}
          title="2. Prompt Caching"
          summaryText="Reduces repeated system-prompt input token costs assuming an 80% cache-hit rate on repeated prefixes."
          savingsMonthly={committedOptimization.promptCachingMonthlySavings}
          eligibilityLabel={`${cachingOptimization.cachedWorkloadCount} of ${cachingOptimization.workloads.length} cached`}
        >
          <PromptCachingSection optimization={cachingOptimization} />
        </StrategyAccordion>

        {/* 3. Batch Processing */}
        <StrategyAccordion
          icon={ClockIcon}
          title="3. Batch Processing"
          summaryText="Applies asynchronous 24-hour provider batch pricing only to batch-eligible requests."
          savingsMonthly={committedOptimization.batchMonthlySavings}
          eligibilityLabel={`${batchOptimization.batchedWorkloadCount} of ${batchOptimization.workloads.length} batched`}
        >
          <BatchProcessingSection optimization={batchOptimization} />
        </StrategyAccordion>

        {/* 4. Dynamic Routing */}
        <StrategyAccordion
          icon={GitBranchIcon}
          title="4. Dynamic Routing"
          summaryText="Splits traffic between a cheaper model for simple prompts and your original model for complex prompts."
          savingsMonthly={committedOptimization.dynamicRoutingMonthlySavings}
          eligibilityLabel={`${routingOptimization.selectedRoutingCount} routed · ${routingOptimization.selectedSwitchingCount} full switch`}
        >
          <DynamicRoutingSection
            optimization={routingOptimization}
            simplePercentageInput={simpleRoutingInput}
            splitError={routingSplitError}
            onSimplePercentageChange={onSimpleRoutingChange}
          />
        </StrategyAccordion>

        {/* 5. Committed Capacity */}
        <StrategyAccordion
          icon={ShieldCheckIcon}
          title="5. Committed Capacity"
          summaryText="Opt-in 20% assumed flat discount on list pricing evaluated non-stacking against caching and batch rates."
          savingsMonthly={committedOptimization.committedCapacityMonthlySavings}
          eligibilityLabel={
            committedCapacityEnabled
              ? `${committedOptimization.selectedCommitmentCount} selected (20% assumed)`
              : "Disabled (opt-in)"
          }
        >
          <CommittedCapacitySection
            optimization={committedOptimization}
            enabled={committedCapacityEnabled}
            onToggle={onCommittedCapacityToggle}
          />
        </StrategyAccordion>
      </section>

      {/* Threshold-Driven Conversion Features */}
      <SavingsCtaSection
        optimization={committedOptimization}
        workloads={workloads}
        simpleRoutingPercentage={validSimpleRoutingPct}
        committedCapacityEnabled={committedCapacityEnabled}
        onNavigateSave={onSaveShareClick}
      />
    </div>
  );
}
