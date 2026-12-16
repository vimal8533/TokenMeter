import { formatUsd } from "@/lib/calculator";
import { SavingsBreakdownChart } from "@/components/calculator/SavingsBreakdownChart";
import { type CombinedBatchOptimizationSummary } from "@/lib/batch-processing";
import { type CombinedCommittedCapacitySummary } from "@/lib/committed-capacity";
import { type CombinedDynamicRoutingSummary } from "@/lib/dynamic-routing";
import { type CombinedOptimizationSummary } from "@/lib/prompt-caching";
import {
  formatSavingsPercentage,
  type CombinedRecommendationsSummary,
  type ModelRecommendationOption,
  type WorkloadRecommendation,
} from "@/lib/recommendations";

interface RecommendedModelsSectionProps {
  summary: CombinedRecommendationsSummary | null;
  optimization?: CombinedOptimizationSummary | null;
  batchOptimization?: CombinedBatchOptimizationSummary | null;
  routingOptimization?: CombinedDynamicRoutingSummary | null;
  committedOptimization?: CombinedCommittedCapacitySummary | null;
}

function AlternativeOptionCard({
  option,
}: {
  option: ModelRecommendationOption;
}) {
  return (
    <div
      className={
        option.isRecommended
          ? "flex flex-col justify-between rounded-md border border-[#0f2942]/35 border-t-4 border-t-[#0f2942] bg-white p-4 shadow-2xs"
          : "flex flex-col justify-between rounded-md border border-slate-200 bg-white p-4"
      }
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-slate-500">
              {option.provider}
            </p>
            <h4 className="text-sm font-semibold text-slate-900">
              {option.modelDisplayName}
            </h4>
            <p className="text-[11px] text-slate-400">{option.modelId}</p>
          </div>
          <span
            className={
              option.isRecommended
                ? "shrink-0 rounded bg-[#0f2942] px-2 py-0.5 text-[11px] font-medium text-white"
                : "shrink-0 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            }
          >
            {option.isRecommended ? "Recommended" : `Option ${option.rank}`}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between border-y border-slate-100 py-2 text-xs">
          <span className="text-slate-500">Task-specific quality tier</span>
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-800">
            {option.taskQualityTier}
          </span>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
          <div>
            <dt className="text-slate-500">Estimated monthly cost</dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900 tabular-nums">
              {formatUsd(option.estimatedMonthlyCost)}
            </dd>
          </div>
          <div className="text-right">
            <dt className="text-slate-500">Monthly savings</dt>
            <dd className="mt-0.5 text-sm font-semibold text-emerald-700 tabular-nums">
              {formatUsd(option.monthlySavings)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Annual savings</dt>
            <dd className="mt-0.5 font-semibold text-emerald-700 tabular-nums">
              {formatUsd(option.annualSavings)}
            </dd>
          </div>
          <div className="text-right">
            <dt className="text-slate-500">Savings percentage</dt>
            <dd className="mt-0.5 font-semibold text-emerald-700 tabular-nums">
              {formatSavingsPercentage(option.savingsPercentage)}
            </dd>
          </div>
        </dl>

        <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs leading-5">
          <div>
            <p className="font-medium text-slate-700">Reason</p>
            <p className="mt-0.5 text-slate-600">{option.reason}</p>
          </div>
          <div>
            <p className="font-medium text-slate-700">Trade-offs</p>
            <p className="mt-0.5 text-slate-600">{option.tradeOffs}</p>
          </div>
        </div>
      </div>

      <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-400 tabular-nums">
        Standard rate: ${option.inputRatePerMillion} in / $
        {option.outputRatePerMillion} out per 1M tokens
      </p>
    </div>
  );
}

function WorkloadRecommendationCard({
  item,
}: {
  item: WorkloadRecommendation;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Workload {item.workloadIndex + 1} &middot; {item.currentProvider}{" "}
            {item.currentModelDisplayName}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Task: {item.taskType} &middot; Requirement:{" "}
            {item.qualityRequirement} (min {item.minimumRequiredTier} tier)
            {item.currentTaskQualityTier
              ? ` · Current tier: ${item.currentTaskQualityTier}`
              : ""}
          </p>
        </div>

        <div className="text-right text-xs tabular-nums">
          {item.currentMonthlyCost !== null &&
          item.optimizedMonthlyCost !== null ? (
            item.hasCheaperAlternative && item.recommendedAlternative ? (
              <>
                <p className="font-semibold text-emerald-700">
                  Save {formatUsd(item.monthlySavings)} / mo (
                  {formatSavingsPercentage(item.savingsPercentage)})
                </p>
                <p className="mt-0.5 text-slate-500">
                  {formatUsd(item.currentMonthlyCost)} &rarr;{" "}
                  {formatUsd(item.optimizedMonthlyCost)} / mo with{" "}
                  {item.recommendedAlternative.modelDisplayName}
                </p>
              </>
            ) : (
              <>
                <p className="font-medium text-slate-700">
                  Retain {item.currentModelDisplayName}
                </p>
                <p className="mt-0.5 text-slate-500">
                  Current cost: {formatUsd(item.currentMonthlyCost)} / mo
                </p>
              </>
            )
          ) : (
            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
              Pricing unavailable
            </span>
          )}
        </div>
      </div>

      {item.hasCheaperAlternative ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          {item.alternatives.map((option) => (
            <AlternativeOptionCard key={option.modelId} option={option} />
          ))}
        </div>
      ) : (
        <div
          role="status"
          className="mt-4 rounded-md border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-700"
        >
          <p className="font-medium text-slate-900">
            Retaining {item.currentProvider} {item.currentModelDisplayName}
          </p>
          <p className="mt-1 text-slate-600">{item.noAlternativeReason}</p>
        </div>
      )}
    </div>
  );
}

/**
 * Displays combined model-switching savings and up to three cheaper eligible models per workload.
 */
function getSelectedStrategyLabel(
  routingOptimization?: CombinedDynamicRoutingSummary | null,
  committedOptimization?: CombinedCommittedCapacitySummary | null,
): string {
  if (!routingOptimization) {
    return "Sequential savings across active optimization strategies";
  }

  const parts: string[] = [];
  if (routingOptimization.selectedSwitchingCount > 0) {
    parts.push(
      `Full model switching (${routingOptimization.selectedSwitchingCount})`,
    );
  }
  if (routingOptimization.selectedRoutingCount > 0) {
    parts.push(
      `Dynamic routing (${routingOptimization.selectedRoutingCount})`,
    );
  }
  if (routingOptimization.retainedCount > 0) {
    parts.push(`Retained current (${routingOptimization.retainedCount})`);
  }
  if (
    committedOptimization?.enabled &&
    committedOptimization.selectedCommitmentCount > 0
  ) {
    parts.push(
      `Committed capacity (${committedOptimization.selectedCommitmentCount})`,
    );
  }

  return parts.length > 0
    ? `Selected strategy: ${parts.join(" · ")}`
    : "No active priced workloads";
}

export function RecommendedModelsSection({
  summary,
  optimization,
  batchOptimization,
  routingOptimization,
  committedOptimization,
}: RecommendedModelsSectionProps) {
  if (!summary) {
    return null;
  }

  const currentMonthlyCost =
    committedOptimization?.baselineMonthlyCost ??
    routingOptimization?.baselineMonthlyCost ??
    batchOptimization?.baselineMonthlyCost ??
    optimization?.baselineMonthlyCost ??
    summary.currentMonthlyCost;
  const optimizedMonthlyCost =
    committedOptimization?.finalOptimizedMonthlyCost ??
    routingOptimization?.finalOptimizedMonthlyCost ??
    batchOptimization?.finalOptimizedMonthlyCost ??
    optimization?.finalOptimizedMonthlyCost ??
    summary.optimizedMonthlyCost;
  const modelSwitchingSavings =
    committedOptimization?.modelSwitchingMonthlySavings ??
    routingOptimization?.modelSwitchingMonthlySavings ??
    batchOptimization?.modelSwitchingMonthlySavings ??
    optimization?.modelSwitchingMonthlySavings ??
    summary.monthlySavings;
  const dynamicRoutingSavings =
    committedOptimization?.dynamicRoutingMonthlySavings ??
    routingOptimization?.dynamicRoutingMonthlySavings ??
    0;
  const promptCachingSavings =
    committedOptimization?.promptCachingMonthlySavings ??
    routingOptimization?.promptCachingMonthlySavings ??
    batchOptimization?.promptCachingMonthlySavings ??
    optimization?.promptCachingMonthlySavings ??
    0;
  const batchSavings =
    committedOptimization?.batchMonthlySavings ??
    routingOptimization?.batchMonthlySavings ??
    batchOptimization?.batchMonthlySavings ??
    0;
  const committedSavings =
    committedOptimization?.committedCapacityMonthlySavings ?? 0;
  const totalMonthlySavings =
    committedOptimization?.totalMonthlySavings ??
    routingOptimization?.totalMonthlySavings ??
    batchOptimization?.totalMonthlySavings ??
    optimization?.totalMonthlySavings ??
    summary.monthlySavings;
  const totalAnnualSavings =
    committedOptimization?.totalAnnualSavings ??
    routingOptimization?.totalAnnualSavings ??
    batchOptimization?.totalAnnualSavings ??
    optimization?.totalAnnualSavings ??
    summary.annualSavings;
  const totalSavingsPercentage =
    committedOptimization?.totalSavingsPercentage ??
    routingOptimization?.totalSavingsPercentage ??
    batchOptimization?.totalSavingsPercentage ??
    optimization?.totalSavingsPercentage ??
    summary.savingsPercentage;
  const strategyLabel = getSelectedStrategyLabel(
    routingOptimization,
    committedOptimization,
  );

  return (
    <section
      aria-labelledby="recommended-models-heading"
      className="mt-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="recommended-models-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Recommended Models
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Cheaper verified alternatives meeting each workload&apos;s task type,
            quality requirement, and capability limits (model-switching only).
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
          {summary.optimizedWorkloadCount} of {summary.workloads.length}{" "}
          {summary.workloads.length === 1 ? "Workload" : "Workloads"} with
          savings
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Combined Savings Overview */}
        <div className="bg-slate-50/50 px-6 py-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Combined Savings Overview
            </h3>
            <span className="text-[11px] font-medium text-slate-600">
              {strategyLabel}
            </span>
          </div>

          {summary.pricedCount > 0 ? (
            <>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Current monthly cost
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                    {formatUsd(currentMonthlyCost)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Original baseline
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Optimized monthly cost
                  </p>
                  <p className="mt-1 text-lg font-semibold text-[#0f2942] tabular-nums">
                    {formatUsd(optimizedMonthlyCost)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    After all optimizations
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Monthly savings
                  </p>
                  <p
                    className={
                      totalMonthlySavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatUsd(totalMonthlySavings)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Annual savings
                  </p>
                  <p
                    className={
                      totalAnnualSavings > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatUsd(totalAnnualSavings)}
                  </p>
                </div>

                <div className="rounded-md border border-slate-200 bg-white p-3.5">
                  <p className="text-xs font-medium text-slate-500">
                    Savings percentage
                  </p>
                  <p
                    className={
                      totalSavingsPercentage > 0
                        ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                        : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                    }
                  >
                    {formatSavingsPercentage(totalSavingsPercentage)}
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-slate-600">
                    Model switching
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatUsd(modelSwitchingSavings)} / mo
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-slate-600">
                    Dynamic routing
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatUsd(dynamicRoutingSavings)} / mo
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-slate-600">
                    Prompt caching
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatUsd(promptCachingSavings)} / mo
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-slate-600">
                    Batch processing
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatUsd(batchSavings)} / mo
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                  <span className="font-medium text-slate-600">
                    Committed capacity
                  </span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatUsd(committedSavings)} / mo
                  </span>
                </div>
              </div>
            </>
          ) : (
            <p className="mt-3 text-xs text-slate-600">
              Combined savings require verified pricing on at least one
              configured workload.
            </p>
          )}
        </div>

        {/* Savings Breakdown Chart */}
        {summary.pricedCount > 0 && (
          <SavingsBreakdownChart
            savings={{
              modelSwitchingMonthly: modelSwitchingSavings,
              promptCachingMonthly: promptCachingSavings,
              batchProcessingMonthly: batchSavings,
              dynamicRoutingMonthly: dynamicRoutingSavings,
              committedCapacityMonthly: committedSavings,
              totalMonthlySavings,
            }}
          />
        )}

        {/* Per-workload Recommendations */}
        <div className="space-y-4 px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Per-Workload Alternatives
          </h3>

          <div className="space-y-4">
            {summary.workloads.map((item) => (
              <WorkloadRecommendationCard key={item.workloadId} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
