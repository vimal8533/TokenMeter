import { getSampleDemoPreview } from "@/data/sample-report";
import { formatUsd } from "@/lib/calculator";

/**
 * Embedded illustrative product dashboard preview displaying three example workloads,
 * monthly/annual cost summary, compact model comparison table, and savings bar strip.
 */
export function SavingsPreviewCard() {
  const demo = getSampleDemoPreview();

  const totalStrategies = [
    {
      label: "Model Switching",
      amount: demo.strategyContributions.modelSwitchingMonthly,
      colorClass: "bg-[#0F172A]",
    },
    {
      label: "Dynamic Routing",
      amount: demo.strategyContributions.dynamicRoutingMonthly,
      colorClass: "bg-[#059669]",
    },
    {
      label: "Prompt Caching",
      amount: demo.strategyContributions.promptCachingMonthly,
      colorClass: "bg-emerald-400",
    },
    {
      label: "Batch Processing",
      amount: demo.strategyContributions.batchProcessingMonthly,
      colorClass: "bg-slate-400",
    },
  ].filter((item) => item.amount > 0);

  return (
    <aside
      aria-label="Illustrative TokenMeter dashboard preview"
      className="overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_18px_48px_rgba(15,35,58,0.09)] ring-1 ring-white"
    >
      {/* Window chrome / Demo banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE5EE] bg-[#F7F9FC] px-5 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-[#059669]" aria-hidden="true" />
          <span className="text-xs font-semibold text-[#0F172A]">
            Optimization Preview
          </span>
          <span className="text-xs text-[#64748B]">
            &middot; 3 example workloads
          </span>
        </div>

        <span className="rounded-md border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64748B]">
          Illustrative Demo Data
        </span>
      </div>

      <div className="p-4 sm:p-6">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-[#E4EAF1] bg-[#F7F9FC] p-3.5 sm:p-4">
            <p className="text-xs font-medium text-[#64748B]">
              Current Monthly Cost
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {formatUsd(demo.currentMonthlyCost)}
            </p>
          </div>

          <div className="rounded-xl border border-[#E4EAF1] bg-[#F7F9FC] p-3.5 sm:p-4">
            <p className="text-xs font-medium text-[#64748B]">
              Optimized Monthly Cost
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
              {formatUsd(demo.optimizedMonthlyCost)}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-[#EAF7F1] p-3.5 sm:p-4">
            <p className="text-xs font-medium text-[#047857]">
              Monthly Savings
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-[#087A58] tabular-nums">
              {formatUsd(demo.monthlySavings)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#087A58] tabular-nums">
              {formatUsd(demo.annualSavings)} projected / year
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-[#EAF7F1] p-3.5 sm:p-4">
            <p className="text-xs font-medium text-[#047857]">
              Cost Reduction
            </p>
            <p className="mt-1 text-xl font-semibold tracking-tight text-[#087A58] tabular-nums">
              {demo.savingsPercentage.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Compact Model Comparison Table */}
        <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E8F0]">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5 font-medium">Example Workload</th>
                <th className="px-4 py-2.5 font-medium">Baseline Model</th>
                <th className="px-4 py-2.5 font-medium">Recommended Fit</th>
                <th className="px-4 py-2.5 text-right font-medium">Current</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  Optimized
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {demo.workloads.map((row) => (
                <tr key={row.name}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0F172A]">{row.name}</p>
                    <p className="text-[11px] text-[#64748B]">{row.taskType}</p>
                  </td>
                  <td className="font-mono-code px-4 py-3 text-[#64748B]">
                    {row.currentModel}
                  </td>
                  <td className="font-mono-code px-4 py-3 font-medium text-[#0F172A]">
                    {row.recommendedModel}
                  </td>
                  <td className="px-4 py-3 text-right text-[#64748B] tabular-nums">
                    {formatUsd(row.currentMonthlyCost)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-[#047857] tabular-nums">
                    {formatUsd(row.optimizedMonthlyCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Small Savings Visualization Bar */}
        <div className="mt-5 rounded-xl border border-[#E4EAF1] bg-[#F7F9FC] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#0F172A]">
              Monthly Savings Attribution (Example)
            </span>
            <span className="font-semibold text-[#047857] tabular-nums">
              {formatUsd(demo.monthlySavings)} / mo saved
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
          >
            {totalStrategies.map((strategy) => {
              const widthPct =
                demo.monthlySavings > 0
                  ? (strategy.amount / demo.monthlySavings) * 100
                  : 0;
              return (
                <div
                  key={strategy.label}
                  className={strategy.colorClass}
                  style={{ width: `${Math.max(widthPct, 2)}%` }}
                />
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-[#64748B]">
            {totalStrategies.map((strategy) => (
              <span
                key={strategy.label}
                className="inline-flex items-center gap-1.5 tabular-nums"
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-xs ${strategy.colorClass}`}
                />
                <span>{strategy.label}:</span>
                <span className="font-medium text-[#0F172A]">
                  {formatUsd(strategy.amount)}
                </span>
              </span>
            ))}
          </div>
        </div>

        <p className="mt-3 text-[11px] leading-4 text-[#64748B]">
          Illustrative demo data modeled from verified pricing tables. Actual
          savings vary by prompt length, quality tier requirements, and cache
          hit behavior.
        </p>
      </div>
    </aside>
  );
}
