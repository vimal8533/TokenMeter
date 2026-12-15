import {
  EXAMPLE_DISCLAIMER,
  EXAMPLE_PREVIEW_ROWS,
  EXAMPLE_WORKLOAD_SUMMARY,
} from "@/data/landing";

/**
 * Illustrative comparison card showing how TokenMeter frames workload cost differences.
 */
export function SavingsPreviewCard() {
  return (
    <aside
      aria-label="Illustrative cost savings preview"
      className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4 dark:border-zinc-800">
        <div>
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            Illustrative Example
          </p>
          <p className="mt-1 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {EXAMPLE_WORKLOAD_SUMMARY}
          </p>
        </div>
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
          Example Only
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {EXAMPLE_PREVIEW_ROWS.map((row) => (
          <div
            key={row.label}
            className={
              row.isOptimized
                ? "rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30"
                : "rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/70"
            }
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {row.label}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-zinc-600 dark:text-zinc-400">
                  {row.modelTier}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p
                  className={
                    row.isOptimized
                      ? "text-lg font-semibold text-emerald-700 dark:text-emerald-400"
                      : "text-lg font-semibold text-zinc-900 dark:text-zinc-100"
                  }
                >
                  {row.monthlyCostLabel}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                  {row.note}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-4 text-xs leading-5 text-zinc-500 dark:text-zinc-400">
        {EXAMPLE_DISCLAIMER}
      </p>
    </aside>
  );
}
