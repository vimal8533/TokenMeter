import Link from "next/link";
import { SavingsPreviewCard } from "@/components/landing/SavingsPreviewCard";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/ui/Icons";

/**
 * Conversion-focused SaaS hero section paired with an embedded illustrative dashboard preview.
 */
export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="border-b border-[#E2E8F0] bg-[#F8FAFC]"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h1
            id="hero-heading"
            className="text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-5xl"
          >
            Spend less on AI. Build more.
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-[#64748B] sm:text-lg">
            Analyze your LLM API spending, discover cost-efficient models, and
            uncover practical savings without compromising your workload
            requirements.
          </p>

          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/calculator"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-3 text-sm font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:w-auto"
            >
              <span>Calculate Your Savings</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>

            <Link
              href="/sample-report"
              prefetch={false}
              className="inline-flex w-full items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-medium text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:w-auto"
            >
              View Sample Report
            </Link>
          </div>

          <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#64748B]">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-[#047857]" />
            <span>
              No login required &middot; No customer API key needed &middot;
              Deterministic pricing math
            </span>
          </p>
        </div>

        <div className="mt-12">
          <SavingsPreviewCard />
        </div>
      </div>
    </section>
  );
}
