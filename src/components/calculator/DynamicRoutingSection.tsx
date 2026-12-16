import { formatUsd, normalizeNumericInput } from "@/lib/calculator";
import type {
  CombinedDynamicRoutingSummary,
  RoutedPortionEstimate,
  WorkloadDynamicRouting,
} from "@/lib/dynamic-routing";

interface DynamicRoutingSectionProps {
  optimization: CombinedDynamicRoutingSummary | null;
  simplePercentageInput: string;
  splitError: string;
  onSimplePercentageChange: (value: string) => void;
}

function formatCount(value: number): string {
  return Math.round(value).toLocaleString();
}

function PortionBreakdownCard({
  title,
  portion,
}: {
  title: string;
  portion: RoutedPortionEstimate;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <p className="text-[11px] font-medium text-slate-500">{title}</p>
          <p className="text-xs font-semibold text-slate-900">
            {portion.provider} {portion.modelDisplayName}
          </p>
          <p className="text-[11px] text-slate-400">
            {portion.modelId}
            {portion.taskQualityTier ? ` · ${portion.taskQualityTier} tier` : ""}
          </p>
        </div>
        <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 tabular-nums">
          {portion.percentage}% &middot; {formatCount(portion.requestCount)} reqs
        </span>
      </div>

      <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs tabular-nums">
        <dt className="text-slate-500">Standard input cost</dt>
        <dd className="text-right font-medium text-slate-800">
          {formatUsd(portion.standardInputCost)}
        </dd>

        <dt className="text-slate-500">Standard output cost</dt>
        <dd className="text-right font-medium text-slate-800">
          {formatUsd(portion.standardOutputCost)}
        </dd>

        <dt className="text-slate-500">Recalculated caching savings</dt>
        <dd className="text-right font-medium text-slate-700">
          -{formatUsd(portion.cachingSavings)}
        </dd>

        <dt className="text-slate-500">Recalculated batch savings</dt>
        <dd className="text-right font-medium text-slate-700">
          -{formatUsd(portion.batchSavings)}
        </dd>

        <dt className="border-t border-slate-100 pt-1.5 font-semibold text-slate-700">
          Estimated portion cost
        </dt>
        <dd className="border-t border-slate-100 pt-1.5 text-right font-semibold text-[#0f2942]">
          {formatUsd(portion.finalOptimizedCost)}
        </dd>
      </dl>
    </div>
  );
}

function WorkloadRoutingCard({ item }: { item: WorkloadDynamicRouting }) {
  const statusBadge = item.isRoutingSelected
    ? {
        label: "Routing Selected",
        className:
          "rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800",
      }
    : {
        label: "Routing Rejected",
        className:
          "rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700",
      };

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-900">
              Workload {item.workloadIndex + 1} &middot;{" "}
              {item.complexModel.provider}{" "}
              {item.complexModel.modelDisplayName}
            </p>
            <span className={statusBadge.className}>{statusBadge.label}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Task: {item.taskType} &middot; Requirement:{" "}
            {item.qualityRequirement} (min {item.minimumRequiredTier} tier)
            &middot; Total requests: {formatCount(item.totalMonthlyRequests)}
          </p>
        </div>

        <div className="text-right text-xs tabular-nums">
          <p className="font-semibold text-slate-900">
            Incremental routing savings:{" "}
            {formatUsd(item.incrementalRoutingSavings)} / mo
          </p>
          {item.finalOptimizedMonthlyCost !== null && (
            <p className="mt-0.5 text-slate-500">
              Selected final cost: {formatUsd(item.finalOptimizedMonthlyCost)} /
              mo
            </p>
          )}
        </div>
      </div>

      {/* Traffic Split & Models */}
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Simple requests</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {item.simplePercentage}% ({formatCount(item.simpleRequestCount)})
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Complex requests</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {item.complexPercentage}% ({formatCount(item.complexRequestCount)})
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Recommended cheaper model
          </dt>
          <dd className="mt-1 text-xs font-semibold text-slate-900">
            {item.simpleModel
              ? `${item.simpleModel.provider} ${item.simpleModel.modelDisplayName} (${item.simpleModel.taskQualityTier})`
              : "None available"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Original model (complex)
          </dt>
          <dd className="mt-1 text-xs font-semibold text-slate-900">
            {item.complexModel.provider} {item.complexModel.modelDisplayName}
            {item.complexModel.taskQualityTier
              ? ` (${item.complexModel.taskQualityTier})`
              : ""}
          </dd>
        </div>
      </dl>

      {/* Simple & Complex Cost Breakdowns */}
      {item.simplePortion && item.complexPortion && (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          <PortionBreakdownCard
            title="Estimated cost for simple requests"
            portion={item.simplePortion}
          />
          <PortionBreakdownCard
            title="Estimated cost for complex requests"
            portion={item.complexPortion}
          />
        </div>
      )}

      {/* Strategy Comparison Metrics */}
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Total estimated routing cost
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {item.totalRoutingFinalCost !== null
              ? formatUsd(item.totalRoutingFinalCost)
              : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Monthly routing savings (vs baseline)
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatUsd(item.routingMonthlySavingsVsBaseline)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Annual routing savings (vs baseline)
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatUsd(item.routingAnnualSavingsVsBaseline)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Full model switching cost
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#0f2942] tabular-nums">
            {item.fullSwitchFinalCost !== null
              ? formatUsd(item.fullSwitchFinalCost)
              : "—"}
          </dd>
        </div>
      </dl>

      <div className="mt-3 space-y-2 rounded border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-5 text-slate-600">
        <p>
          <span className="font-semibold text-slate-800">
            Strategy comparison:
          </span>{" "}
          {item.selectionReason}
        </p>
        <p>
          <span className="font-semibold text-slate-800">
            Quality trade-offs &amp; assumptions:
          </span>{" "}
          {item.qualityTradeOffs}
        </p>
      </div>
    </div>
  );
}

/**
 * Displays deterministic dynamic routing estimates with configurable split,
 * per-portion cost breakdowns, and comparison against full model switching.
 */
export function DynamicRoutingSection({
  optimization,
  simplePercentageInput,
  splitError,
  onSimplePercentageChange,
}: DynamicRoutingSectionProps) {
  if (!optimization) {
    return null;
  }

  return (
    <section
      aria-labelledby="dynamic-routing-heading"
      className="mt-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="dynamic-routing-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Dynamic Routing
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Compares routing simpler traffic to a cheaper eligible model while
            retaining complex requests on the original model against full model
            switching.
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
          {optimization.selectedRoutingCount} routing selected &middot;{" "}
          {optimization.selectedSwitchingCount} full switch
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Configurable Split & Assumption Notice */}
        <div className="bg-slate-50/50 px-6 py-4">
          <div className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-2xl text-xs leading-5 text-slate-600">
              <p className="font-semibold text-slate-800">
                Routing split assumption (default 70% simple / 30% complex)
              </p>
              <p className="mt-1">
                The 70% / 30% split is a default estimation assumption, not
                measured customer traffic—actual complexity distributions vary
                by prompt patterns and classifier accuracy. Dynamic routing is
                evaluated as an alternative to full model switching (never
                stacked on top of it), recalculating prompt caching and batch
                eligibility separately for each traffic portion.
              </p>
            </div>

            <div className="shrink-0 sm:w-56">
              <label
                htmlFor="routing-simple-percentage"
                className="block text-xs font-medium text-slate-700"
              >
                Simple requests percentage
              </label>
              <div className="relative mt-1.5">
                <input
                  id="routing-simple-percentage"
                  type="number"
                  min="0"
                  max="100"
                  value={simplePercentageInput}
                  onChange={(e) =>
                    onSimplePercentageChange(
                      normalizeNumericInput(e.target.value),
                    )
                  }
                  aria-invalid={Boolean(splitError)}
                  className={
                    splitError
                      ? "block w-full rounded-md border border-red-400 bg-white py-1.5 pr-8 pl-3 text-sm text-slate-900 tabular-nums focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none"
                      : "block w-full rounded-md border border-slate-300 bg-white py-1.5 pr-8 pl-3 text-sm text-slate-900 tabular-nums focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none"
                  }
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                >
                  %
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                Complex requests: {optimization.complexPercentage}%
              </p>
              {splitError && (
                <p role="alert" className="mt-1 text-xs font-medium text-red-600">
                  {splitError}
                </p>
              )}
            </div>
          </div>

          {optimization.pricedCount > 0 && (
            <>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Total monthly requests
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatCount(optimization.totalMonthlyRequests)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Simple requests ({optimization.simplePercentage}%)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatCount(optimization.totalSimpleRequests)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Complex requests ({optimization.complexPercentage}%)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatCount(optimization.totalComplexRequests)}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Total estimated routing cost
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatUsd(optimization.totalEstimatedRoutingCost)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Monthly routing savings (vs baseline)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatUsd(optimization.totalRoutingMonthlySavingsVsBaseline)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Annual routing savings (vs baseline)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatUsd(optimization.totalRoutingAnnualSavingsVsBaseline)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Incremental routing savings
                  </p>
                  <p
                    className={
                      optimization.dynamicRoutingMonthlySavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-[#0f2942] tabular-nums"
                    }
                  >
                    {formatUsd(optimization.dynamicRoutingMonthlySavings)}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Per-workload Breakdown */}
        <div className="space-y-4 px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Per-Workload Dynamic Routing Breakdown
          </h3>

          <div className="space-y-4">
            {optimization.workloads.map((item) => (
              <WorkloadRoutingCard key={item.workloadId} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
