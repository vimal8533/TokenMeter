/**
 * Minimal top navigation bar for the TokenMeter cost estimator workspace.
 */
export function AppHeader() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0f2942] text-xs font-semibold tracking-tight text-white"
          >
            TM
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              TokenMeter
            </span>
            <span className="hidden text-slate-300 sm:inline">/</span>
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              API Cost Estimator
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden text-slate-500 sm:inline">
            Standard Tier Pricing
          </span>
          <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-medium text-slate-700">
            USD
          </span>
        </div>
      </div>
    </header>
  );
}
