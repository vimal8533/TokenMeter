export interface SubmittedResults {
  provider: string;
  model: string;
  inputRatePerMillion: number | null;
  outputRatePerMillion: number | null;
  monthlyRequests: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  costs: {
    inputCost: number;
    outputCost: number;
    monthlyCost: number;
    yearlyCost: number;
  } | null;
  pricingMessage?: string;
}

interface CostAnalysisPanelProps {
  selectedProvider: string;
  selectedModel: string;
  hasValidationError: boolean;
  submittedValues: SubmittedResults | null;
  formatUsd: (amount: number) => string;
}

/**
 * Right-hand cost analysis panel rendering empty/validation states, monthly projection, and token breakdown.
 */
export function CostAnalysisPanel({
  selectedProvider,
  selectedModel,
  hasValidationError,
  submittedValues,
  formatUsd,
}: CostAnalysisPanelProps) {
  const inputSharePercent =
    submittedValues?.costs && submittedValues.costs.monthlyCost > 0
      ? Math.round(
          (submittedValues.costs.inputCost /
            submittedValues.costs.monthlyCost) *
            100,
        )
      : 0;
  const outputSharePercent =
    submittedValues?.costs && submittedValues.costs.monthlyCost > 0
      ? 100 - inputSharePercent
      : 0;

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
            Estimated monthly and annualized spend in USD.
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
          {submittedValues
            ? `${submittedValues.provider} · ${submittedValues.model}`
            : `${selectedProvider} · ${selectedModel}`}
        </span>
      </div>

      {!submittedValues ? (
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
                  ? "Review the highlighted fields on the left and correct any empty, negative, or out-of-range inputs."
                  : "Enter your monthly request volume and token sizes on the left, then select Calculate Cost."}
              </p>
            </div>
          </div>

          <div className="px-6 py-5">
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-md border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs text-slate-400">Total Monthly Cost</p>
                <p className="mt-1.5 text-2xl font-semibold text-slate-300 tabular-nums">
                  —
                </p>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50/50 p-4">
                <p className="text-xs text-slate-400">Yearly Cost (12 mo)</p>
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
          {/* Primary Monthly & Yearly Summary */}
          {submittedValues.costs ? (
            <div className="bg-slate-50/50 px-6 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total Monthly Cost
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-[#0f2942] tabular-nums">
                    {formatUsd(submittedValues.costs.monthlyCost)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Standard tier monthly estimate
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Yearly Cost (12 Months)
                  </p>
                  <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {formatUsd(submittedValues.costs.yearlyCost)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Annualized run rate
                  </p>
                </div>
              </div>

              {submittedValues.costs.monthlyCost > 0 && (
                <div className="mt-4 rounded-md border border-slate-200 bg-white px-4 py-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-600">
                      Cost Distribution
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
            </div>
          ) : (
            <div className="px-6 py-5">
              <div
                role="status"
                className="rounded-md border border-amber-200 bg-amber-50/80 p-4 text-xs leading-5 text-amber-900"
              >
                <p className="font-semibold">
                  Pricing unavailable for {submittedValues.provider} &middot;{" "}
                  {submittedValues.model}
                </p>
                <p className="mt-1 text-amber-800">
                  {submittedValues.pricingMessage}
                </p>
              </div>
            </div>
          )}

          {/* Input / Output Token & Cost Breakdown */}
          <div className="px-6 py-5">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Input &amp; Output Breakdown
            </h3>

            <div className="mt-3 overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">Component</th>
                    <th className="px-3.5 py-2.5 text-right font-medium">
                      Rate / 1M
                    </th>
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
                    <td className="px-3.5 py-3">
                      <p className="text-sm font-medium text-slate-900">
                        Input
                      </p>
                      <p className="text-slate-500 tabular-nums">
                        {submittedValues.monthlyRequests.toLocaleString()}{" "}
                        &times; {submittedValues.inputTokens.toLocaleString()}
                      </p>
                    </td>
                    <td className="px-3.5 py-3 text-right text-slate-600 tabular-nums">
                      {submittedValues.inputRatePerMillion !== null
                        ? `$${submittedValues.inputRatePerMillion.toFixed(2)}`
                        : "—"}
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {submittedValues.totalInputTokens.toLocaleString()}
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {submittedValues.costs
                        ? formatUsd(submittedValues.costs.inputCost)
                        : "—"}
                    </td>
                  </tr>

                  <tr>
                    <td className="px-3.5 py-3">
                      <p className="text-sm font-medium text-slate-900">
                        Output
                      </p>
                      <p className="text-slate-500 tabular-nums">
                        {submittedValues.monthlyRequests.toLocaleString()}{" "}
                        &times; {submittedValues.outputTokens.toLocaleString()}
                      </p>
                    </td>
                    <td className="px-3.5 py-3 text-right text-slate-600 tabular-nums">
                      {submittedValues.outputRatePerMillion !== null
                        ? `$${submittedValues.outputRatePerMillion.toFixed(2)}`
                        : "—"}
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {submittedValues.totalOutputTokens.toLocaleString()}
                    </td>
                    <td className="px-3.5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {submittedValues.costs
                        ? formatUsd(submittedValues.costs.outputCost)
                        : "—"}
                    </td>
                  </tr>
                </tbody>
                {submittedValues.costs && (
                  <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold text-slate-900">
                    <tr>
                      <td className="px-3.5 py-2.5" colSpan={2}>
                        Total Monthly
                      </td>
                      <td className="px-3.5 py-2.5 text-right tabular-nums">
                        {(
                          submittedValues.totalInputTokens +
                          submittedValues.totalOutputTokens
                        ).toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[#0f2942] tabular-nums">
                        {formatUsd(submittedValues.costs.monthlyCost)}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>

          {/* Recorded Workload Characteristics */}
          <div className="px-6 py-4">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Workload Parameters
            </h3>
            <dl className="mt-2.5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-slate-500">Repeated Prefix</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {submittedValues.repeatedPrefixPercentage}%
                </dd>
              </div>
              <div className="rounded-md border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
                <dt className="text-slate-500">Batch Eligible</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
                  {submittedValues.batchEligiblePercentage}%
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </section>
  );
}
