import { formatUsd, type CombinedResults } from "@/lib/calculator";

interface CostAnalysisPanelProps {
  workloadCount: number;
  hasValidationError: boolean;
  results: CombinedResults | null;
}

/**
 * Right-hand cost analysis panel showing combined totals and per-workload breakdowns.
 */
export function CostAnalysisPanel({
  workloadCount,
  hasValidationError,
  results,
}: CostAnalysisPanelProps) {
  const inputSharePercent =
    results && results.combinedMonthlyCost > 0
      ? Math.round(
          (results.combinedInputCost / results.combinedMonthlyCost) * 100,
        )
      : 0;
  const outputSharePercent =
    results && results.combinedMonthlyCost > 0 ? 100 - inputSharePercent : 0;

  const badgeCount = results ? results.workloads.length : workloadCount;

  return (
    <section
      aria-labelledby="analysis-heading"
      className="rounded-lg border border-slate-200 bg-white shadow-2xs lg:sticky lg:top-6"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="analysis-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Cost Analysis
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Combined and per-workload spend in USD.
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
          {badgeCount} {badgeCount === 1 ? "Workload" : "Workloads"}
        </span>
      </div>

      {!results ? (
        <div className="divide-y divide-slate-200">
          <div className="px-6 py-6">
            <div
              className={
                hasValidationError
                  ? "rounded-md border border-red-200 bg-red-50/70 p-4"
                  : "rounded-md border border-slate-200 bg-slate-50 p-4"
              }
            >
              <p
                className={
                  hasValidationError
                    ? "text-xs font-semibold text-red-800"
                    : "text-xs font-semibold text-slate-800"
                }
              >
                {hasValidationError
                  ? "Validation error in workload form"
                  : "Ready to calculate"}
              </p>
              <p
                className={
                  hasValidationError
                    ? "mt-1 text-xs leading-5 text-red-700"
                    : "mt-1 text-xs leading-5 text-slate-500"
                }
              >
                {hasValidationError
                  ? "Review the highlighted fields on the left across all workloads and correct any invalid inputs."
                  : "Configure one or more workloads on the left, then select Calculate Cost to view individual and combined totals."}
              </p>
            </div>
          </div>

          <div className="px-6 py-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-md border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs text-slate-400">Combined Monthly Cost</p>
                <p className="mt-1.5 text-2xl font-semibold text-slate-300 tabular-nums">
                  —
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs text-slate-400">Combined Yearly Cost</p>
                <p className="mt-1.5 text-2xl font-semibold text-slate-300 tabular-nums">
                  —
                </p>
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-md border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-400">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">Component</th>
                    <th className="px-3.5 py-2 text-right font-medium">
                      Tokens
                    </th>
                    <th className="px-3.5 py-2 text-right font-medium">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-300">
                  <tr>
                    <td className="px-3.5 py-2.5">Input</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">—</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">—</td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-2.5">Output</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">—</td>
                    <td className="px-3.5 py-2.5 text-right tabular-nums">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-slate-200">
          {/* Combined Monthly & Yearly Totals */}
          <div className="bg-slate-50/50 px-6 py-5">
            {results.pricedCount > 0 ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Combined Monthly Cost
                    </p>
                    <p className="mt-1 text-2xl font-semibold tracking-tight text-[#0f2942] tabular-nums">
                      {formatUsd(results.combinedMonthlyCost)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {results.unavailableCount > 0
                        ? `Covers ${results.pricedCount} of ${results.workloads.length} workloads`
                        : "Standard tier monthly estimate"}
                    </p>
                  </div>

                  <div className="rounded-md border border-slate-200 bg-white p-4">
                    <p className="text-xs font-medium text-slate-500">
                      Combined Yearly Cost (12 mo)
                    </p>
                    <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                      {formatUsd(results.combinedYearlyCost)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Annualized run rate
                    </p>
                  </div>
                </div>

                {results.combinedMonthlyCost > 0 && (
                  <div className="mt-4 rounded-md border border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-600">
                        Combined Cost Distribution
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        Input {inputSharePercent}% &middot; Output{" "}
                        {outputSharePercent}%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
                    >
                      <div
                        className="bg-[#0f2942]"
                        style={{ width: `${inputSharePercent}%` }}
                      />
                      <div
                        className="bg-slate-400"
                        style={{ width: `${outputSharePercent}%` }}
                      />
                    </div>
                  </div>
                )}

                {results.unavailableCount > 0 && (
                  <p
                    role="status"
                    className="mt-3 rounded-md border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900"
                  >
                    {results.unavailableCount}{" "}
                    {results.unavailableCount === 1
                      ? "workload uses"
                      : "workloads use"}{" "}
                    a model without official active pricing and is excluded from
                    the USD total.
                  </p>
                )}
              </>
            ) : (
              <div
                role="status"
                className="rounded-md border border-amber-200 bg-amber-50/80 p-4 text-xs leading-5 text-amber-900"
              >
                <p className="font-semibold">
                  Official pricing is unavailable for all selected models
                </p>
                <p className="mt-1 text-amber-800">
                  Token totals are calculated below. Select a model with active
                  official pricing to view USD estimates.
                </p>
              </div>
            )}
          </div>

          {/* Combined Input / Output Breakdown */}
          <div className="px-6 py-5">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Combined Input &amp; Output Breakdown
            </h3>

            <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">Component</th>
                    <th className="px-3.5 py-2.5 text-right font-medium">
                      Monthly Tokens
                    </th>
                    <th className="px-3.5 py-2.5 text-right font-medium">
                      Monthly Cost
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  <tr>
                    <td className="px-3.5 py-3 text-sm font-medium text-slate-900">
                      Input
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {results.totalInputTokens.toLocaleString()}
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {results.pricedCount > 0
                        ? formatUsd(results.combinedInputCost)
                        : "—"}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3.5 py-3 text-sm font-medium text-slate-900">
                      Output
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {results.totalOutputTokens.toLocaleString()}
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {results.pricedCount > 0
                        ? formatUsd(results.combinedOutputCost)
                        : "—"}
                    </td>
                  </tr>
                </tbody>
                {results.pricedCount > 0 && (
                  <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-900">
                    <tr>
                      <td className="px-3.5 py-2.5">Combined Monthly</td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {(
                          results.totalInputTokens + results.totalOutputTokens
                        ).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[#0f2942] tabular-nums">
                        {formatUsd(results.combinedMonthlyCost)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Individual Workload Breakdown */}
          <div className="px-6 py-5">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Individual Workloads
            </h3>

            <div className="mt-3 space-y-3">
              {results.workloads.map((item) => (
                <div
                  key={item.id}
                  className="rounded-md border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Workload {item.index + 1} &middot; {item.provider}{" "}
                        {item.modelDisplayName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {item.modelId} ({item.category}) &middot;{" "}
                        {item.taskType} &middot; {item.qualityRequirement}
                      </p>
                    </div>
                    {item.costs ? (
                      <div className="text-right">
                        <p className="text-sm font-semibold text-[#0f2942] tabular-nums">
                          {formatUsd(item.costs.monthlyCost)} / mo
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatUsd(item.costs.yearlyCost)} / yr
                        </p>
                      </div>
                    ) : (
                      <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                        Pricing unavailable
                      </span>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200/80 pt-2.5 text-xs text-slate-600 tabular-nums">
                    <span>
                      In: {item.totalInputTokens.toLocaleString()} tokens
                      {item.costs ? ` (${formatUsd(item.costs.inputCost)})` : ""}
                    </span>
                    <span className="text-right">
                      Out: {item.totalOutputTokens.toLocaleString()} tokens
                      {item.costs
                        ? ` (${formatUsd(item.costs.outputCost)})`
                        : ""}
                    </span>
                    <span>Prefix: {item.repeatedPrefixPercentage}%</span>
                    <span className="text-right">
                      Batch: {item.batchEligiblePercentage}%
                    </span>
                  </div>

                  {!item.costs && item.pricingMessage && (
                    <p className="mt-2 text-xs text-amber-800">
                      {item.pricingMessage}
                    </p>
                  )}

                  {item.conditionalPricingNote && (
                    <p className="mt-2 border-t border-slate-200/80 pt-2 text-[11px] leading-4 text-slate-500">
                      Note: {item.conditionalPricingNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
