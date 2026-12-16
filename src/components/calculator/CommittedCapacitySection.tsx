import { formatUsd } from "@/lib/calculator";
import type {
  CombinedCommittedCapacitySummary,
  CommitmentDecisionStatus,
  WorkloadCommittedCapacity,
} from "@/lib/committed-capacity";

interface CommittedCapacitySectionProps {
  optimization: CombinedCommittedCapacitySummary | null;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

function getDecisionBadge(status: CommitmentDecisionStatus): {
  label: string;
  className: string;
} {
  if (status === "selected") {
    return {
      label: "Commitment Selected",
      className:
        "rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800",
    };
  }
  if (status === "disabled") {
    return {
      label: "Disabled (Opt-in)",
      className:
        "rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600",
    };
  }
  return {
    label: "Commitment Rejected",
    className:
      "rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700",
  };
}

function WorkloadCommitmentCard({ item }: { item: WorkloadCommittedCapacity }) {
  const badge = getDecisionBadge(item.decisionStatus);

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-slate-900">
              Workload {item.workloadIndex + 1}
            </p>
            <span className={badge.className}>{badge.label}</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Pricing basis: {item.eligiblePricingBasisLabel}
          </p>
        </div>

        <div className="text-right text-xs tabular-nums">
          {item.isCommitmentApplied &&
          item.costBeforeCommitment !== null &&
          item.estimatedCostAfterCommitment !== null ? (
            <>
              <p className="font-semibold text-emerald-700">
                Save {formatUsd(item.additionalMonthlySavings)} / mo (
                {formatUsd(item.additionalAnnualSavings)} / yr)
              </p>
              <p className="mt-0.5 text-slate-500">
                {formatUsd(item.costBeforeCommitment)} &rarr;{" "}
                {formatUsd(item.estimatedCostAfterCommitment)} / mo
              </p>
            </>
          ) : (
            <p className="font-medium text-slate-600">
              Additional savings: {formatUsd(0)} / mo
            </p>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Cost before commitment optimization
          </dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900 tabular-nums">
            {item.costBeforeCommitment !== null
              ? formatUsd(item.costBeforeCommitment)
              : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Estimated cost after commitment
          </dt>
          <dd className="mt-1 text-sm font-semibold text-[#0f2942] tabular-nums">
            {item.estimatedCostAfterCommitment !== null
              ? formatUsd(item.estimatedCostAfterCommitment)
              : "—"}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Additional monthly savings
          </dt>
          <dd
            className={
              item.additionalMonthlySavings > 0
                ? "mt-1 text-sm font-semibold text-emerald-700 tabular-nums"
                : "mt-1 text-sm font-semibold text-slate-700 tabular-nums"
            }
          >
            {formatUsd(item.additionalMonthlySavings)}
          </dd>
        </div>

        <div className="rounded border border-slate-200 bg-white p-3">
          <dt className="text-[11px] text-slate-500">
            Additional annual savings
          </dt>
          <dd
            className={
              item.additionalAnnualSavings > 0
                ? "mt-1 text-sm font-semibold text-emerald-700 tabular-nums"
                : "mt-1 text-sm font-semibold text-slate-700 tabular-nums"
            }
          >
            {formatUsd(item.additionalAnnualSavings)}
          </dd>
        </div>
      </dl>

      <div className="mt-3 space-y-2 rounded border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-5 text-slate-600">
        <p>{item.reasonOrCondition}</p>
        {item.hypotheticalStackedMonthlyCost !== null &&
          item.hypotheticalStackedAdditionalSavings !== null && (
            <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700">
                Hypothetical stacked scenario (illustrative only · excluded from
                verified totals):
              </span>{" "}
              If an enterprise contract explicitly allowed stacking the 20%
              commitment discount on top of existing caching and batch rates,
              spend would be {formatUsd(item.hypotheticalStackedMonthlyCost)} /
              mo (
              {formatUsd(item.hypotheticalStackedAdditionalSavings)} / mo
              additional savings). Confirm compatibility in writing before
              relying on stacked rates.
            </p>
          )}
      </div>
    </div>
  );
}

/**
 * Displays opt-in deterministic committed capacity optimization (assumed flat
 * 20% list-price discount, disabled by default) below Dynamic Routing.
 */
export function CommittedCapacitySection({
  optimization,
  enabled,
  onToggle,
}: CommittedCapacitySectionProps) {
  if (!optimization) {
    return null;
  }

  const discountPct = Math.round(optimization.assumedDiscountRate * 100);

  return (
    <section
      aria-labelledby="committed-capacity-heading"
      className="mt-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="committed-capacity-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Committed Capacity
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Optional usage-commitment estimate using an illustrative flat{" "}
            {discountPct}% discount on list pricing without double-counting
            caching or batch savings.
          </p>
        </div>
        <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
          {!enabled
            ? "Disabled (opt-in)"
            : `${optimization.selectedCommitmentCount} of ${optimization.workloads.length} selected`}
        </span>
      </div>

      <div className="divide-y divide-slate-200">
        {/* Opt-in Toggle & Disclosure */}
        <div className="bg-slate-50/50 px-6 py-4">
          <div className="flex flex-col gap-4 rounded-md border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-2xl text-xs leading-5 text-slate-600">
              <p className="font-semibold text-slate-800">
                Assumed discount: {discountPct}% on list pricing (illustrative
                assumption only)
              </p>
              <p className="mt-1">
                This flat {discountPct}% discount is a planning assumption, not
                an official provider quote or guaranteed enterprise rate. It is
                evaluated against your selected strategy on a non-stacking basis
                relative to prompt caching and batch discounts.
              </p>
            </div>

            <label
              htmlFor="enable-committed-capacity"
              className="inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-md border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100"
            >
              <input
                id="enable-committed-capacity"
                type="checkbox"
                checked={enabled}
                onChange={(e) => onToggle(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-[#0f2942] focus:ring-[#0f2942]"
              />
              <span>Enable committed capacity</span>
            </label>
          </div>

          {optimization.pricedCount > 0 && (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Cost before commitment optimization
                </p>
                <p className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                  {formatUsd(optimization.costBeforeCommitment)}
                </p>
              </div>

              <div className="rounded-md border border-slate-200 border-l-4 border-l-[#0f2942] bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Estimated cost after commitment
                </p>
                <p className="mt-1 text-lg font-semibold text-[#0f2942] tabular-nums">
                  {formatUsd(optimization.finalOptimizedMonthlyCost)}
                </p>
              </div>

              <div className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Additional monthly savings
                </p>
                <p
                  className={
                    optimization.committedCapacityMonthlySavings > 0
                      ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                      : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                  }
                >
                  {formatUsd(optimization.committedCapacityMonthlySavings)}
                </p>
              </div>

              <div className="rounded-md border border-slate-200 bg-white p-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Additional annual savings
                </p>
                <p
                  className={
                    optimization.committedCapacityAnnualSavings > 0
                      ? "mt-1 text-lg font-semibold text-emerald-700 tabular-nums"
                      : "mt-1 text-lg font-semibold text-slate-700 tabular-nums"
                  }
                >
                  {formatUsd(optimization.committedCapacityAnnualSavings)}
                </p>
              </div>
            </div>
          )}

          {enabled &&
            optimization.hypotheticalStackedMonthlyCost !== null &&
            optimization.hypotheticalStackedAdditionalSavings !== null && (
              <div className="mt-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600">
                <span className="font-semibold text-slate-800">
                  Hypothetical combined discount scenario (separate from verified
                  savings):
                </span>{" "}
                If provider contracts allowed stacking the {discountPct}%
                commitment discount with all active caching and batch
                discounts, combined monthly cost would be{" "}
                {formatUsd(optimization.hypotheticalStackedMonthlyCost)}{" "}
                (an additional{" "}
                {formatUsd(optimization.hypotheticalStackedAdditionalSavings)} /
                mo). Verified totals above do{" "}
                <span className="font-medium text-slate-800">not</span> include
                stacked assumptions.
              </div>
            )}

          <div className="mt-3 rounded-md border border-slate-200 bg-white px-4 py-3 text-xs leading-5 text-slate-600">
            <span className="font-semibold text-slate-800">
              Commitment risks &amp; obligations:
            </span>{" "}
            Committed capacity / provisioned throughput agreements typically
            require minimum monthly or annual spend obligations (and often lock
            traffic to specific models or regions). If actual request volume
            falls below committed capacity, unused capacity is still billed and
            can erode savings.
          </div>
        </div>

        {/* Per-workload Breakdown */}
        <div className="space-y-4 px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            Per-Workload Commitment Evaluation
          </h3>

          <div className="space-y-4">
            {optimization.workloads.map((item) => (
              <WorkloadCommitmentCard key={item.workloadId} item={item} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
