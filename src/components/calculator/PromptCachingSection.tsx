import { formatUsd } from "@/lib/calculator";
import {
  ASSUMED_CACHE_HIT_RATE,
  type CombinedOptimizationSummary,
  type WorkloadCachingOptimization,
} from "@/lib/prompt-caching";

interface PromptCachingSectionProps {
  optimization: CombinedOptimizationSummary | null;
}

function formatTokenCount(tokens: number): string {
  return Math.round(tokens).toLocaleString();
}

function WorkloadCachingCard({
  item,
}: {
  item: WorkloadCachingOptimization;
}) {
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
            &middot; Repeated prefix: {item.repeatedPrefixPercentage}% (
            {Math.round(item.repeatedPrefixTokensPerRequest).toLocaleString()}{" "}
            tokens/req)
          </p>
        </div>

        <div className="text-right text-xs tabular-nums">
          {item.isCachingApplied &&
          item.originalInputCost !== null &&
          item.optimizedInputCost !== null ? (
            <>
              <p className="font-semibold text-emerald-700">
                Save {formatUsd(item.monthlyCachingSavings)} / mo (
                {formatUsd(item.annualCachingSavings)} / yr)
              </p>
              <p className="mt-0.5 text-slate-500">
                Input cost: {formatUsd(item.originalInputCost)} &rarr;{" "}
                {formatUsd(item.optimizedInputCost)} / mo
              </p>
            </>
          ) : (
            <p className="font-medium text-slate-600">
              Caching savings: {formatUsd(0)} / mo
            </p>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Total monthly input tokens
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatTokenCount(item.totalMonthlyInputTokens)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Eligible repeated input tokens
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatTokenCount(item.eligibleRepeatedInputTokens)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Estimated cached input tokens
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatTokenCount(item.estimatedCachedInputTokens)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Regular input tokens</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {formatTokenCount(item.regularInputTokens)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Original input cost</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {item.originalInputCost !== null
              ? formatUsd(item.originalInputCost)
              : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">Optimized input cost</dt>
          <dd className="mt-1 text-sm font-semibold text-[#0f2942] tabular-nums">
            {item.optimizedInputCost !== null
              ? formatUsd(item.optimizedInputCost)
              : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Monthly caching savings
          </dt>
          <dd
            className={
              item.monthlyCachingSavings > 0
                ? "mt-1 text-sm font-semibold text-emerald-700 tabular-nums"
                : "mt-1 text-sm font-semibold text-slate-700 tabular-nums"
            }
          >
            {formatUsd(item.monthlyCachingSavings)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Annual caching savings
          </dt>
          <dd
            className={
              item.annualCachingSavings > 0
                ? "mt-1 text-sm font-semibold text-emerald-700 tabular-nums"
                : "mt-1 text-sm font-semibold text-slate-700 tabular-nums"
            }
          >
            {formatUsd(item.annualCachingSavings)}
          </dd>
        </div>
      </dl>

      <div className="mt-3 rounded border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-5 text-slate-600">
        {item.isCachingApplied ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{item.reasonOrCondition}</span>
            {item.outputCost !== null && (
              <span className="shrink-0 font-medium text-slate-700 tabular-nums">
                Output cost unchanged: {formatUsd(item.outputCost)} / mo
              </span>
            )}
          </div>
        ) : (
          <p>{item.reasonOrCondition}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Displays deterministic prompt caching savings after model switching,
 * disclosing cache-hit assumptions and per-provider caching conditions.
 */
export function PromptCachingSection({
  optimization,
}: PromptCachingSectionProps) {
  if (!optimization) {
    return null;
  }

  const hitRatePercent = Math.round(ASSUMED_CACHE_HIT_RATE * 100);
  const missRatePercent = 100 - hitRatePercent;

  return (
    <section
      aria-labelledby="prompt-caching-heading"
      className="mt-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="prompt-caching-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Prompt Caching
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Input-only cost savings applied sequentially after model switching
            using verified cached input rates and prefix requirements.
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
          {optimization.cachedWorkloadCount} of {optimization.workloads.length}{" "}
          {optimization.workloads.length === 1 ? "Workload" : "Workloads"} cached
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Cache-hit assumption & sequential savings disclosure */}
        <div className="bg-slate-50/50 px-6 py-4">
          <div className="rounded-md border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600">
            <span className="font-semibold text-slate-800">
              Cache-hit assumption:
            </span>{" "}
            Repeated Prefix Percentage estimates potentially cacheable input
            tokens, not a guaranteed 100% cache hit. Calculations apply model
            switching first, assume an{" "}
            <span className="font-medium text-slate-800">
              {hitRatePercent}% cache-hit rate
            </span>{" "}
            on eligible repeated tokens (with {missRatePercent}% treated as
            cache writes/misses at each model&apos;s verified write multiplier),
            and leave output token costs unchanged.
          </div>

          {optimization.pricedCount > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Original input cost (post-switch)
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                  {formatUsd(optimization.totalOriginalInputCost)}
                </p>
              </div>

              <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Optimized input cost
                </p>
                <p className="mt-1 text-lg font-semibold text-[#0f2942] tabular-nums">
                  {formatUsd(optimization.totalOptimizedInputCost)}
                </p>
              </div>

              <div className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Monthly caching savings
                </p>
                <p
                  className={
                    optimization.promptCachingMonthlySavings > 0
                      ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                      : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                  }
                >
                  {formatUsd(optimization.promptCachingMonthlySavings)}
                </p>
              </div>

              <div className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Annual caching savings
                </p>
                <p
                  className={
                    optimization.promptCachingAnnualSavings > 0
                      ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                      : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                  }
                >
                  {formatUsd(optimization.promptCachingAnnualSavings)}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Per-workload caching breakdown */}
        <div className="space-y-4 px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Per-Workload Prompt Caching Breakdown
          </h3>

          <div className="space-y-4">
            {optimization.workloads.map((item) => (
              <WorkloadCachingCard key={item.workloadId} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
