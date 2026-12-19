import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

/**
 * Clean product footer with core navigation links and transparent privacy disclosure.
 */
export function SiteFooter() {
  return (
    <footer className="cv-auto border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-md text-center sm:text-left">
            <BrandLogo href="/" size="sm" />
            <p className="mt-2.5 text-sm leading-6 text-[#64748B]">
              Deterministic LLM cost analysis across six leading providers. No
              customer API keys or account login required.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm sm:justify-start"
          >
            <Link
              href="/calculator"
              prefetch={false}
              className="font-medium text-[#0F172A] transition-colors hover:text-[#047857] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
            >
              Calculator
            </Link>
            <Link
              href="/sample-report"
              prefetch={false}
              className="text-[#64748B] transition-colors hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
            >
              Sample Report
            </Link>
            <Link
              href="/#how-it-works"
              prefetch={false}
              className="text-[#64748B] transition-colors hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
            >
              How It Works
            </Link>
            <Link
              href="/#faq"
              prefetch={false}
              className="text-[#64748B] transition-colors hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
            >
              Privacy &amp; FAQ
            </Link>
          </nav>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[#E2E8F0] pt-6 text-center text-xs leading-5 text-[#64748B] sm:flex-row sm:text-left">
          <p className="min-w-0">
            Public shared reports expose only workload parameters and calculated
            savings—email, company, and role metadata stay private.
          </p>
          <p className="shrink-0 sm:text-right">
            Pricing sourced from official provider rate tables.
          </p>
        </div>
      </div>
    </footer>
  );
}
