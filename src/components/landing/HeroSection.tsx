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
      className="border-b border-[#DCE5EE] bg-[linear-gradient(180deg,#FFFFFF_0%,#F4F8FC_100%)]"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#087A58] uppercase shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#087A58]" />
            AI cost intelligence
          </p>
          <h1
            id="hero-heading"
            className="text-balance text-4xl leading-[1.08] font-semibold tracking-[-0.045em] text-[#102238] sm:text-5xl lg:text-[3.75rem]"
          >
            Spend less on AI. Build more.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-[#596A7E] sm:text-lg sm:leading-8">
            Analyze your LLM API spending, discover cost-efficient models, and
            uncover practical savings without compromising your workload
            requirements.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/calculator"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#102238] px-5 py-3 text-sm font-semibold text-white shadow-[0_8px_18px_rgba(16,34,56,0.16)] transition-all hover:-translate-y-0.5 hover:bg-[#1B3047] hover:shadow-[0_12px_24px_rgba(16,34,56,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A58] sm:w-auto"
            >
              <span>Calculate Your Savings</span>
              <ArrowRightIcon className="h-4 w-4" />
            </Link>

            <Link
              href="/sample-report"
              prefetch={false}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#DCE5EE] bg-white px-5 py-3 text-sm font-semibold text-[#102238] shadow-[0_2px_5px_rgba(15,23,42,0.04)] transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A58] sm:w-auto"
            >
              View Sample Report
            </Link>
          </div>

          <p className="mt-5 inline-flex items-center gap-1.5 text-xs text-[#596A7E]">
            <ShieldCheckIcon className="h-3.5 w-3.5 text-[#047857]" />
            <span>
              No login required &middot; No customer API key needed &middot;
              Deterministic pricing math
            </span>
          </p>
        </div>

        <div className="mt-12 sm:mt-14">
          <SavingsPreviewCard />
        </div>
      </div>
    </section>
  );
}
