import Link from "next/link";
import { SavingsBreakdownChart } from "@/components/calculator/SavingsBreakdownChart";
import { SpendTrajectoryChart } from "@/components/calculator/SpendTrajectoryChart";
import { ShareReportButton } from "@/components/report/ShareReportButton";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { formatUsd } from "@/lib/calculator";
import type { PublicSavingsReport } from "@/lib/public-reports";
import { formatSavingsPercentage } from "@/lib/recommendations";

interface PublicReportViewProps {
  report: PublicSavingsReport;
  isSampleDemo?: boolean;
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

/**
 * Screen 5 — Read-only public savings report displaying anonymized workload economics,
 * charts, recommended model mapping, and optimization breakdown without private lead data.
 */
export function PublicReportView({
  report,
  isSampleDemo = false,
}: PublicReportViewProps) {
  const { summary, settings, strategyContributions, workloads } = report;
  const sharePath = isSampleDemo
    ? "/sample-report"
    : `/report/${report.shareId}`;

  const strategiesList = [
    {
      name: "1. Model Switching",
      explanation:
        "Switches baseline models to lower-cost verified models meeting task quality and context requirements.",
      savings: strategyContributions.modelSwitchingMonthly,
      assumption:
        "Evaluated first against official list pricing without degrading minimum required task quality tiers.",
    },
    {
      name: "2. Prompt Caching",
      explanation:
        "Applies official cached input read/write pricing to repeated prompt prefixes above provider minimum lengths.",
      savings: strategyContributions.promptCachingMonthly,
      assumption:
        "Assumes an 80% cache-hit rate on repeated prefixes (20% cache writes/misses); output costs stay unchanged.",
    },
    {
      name: "3. Batch Processing",
      explanation:
        "Applies provider-specific asynchronous 24-hour batch discounts strictly to batch-eligible requests.",
      savings: strategyContributions.batchProcessingMonthly,
      assumption:
        "Stacks with prompt caching only where officially supported (Anthropic); regular traffic remains at standard rates.",
    },
    {
      name: "4. Dynamic Routing",
      explanation:
        "Routes simpler requests to a smaller eligible model while retaining the baseline model for complex prompts.",
      savings: strategyContributions.dynamicRoutingMonthly,
      assumption: `Evaluated at ${settings.simpleRoutingPercentage}% simple / ${settings.complexRoutingPercentage}% complex split as an alternative to full model switching.`,
    },
    {
      name: "5. Committed Capacity",
      explanation:
        "Evaluates an optional flat commitment discount against non-stacked list pricing.",
      savings: strategyContributions.committedCapacityMonthly,
      assumption: settings.committedCapacityEnabled
        ? "Enabled with an illustrative 20% flat list-price discount assumption (minimum spend obligations apply)."
        : "Opt-in disabled by default; requires contractual minimum spend commitments.",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Screen 5 Header */}
      <header className="sticky top-0 z-40 border-b border-[#DCE5EE] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.035)]">
        <div className="mx-auto flex min-h-16 max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <BrandLogo href="/" size="sm" />
            <span className="hidden text-slate-300 sm:inline">/</span>
            <span className="font-mono-code rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
              {isSampleDemo
                ? "Sample Demo Report"
                : `ID: ${report.shareId.slice(0, 8)}…`}
            </span>
            <span className="hidden text-xs text-[#64748B] md:inline">
              {isSampleDemo
                ? "Illustrative Demo"
                : `${formatUtcDate(report.createdAt)} UTC`}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <ShareReportButton
              sharePath={sharePath}
              reportId={isSampleDemo ? undefined : report.shareId}
            />
            <Link
              href="/calculator"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:text-sm"
            >
              <span>New Analysis</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {isSampleDemo && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900"
          >
            <p>
              <span className="font-semibold">Illustrative Demo Report:</span>{" "}
              Figures below show an example three-workload configuration calculated
              with TokenMeter&apos;s deterministic rate engine—not actual customer results.
            </p>
            <Link
              href="/calculator"
              prefetch={false}
              className="shrink-0 font-semibold text-[#0F172A] underline underline-offset-2"
            >
              Configure your workloads &rarr;
            </Link>
          </div>
        )}

        {/* Title & Privacy Banner */}
        <section className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_10px_32px_rgba(15,35,58,0.05)] sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#047857] uppercase">
                {isSampleDemo
                  ? "Illustrative Optimization Report"
                  : "Verified Public Savings Report"}
              </p>
              <h1 className="mt-1 text-xl font-semibold tracking-[-0.035em] text-[#102238] sm:text-3xl">
                LLM Cost Optimization Summary
              </h1>
              <p className="mt-1 text-xs leading-5 text-[#64748B]">
                Report ID:{" "}
                <span className="font-mono-code text-[#0F172A]">
                  {report.shareId}
                </span>{" "}
                &middot; Generated{" "}
                {isSampleDemo
                  ? "with sample data"
                  : `${formatUtcDate(report.createdAt)} UTC`}
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#64748B]">
              <ShieldCheckIcon className="h-4 w-4 shrink-0 text-[#047857]" />
              <span>
                Anonymized view · Personal contact &amp; company info omitted
              </span>
            </div>
          </div>

          {/* 6 Report Summary KPIs */}
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <dt className="text-[11px] font-medium text-[#64748B]">
                Spend Reduction
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[#047857] tabular-nums">
                {formatSavingsPercentage(summary.savingsPercentage)}
              </dd>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <dt className="text-[11px] font-medium text-[#64748B]">
                Workloads
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[#0F172A] tabular-nums">
                {workloads.length}
              </dd>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <dt className="text-[11px] font-medium text-[#64748B]">
                Current Monthly Spend
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[#0F172A] tabular-nums">
                {formatUsd(summary.currentMonthlyCost)}
              </dd>
            </div>

            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <dt className="text-[11px] font-medium text-[#64748B]">
                Optimized Monthly Spend
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[#0F172A] tabular-nums">
                {formatUsd(summary.optimizedMonthlyCost)}
              </dd>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-[#EAF7F1] p-3.5">
              <dt className="text-[11px] font-medium text-[#047857]">
                Net Monthly Savings
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[#047857] tabular-nums">
                {formatUsd(summary.monthlySavings)}
              </dd>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-[#EAF7F1] p-3.5">
              <dt className="text-[11px] font-medium text-[#047857]">
                Projected Annual Savings
              </dt>
              <dd className="mt-1 text-lg font-semibold text-[#047857] tabular-nums">
                {formatUsd(summary.annualSavings)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Trajectory & Contribution Charts */}
        <section
          aria-label="Report financial projections and savings breakdown"
          className="grid grid-cols-1 gap-6 lg:grid-cols-2"
        >
          <SpendTrajectoryChart
            currentMonthlyCost={summary.currentMonthlyCost}
            optimizedMonthlyCost={summary.optimizedMonthlyCost}
          />

          <SavingsBreakdownChart
            savings={{
              modelSwitchingMonthly: strategyContributions.modelSwitchingMonthly,
              promptCachingMonthly: strategyContributions.promptCachingMonthly,
              batchProcessingMonthly:
                strategyContributions.batchProcessingMonthly,
              dynamicRoutingMonthly: strategyContributions.dynamicRoutingMonthly,
              committedCapacityMonthly:
                strategyContributions.committedCapacityMonthly,
              totalMonthlySavings: summary.monthlySavings,
            }}
          />
        </section>

        {/* Recommended Model Mapping Table */}
        <section
          aria-labelledby="public-model-mapping-heading"
          className="overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_8px_28px_rgba(15,35,58,0.05)]"
        >
          <div className="border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
            <h2
              id="public-model-mapping-heading"
              className="text-sm font-semibold text-[#0F172A]"
            >
              Recommended Model Mapping
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Per-workload model transitions, task quality tiers, and verified
              monthly savings.
            </p>
          </div>

          <div className="space-y-3 p-4 sm:p-5 lg:hidden">
            {workloads.map((w) => {
              const workloadTitle = w.name && w.name.trim() !== ""
                ? w.name
                : `Workload ${w.index + 1}`;
              const savings = w.baselineMonthlyCost !== null && w.finalOptimizedMonthlyCost !== null
                ? Math.max(0, w.baselineMonthlyCost - w.finalOptimizedMonthlyCost)
                : 0;
              const recommendedLabel = w.recommendedModelDisplayName
                ? `${w.recommendedProvider ? `${w.recommendedProvider} ` : ""}${w.recommendedModelDisplayName}`
                : `${w.provider} ${w.modelDisplayName} (Retained)`;

              return (
                <article key={w.index} className="min-w-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <h3 className="break-words text-sm font-semibold text-[#0F172A]">{workloadTitle}</h3>
                  <p className="mt-1 break-words text-xs leading-5 text-[#64748B]">{w.taskType} / {w.monthlyRequests.toLocaleString()} requests / month</p>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-y border-[#E2E8F0] py-3 text-xs">
                    <div className="min-w-0"><dt className="text-[#64748B]">Baseline model</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A]">{w.provider} {w.modelDisplayName}</dd></div>
                    <div className="min-w-0"><dt className="text-[#64748B]">Recommended model</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A]">{recommendedLabel}</dd></div>
                    <div><dt className="text-[#64748B]">Quality tier</dt><dd className="mt-0.5 break-words font-medium text-[#0F172A]">{w.recommendedQualityTier ?? w.qualityRequirement}</dd></div>
                    <div><dt className="text-[#64748B]">Monthly savings</dt><dd className="mt-0.5 font-semibold text-[#047857] tabular-nums">{formatUsd(savings)}</dd></div>
                  </dl>
                  <p className="mt-3 break-words text-xs leading-5 text-[#64748B]">{w.recommendationExplanation ?? `Evaluated for ${w.taskType} (${w.qualityRequirement}).`}</p>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-5 py-3 font-medium">Workload</th>
                  <th className="px-5 py-3 font-medium">Baseline Model</th>
                  <th className="px-5 py-3 font-medium">Recommended Model</th>
                  <th className="px-5 py-3 font-medium">Quality Tier</th>
                  <th className="px-5 py-3 text-right font-medium">
                    Monthly Savings
                  </th>
                  <th className="px-5 py-3 font-medium">Explanation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] bg-white">
                {workloads.map((w) => {
                  const workloadTitle =
                    w.name && w.name.trim() !== ""
                      ? w.name
                      : `Workload ${w.index + 1}`;
                  const monthlyWorkloadSavings =
                    w.baselineMonthlyCost !== null &&
                    w.finalOptimizedMonthlyCost !== null
                      ? Math.max(
                          0,
                          w.baselineMonthlyCost - w.finalOptimizedMonthlyCost,
                        )
                      : 0;
                  const recommendedLabel = w.recommendedModelDisplayName
                    ? `${w.recommendedProvider ? `${w.recommendedProvider} ` : ""}${w.recommendedModelDisplayName}`
                    : `${w.provider} ${w.modelDisplayName} (Retained)`;

                  return (
                    <tr key={w.index} className="align-top">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-[#0F172A]">
                          {workloadTitle}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#64748B]">
                          {w.taskType} &middot;{" "}
                          {w.monthlyRequests.toLocaleString()} req/mo
                        </p>
                      </td>
                      <td className="font-mono-code px-5 py-3.5 text-[#64748B]">
                        {w.provider} {w.modelDisplayName}
                      </td>
                      <td className="font-mono-code px-5 py-3.5 font-medium text-[#0F172A]">
                        {recommendedLabel}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#0F172A]">
                          {w.recommendedQualityTier ?? w.qualityRequirement}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#047857] tabular-nums">
                        {formatUsd(monthlyWorkloadSavings)} / mo
                      </td>
                      <td className="max-w-xs px-5 py-3.5 leading-5 text-[#64748B]">
                        {w.recommendationExplanation ??
                          `Evaluated for ${w.taskType} (${w.qualityRequirement}).`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Optimization Breakdown */}
        <section
          aria-labelledby="public-optimization-breakdown-heading"
          className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
            <div>
              <h2
                id="public-optimization-breakdown-heading"
                className="text-sm font-semibold text-[#0F172A]"
              >
                Optimization Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Strategy contributions reconciled without double-counting against
                total monthly savings.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#047857] tabular-nums">
              Total: {formatUsd(summary.monthlySavings)} / mo
            </span>
          </div>

          <div className="mt-4 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
            {strategiesList.map((strategy) => (
              <div
                key={strategy.name}
                className="flex flex-col justify-between gap-3 bg-white p-4 sm:flex-row sm:items-start"
              >
                <div className="max-w-2xl space-y-1">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    {strategy.name}
                  </p>
                  <p className="text-xs leading-5 text-[#64748B]">
                    {strategy.explanation}
                  </p>
                  <p className="text-[11px] leading-4 text-[#64748B]">
                    <span className="font-medium text-[#0F172A]">
                      Assumptions:
                    </span>{" "}
                    {strategy.assumption}
                  </p>
                </div>

                <div className="shrink-0 text-left sm:text-right">
                  <p className="text-[11px] text-[#64748B]">
                    Estimated monthly savings
                  </p>
                  <p
                    className={
                      strategy.savings > 0
                        ? "mt-0.5 text-sm font-semibold text-[#047857] tabular-nums"
                        : "mt-0.5 text-sm font-semibold text-[#0F172A] tabular-nums"
                    }
                  >
                    {formatUsd(strategy.savings)} / mo
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
