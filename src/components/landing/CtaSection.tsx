import Link from "next/link";
import { ArrowRightIcon } from "@/components/ui/Icons";

/**
 * Conversion banner at the bottom of the landing page.
 */
export function CtaSection() {
  return (
    <section
      aria-labelledby="landing-cta-heading"
      className="cv-auto bg-[#F8FAFC] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-[#E2E8F0] bg-[#0F172A] px-6 py-8 text-white shadow-[0_8px_24px_rgba(15,23,42,0.08)] sm:flex-row sm:items-center sm:px-10 sm:py-10">
          <div className="max-w-xl">
            <h2
              id="landing-cta-heading"
              className="text-xl font-semibold tracking-tight text-white sm:text-2xl"
            >
              Ready to benchmark your AI workloads?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Configure your workloads manually or extract parameters from a
              short description—no API keys or login required.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              href="/calculator"
              prefetch={false}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#047857] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#065F46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span>Calculate Your Savings</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
