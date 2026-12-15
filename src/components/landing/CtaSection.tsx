import Link from "next/link";

/**
 * Closing call-to-action banner linking directly to the calculator route.
 */
export function CtaSection() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="bg-white py-16 sm:py-20 dark:bg-zinc-950"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-zinc-200 bg-zinc-900 px-6 py-10 text-white sm:px-10 lg:flex-row lg:items-center dark:border-zinc-800 dark:bg-zinc-900">
          <div className="max-w-xl">
            <h2
              id="cta-heading"
              className="text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              Ready to benchmark your LLM workload?
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-300 sm:text-base">
              Explore model cost differences across six AI providers—with no
              account, no signup, and no API keys required.
            </p>
          </div>

          <Link
            href="/calculator"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            Calculate My Savings
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
