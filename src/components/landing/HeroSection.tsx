import Link from "next/link";
import { SavingsPreviewCard } from "@/components/landing/SavingsPreviewCard";

/**
 * Landing page hero introducing TokenMeter, the LLM cost optimizer, and primary CTA.
 */
export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="border-b border-zinc-200/80 bg-gradient-to-b from-emerald-50/50 via-white to-white dark:border-zinc-800/80 dark:from-emerald-950/20 dark:via-zinc-950 dark:to-zinc-950"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-24">
        <div className="lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
            />
            LLM Cost Optimizer · No login required
          </div>

          <h1
            id="hero-heading"
            className="mt-5 text-4xl font-bold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50"
          >
            Stop Overpaying for AI.
          </h1>

          <p className="mt-5 text-base leading-7 text-zinc-600 sm:text-lg dark:text-zinc-400">
            TokenMeter helps engineering and product teams estimate monthly LLM
            API spend, compare pricing across six leading AI providers, and
            spot lower-cost model tiers that fit your actual prompt and output
            workloads.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/calculator"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
            >
              Calculate My Savings
              <span aria-hidden="true">&rarr;</span>
            </Link>

            <Link
              href="/#how-it-works"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              See How It Works
            </Link>
          </div>

          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
            Free workload cost estimator · No signup, no credit card, and no API
            keys required.
          </p>
        </div>

        <div className="lg:col-span-6">
          <SavingsPreviewCard />
        </div>
      </div>
    </section>
  );
}
