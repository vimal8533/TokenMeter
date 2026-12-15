import { SUPPORTED_PROVIDERS } from "@/data/landing";

/**
 * Grid displaying the six supported LLM API providers.
 */
export function ProvidersSection() {
  return (
    <section
      id="providers"
      aria-labelledby="providers-heading"
      className="border-b border-zinc-200/80 bg-zinc-50 py-16 sm:py-20 dark:border-zinc-800/80 dark:bg-zinc-900/40"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            Supported Providers
          </p>
          <h2
            id="providers-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50"
          >
            Compare six leading AI model providers side by side
          </h2>
          <p className="mt-3 text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Evaluate cost tradeoffs across frontier, mid-tier, and fast
            inference models without vendor lock-in.
          </p>
        </div>

        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SUPPORTED_PROVIDERS.map((provider) => (
            <li
              key={provider.id}
              className="flex items-start gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50 text-xs font-bold tracking-wide text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              >
                {provider.shortCode}
              </span>
              <div>
                <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  {provider.name}
                </h3>
                <p className="mt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                  {provider.summary}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
