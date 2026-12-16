import { formatUsd } from "@/lib/calculator";
import type {
  CombinedBatchOptimizationSummary,
  WorkloadBatchOptimization,
} from "@/lib/batch-processing";

interface BatchProcessingSectionProps {
  optimization: CombinedBatchOptimizationSummary | null;
}

function formatRequestCount(requests: number): string {
  return Math.round(requests).toLocaleString();
}

function WorkloadBatchCard({ item }: { item: WorkloadBatchOptimization }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Workload {item.workloadIndex + 1} &middot; {item.selectedProvider}{" "}
            {item.selectedModelDisplayName}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {item.switchedFromModelSwitching
              ? "Evaluated on recommended model after model switching"
              : "Evaluated on retained workload model"}{" "}
            &middot; Batch eligible: {item.batchEligiblePercentage}%
            {item.stacksWithPromptCaching
              ? " · Stacks with prompt caching"
              : ""}
          </p>
        </div>

        <div className="text-right text-xs tabular-nums">
          {item.isBatchApplied &&
          item.costBeforeBatch !== null &&
          item.costAfterBatch !== null ? (
            <>
              <p className="font-semibold text-emerald-700">
                Save {formatUsd(item.monthlyBatchSavings)} / mo (
                {formatUsd(item.annualBatchSavings)} / yr)
              </p>
              <p className="mt-0.5 text-slate-500">
                Total cost: {formatUsd(item.costBeforeBatch)} &rarr;{" "}
                {formatUsd(item.costAfterBatch)} / mo
              </p>
            </>
          ) : (
            <p className="font-medium text-slate-600">
              Batch savings: {formatUsd(0)} / mo
            </p>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Total monthly requests</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatRequestCount(item.totalMonthlyRequests)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Batch-eligible requests</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatRequestCount(item.batchEligibleRequests)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Regular requests</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatRequestCount(item.regularRequests)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Cost before batch optimization
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {item.costBeforeBatch !== null
              ? formatUsd(item.costBeforeBatch)
              : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Cost after batch optimization
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#0f2942] tabular-nums">
            {item.costAfterBatch !== null ? formatUsd(item.costAfterBatch) : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Monthly batch savings</dt>
          <dd
            className={
              item.monthlyBatchSavings > 0
                ? "mt-1 text-sm font-semibold text-emerald-700 tabular-nums"
                : "mt-1 text-sm font-semibold text-slate-700 tabular-nums"
            }
          >
            {formatUsd(item.monthlyBatchSavings)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Annual batch savings</dt>
          <dd
            className={
              item.annualBatchSavings > 0
                ? "mt-1 text-sm font-semibold text-emerald-700 tabular-nums"
                : "mt-1 text-sm font-semibold text-slate-700 tabular-nums"
            }
          >
            {formatUsd(item.annualBatchSavings)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Official batch rates</dt>
          <dd className="mt-1 text-xs font-medium text-slate-800 tabular-nums">
            {item.batchInputRatePerMillion !== null &&
            item.batchOutputRatePerMillion !== null
              ? `$${item.batchInputRatePerMillion} in / $${item.batchOutputRatePerMillion} out`
              : "Not supported"}
          </dd>
        </div>
      </dl>

      <p className="mt-3 rounded border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-5 text-slate-600">
        {item.reasonOrCondition}
      </p>
    </div>
  );
}

/**
 * Displays deterministic batch processing savings evaluated sequentially after
 * model switching and prompt caching, preventing double-counting.
 */
export function BatchProcessingSection({
  optimization,
}: BatchProcessingSectionProps) {
  if (!optimization) {
    return null;
  }

  return (
    <section
      aria-labelledby="batch-processing-heading"
      className="mt-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="batch-processing-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Batch Processing
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Asynchronous 24-hour batch savings evaluated on the recommended
            model without double-counting prompt caching discounts.
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
          {optimization.batchedWorkloadCount} of {optimization.workloads.length}{" "}
          {optimization.workloads.length === 1 ? "Workload" : "Workloads"}{" "}
          batched
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Eligibility & stacking policy disclosure */}
        <div className="bg-slate-50/50 px-6 py-4">
          <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600">
            <span className="font-semibold text-slate-800">
              Eligibility &amp; limitations:
            </span>{" "}
            Batch processing applies only to the Batch Eligible Percentage of
            monthly requests (up to 24-hour asynchronous turnaround); remaining
            requests stay on regular pricing. Only Anthropic officially stacks
            batch discounts with prompt caching; for OpenAI, Google Gemini
            implicit caching, and Mistral AI, batch traffic uses batch rates
            without stacking caching. DeepSeek does not offer a Batch API, and
            Together AI serverless text batches run at standard rates.
          </div>

          {optimization.pricedCount > 0 && (
            <>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Total monthly requests
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatRequestCount(optimization.totalMonthlyRequests)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Batch-eligible requests
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatRequestCount(optimization.totalBatchEligibleRequests)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Regular requests
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatRequestCount(optimization.totalRegularRequests)}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Cost before batch optimization
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatUsd(optimization.totalCostBeforeBatch)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Cost after batch optimization
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#0f2942] tabular-nums">
                    {formatUsd(optimization.totalCostAfterBatch)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Monthly batch savings
                  </p>
                  <p
                    className={
                      optimization.batchMonthlySavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatUsd(optimization.batchMonthlySavings)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Annual batch savings
                  </p>
                  <p
                    className={
                      optimization.batchAnnualSavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatUsd(optimization.batchAnnualSavings)}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Per-workload breakdown */}
        <div className="space-y-4 px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Per-Workload Batch Breakdown
          </h3>

          <div className="space-y-4">
            {optimization.workloads.map((item) => (
              <WorkloadBatchCard key={item.workloadId} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
