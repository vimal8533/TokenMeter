import Link from "next/link";
import { AppHeader } from "@/components/calculator/AppHeader";
import { SavingsBreakdownChart } from "@/components/calculator/SavingsBreakdownChart";
import { formatUsd } from "@/lib/calculator";
import type { PublicSavingsReport } from "@/lib/public-reports";
import { formatSavingsPercentage } from "@/lib/recommendations";

interface PublicReportViewProps {
  report: PublicSavingsReport;
}

function formatUtcDate(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) {
    return "Generated recently";
  }
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function formatStrategyLabel(strategy: string): string {
  if (strategy === "full-model-switching") {
    return "Full Model Switching";
  }
  if (strategy === "dynamic-routing") {
    return "Dynamic Routing";
  }
  return "Retained Current Model";
}

/**
 * Renders an anonymized, read-only public cost optimization report containing
 * strictly allowlisted non-personal pricing and workload fields.
 */
export function PublicReportView({ report }: PublicReportViewProps) {
  const { summary, settings, strategyContributions, workloads } = report;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Top Banner */}
        <section className="rounded-lg border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-6 shadow-2xs">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-wider text-emerald-700 uppercase">
                  Shared Savings Report
                </span>
                <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Generated {formatUtcDate(report.createdAt)} UTC
                </span>
              </div>
              <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
                LLM Cost Optimization Summary
              </h1>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Read-only TokenMeter estimate across {workloads.length}{" "}
                {workloads.length === 1 ? "workload" : "workloads"}. Personal
                contact, company, and account fields are omitted from public
                reports.
              </p>
            </div>

            <div className="shrink-0">
              <Link
                href="/"
                className="inline-flex w-full items-center justify-center rounded-md bg-[#0f2942] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none sm:w-auto"
              >
                Run Your Own Estimate
              </Link>
            </div>
          </div>
        </section>

        {/* Key Metrics & Optimization Strategies Overview */}
        <section
          aria-labelledby="public-report-overview-heading"
          className="mt-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
            <div>
              <h2
                id="public-report-overview-heading"
                className="text-sm font-semibold text-slate-900"
              >
                Cost &amp; Savings Overview
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Verified server-recalculated baseline spend vs optimized monthly
                and annual totals.
              </p>
            </div>
            <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
              {workloads.length}{" "}
              {workloads.length === 1 ? "Workload" : "Workloads"}
            </span>
          </div>

          <div className="divide-y divide-slate-200">
            <div className="bg-slate-50/50 px-6 py-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Original monthly cost
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatUsd(summary.currentMonthlyCost)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Optimized monthly cost
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#0f2942] tabular-nums">
                    {formatUsd(summary.optimizedMonthlyCost)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Monthly savings
                  </p>
                  <p
                    className={
                      summary.monthlySavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatUsd(summary.monthlySavings)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Annual savings
                  </p>
                  <p
                    className={
                      summary.annualSavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatUsd(summary.annualSavings)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Savings percentage
                  </p>
                  <p
                    className={
                      summary.savingsPercentage > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatSavingsPercentage(summary.savingsPercentage)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                    Optimization Strategies Breakdown
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Routing split: {settings.simpleRoutingPercentage}% simple /{" "}
                    {settings.complexRoutingPercentage}% complex &middot;
                    Committed capacity:{" "}
                    {settings.committedCapacityEnabled
                      ? "Enabled (20% assumed list discount)"
                      : "Disabled"}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-600">
                      Model switching
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatUsd(strategyContributions.modelSwitchingMonthly)} /
                      mo
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-600">
                      Dynamic routing
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatUsd(strategyContributions.dynamicRoutingMonthly)} /
                      mo
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-600">
                      Prompt caching
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatUsd(strategyContributions.promptCachingMonthly)} /
                      mo
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-600">
                      Batch processing
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatUsd(strategyContributions.batchProcessingMonthly)} /
                      mo
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                    <span className="font-medium text-slate-600">
                      Committed capacity
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatUsd(
                        strategyContributions.committedCapacityMonthly,
                      )}{" "}
                      / mo
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Reusable Savings Breakdown Chart */}
            <SavingsBreakdownChart
              savings={{
                modelSwitchingMonthly:
                  strategyContributions.modelSwitchingMonthly,
                promptCachingMonthly:
                  strategyContributions.promptCachingMonthly,
                batchProcessingMonthly:
                  strategyContributions.batchProcessingMonthly,
                dynamicRoutingMonthly:
                  strategyContributions.dynamicRoutingMonthly,
                committedCapacityMonthly:
                  strategyContributions.committedCapacityMonthly,
                totalMonthlySavings: summary.monthlySavings,
              }}
            />

            {/* Workload Details & Recommended Models */}
            <div className="space-y-4 px-6 py-5">
              <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Workload Details &amp; Recommended Models
              </h3>

              <div className="space-y-4">
                {workloads.map((w) => (
                  <div
                    key={w.index}
                    className="rounded-md border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Workload {w.index + 1} &middot; {w.provider}{" "}
                          {w.modelDisplayName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Task: {w.taskType} &middot; Requirement:{" "}
                          {w.qualityRequirement} &middot; Strategy:{" "}
                          {formatStrategyLabel(w.selectedStrategy)}
                        </p>
                      </div>

                      <div className="text-right text-xs tabular-nums">
                        {w.recommendedModelDisplayName ? (
                          <p className="font-semibold text-emerald-700">
                            Recommended:{" "}
                            {w.recommendedProvider
                              ? `${w.recommendedProvider} `
                              : ""}
                            {w.recommendedModelDisplayName}
                          </p>
                        ) : (
                          <p className="font-medium text-slate-700">
                            Retained current model
                          </p>
                        )}
                        {w.baselineMonthlyCost !== null &&
                          w.finalOptimizedMonthlyCost !== null && (
                            <p className="mt-0.5 text-slate-500">
                              {formatUsd(w.baselineMonthlyCost)} &rarr;{" "}
                              {formatUsd(w.finalOptimizedMonthlyCost)} / mo
                            </p>
                          )}
                      </div>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
                      <div className="rounded border border-slate-200 bg-white p-3">
                        <dt className="text-[11px] text-slate-500">
                          Monthly requests
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                          {w.monthlyRequests.toLocaleString()}
                        </dd>
                      </div>
                      <div className="rounded border border-slate-200 bg-white p-3">
                        <dt className="text-[11px] text-slate-500">
                          Input tokens / req
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                          {w.inputTokens.toLocaleString()}
                        </dd>
                      </div>
                      <div className="rounded border border-slate-200 bg-white p-3">
                        <dt className="text-[11px] text-slate-500">
                          Output tokens / req
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                          {w.outputTokens.toLocaleString()}
                        </dd>
                      </div>
                      <div className="rounded border border-slate-200 bg-white p-3">
                        <dt className="text-[11px] text-slate-500">
                          Repeated prefix
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                          {w.repeatedPrefixPercentage}%
                        </dd>
                      </div>
                      <div className="rounded border border-slate-200 bg-white p-3">
                        <dt className="text-[11px] text-slate-500">
                          Batch eligible
                        </dt>
                        <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                          {w.batchEligiblePercentage}%
                        </dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>TokenMeter · Anonymized Public Cost Report</span>
          <span>Report ID: {report.shareId}</span>
        </div>
      </footer>
    </div>
  );
}
