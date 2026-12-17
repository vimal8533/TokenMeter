import Link from "next/link";
import { AppHeader } from "@/components/calculator/AppHeader";

export default function ReportNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center px-4 py-12 sm:px-6 lg:px-8">
        <section className="w-full rounded-lg border border-slate-200 bg-white p-8 shadow-2xs">
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            404 · Report Not Found
          </p>
          <h1 className="mt-2 text-xl font-semibold text-slate-900">
            This savings report could not be found
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The report link may be invalid, formatted incorrectly, or removed.
            Generate a new cost estimate in TokenMeter anytime without signing
            in.
          </p>

          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center rounded-md bg-[#0f2942] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none"
            >
              Back to TokenMeter Calculator
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
