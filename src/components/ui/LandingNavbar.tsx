import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ArrowRightIcon, MenuIcon, XIcon } from "@/components/ui/Icons";
import { NAV_LINKS } from "@/data/landing";

/**
 * Sticky white landing navigation bar rendered purely as a Server Component
 * using native <details>/<summary> for zero-JS mobile menu toggling.
 */
export function LandingNavbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE5EE] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.035)]">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo href="/" />

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href.replace(/^\//, "")}
              className="rounded-lg px-2 py-2 text-sm font-medium text-[#596A7E] transition-colors hover:bg-[#F4F7FA] hover:text-[#102238] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A58]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/calculator"
            className="hidden min-h-10 items-center gap-1.5 rounded-lg bg-[#102238] px-4 py-2 text-sm font-semibold text-white shadow-[0_3px_8px_rgba(16,34,56,0.12)] transition-all hover:-translate-y-px hover:bg-[#1B3047] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A58] sm:inline-flex"
          >
            <span>Calculate Your Savings</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </Link>

          <details className="group md:hidden">
            <summary
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] [&::-webkit-details-marker]:hidden"
            >
              <MenuIcon className="h-4 w-4 group-open:hidden" />
              <XIcon className="hidden h-4 w-4 group-open:block" />
            </summary>

            <div
              id="mobile-landing-nav"
              className="absolute inset-x-0 top-full border-t border-[#E2E8F0] bg-white px-4 py-4 shadow-lg"
            >
              <nav
                aria-label="Mobile navigation"
                className="flex flex-col gap-2"
              >
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href.replace(/^\//, "")}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    {link.label}
                  </a>
                ))}
                <Link
                  href="/sample-report"
                  prefetch={false}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                >
                  View Sample Report
                </Link>
                <Link
                  href="/calculator"
                  prefetch={false}
                  className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E293B]"
                >
                  <span>Calculate Your Savings</span>
                  <ArrowRightIcon className="h-3.5 w-3.5" />
                </Link>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
