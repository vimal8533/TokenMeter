import { HOW_IT_WORKS_STEPS } from "@/data/landing";

/**
 * Three-step explanation of how TokenMeter estimates and optimizes LLM costs.
 */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="border-b border-zinc-200/80 bg-white py-16 sm:py-20 dark:border-zinc-800/80 dark:bg-zinc-950"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            How It Works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50"
          >
            From token estimates to clear cost comparisons in three steps
          </h2>
          <p className="mt-3 text-base leading-7 text-zinc-600 dark:text-zinc-400">
            No complex SDK setup or billing exports needed—estimate your API
            economics before committing to a model tier.
          </p>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <li
              key={step.stepNumber}
              className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-6 dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600/10 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                {step.stepNumber}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
