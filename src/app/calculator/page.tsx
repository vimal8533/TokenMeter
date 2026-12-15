import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Calculator — TokenMeter",
  description:
    "Placeholder calculator route for TokenMeter. Workload estimation and cost engine coming in the next phase.",
};

export default function CalculatorPage() {
  return (
    <div className="flex min-h-full flex-col bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Navbar />

      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center px-4 py-16 sm:px-6 lg:px-8">
        <section
          aria-labelledby="calculator-heading"
          className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-xs sm:p-12 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400"
            />
            Placeholder Route · No login required
          </div>

          <h1
            id="calculator-heading"
            className="mt-5 text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50"
          >
            TokenMeter Cost Calculator
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-600 dark:text-zinc-400">
            This route is connected to the landing page CTA and reserved for
            the upcoming interactive LLM workload form and cost comparison
            engine.
          </p>

          <div className="mt-8 rounded-xl border border-zinc-200 bg-zinc-50 p-5 text-sm leading-6 text-zinc-600 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Coming in the next phases
            </p>
            <p className="mt-1">
              Workload inputs, provider pricing tables, and optimization
              calculations will be added here in later phases.
            </p>
          </div>

          <div className="mt-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
            >
              <span aria-hidden="true">&larr;</span>
              Back to Home
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
