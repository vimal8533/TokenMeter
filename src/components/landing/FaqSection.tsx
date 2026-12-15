import { FAQ_ITEMS } from "@/data/landing";

/**
 * Accessible five-question FAQ section covering privacy, accuracy, and usage.
 */
export function FaqSection() {
  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      className="border-b border-zinc-200/80 bg-white py-16 sm:py-20 dark:border-zinc-800/80 dark:bg-zinc-950"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-emerald-700 uppercase dark:text-emerald-400">
            FAQ
          </p>
          <h2
            id="faq-heading"
            className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50"
          >
            Frequently asked questions
          </h2>
          <p className="mt-3 text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Clear answers about data privacy, cost calculation accuracy, and
            supported providers.
          </p>
        </div>

        <div className="mt-10 space-y-3">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.id}
              className="group rounded-xl border border-zinc-200 bg-zinc-50/60 px-5 py-4 open:bg-white open:shadow-2xs dark:border-zinc-800 dark:bg-zinc-900/50 dark:open:bg-zinc-900"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-left text-base font-medium text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:text-zinc-50 [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <span
                  aria-hidden="true"
                  className="shrink-0 text-lg leading-none text-zinc-500 transition-transform group-open:rotate-45 dark:text-zinc-400"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
