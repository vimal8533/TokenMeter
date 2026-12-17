import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { SiteFooter } from "@/components/ui/SiteFooter";

export default function ReportNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" size="sm" />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12 sm:px-6 lg:px-8">
        <section className="w-full rounded-xl border border-[#E2E8F0] bg-white p-8 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="font-mono-code text-xs font-semibold tracking-wider text-[#64748B] uppercase">
            404 · Report Not Found
          </p>
          <h1 className="mt-2 text-xl font-semibold text-[#0F172A]">
            This savings report could not be found
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#64748B]">
            The report link may be invalid, formatted incorrectly, or removed.
            Run a fresh cost optimization estimate in TokenMeter anytime without
            signing in.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/calculator"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E293B]"
            >
              <span>Open Calculator</span>
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/sample-report"
              className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
            >
              View Sample Report
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
