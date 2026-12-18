import type { ReactNode } from "react";

export function InlineSpinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`tm-skeleton ${className}`} />;
}

export function ResultsDashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading optimization results" className="space-y-6">
      <span className="sr-only">Loading optimization results…</span>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2"><SkeletonBlock className="h-7 w-56" /><SkeletonBlock className="h-4 w-72 max-w-full" /></div>
        <SkeletonBlock className="h-10 w-44 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => <div key={index} className="rounded-2xl border border-[#DCE5EE] bg-white p-5 sm:p-6"><SkeletonBlock className="h-4 w-32" /><SkeletonBlock className="mt-3 h-8 w-36" /><SkeletonBlock className="mt-2 h-4 w-28" /></div>)}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => <div key={index} className="rounded-2xl border border-[#DCE5EE] bg-white p-5 sm:p-6"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="mt-5 h-[280px] w-full rounded-lg" /></div>)}
      </div>
      <div className="space-y-3">{Array.from({ length: 3 }, (_, index) => <SkeletonBlock key={index} className="h-20 w-full rounded-2xl" />)}</div>
    </div>
  );
}

export function SaveShareSkeleton() {
  return (
    <div role="status" aria-label="Loading report preview" className="space-y-6">
      <span className="sr-only">Loading report preview…</span>
      <div className="space-y-2"><SkeletonBlock className="h-8 w-64" /><SkeletonBlock className="h-4 w-96 max-w-full" /></div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-[#DCE5EE] bg-white p-6 lg:col-span-7"><SkeletonBlock className="h-5 w-56" /><SkeletonBlock className="h-4 w-full" /><SkeletonBlock className="h-11 w-full rounded-lg" /><SkeletonBlock className="h-11 w-full rounded-lg" /><SkeletonBlock className="ml-auto h-10 w-32 rounded-lg" /></div>
        <div className="space-y-5 rounded-2xl border border-[#DCE5EE] bg-white p-6 lg:col-span-5"><SkeletonBlock className="h-5 w-40" /><div className="space-y-4">{Array.from({ length: 5 }, (_, index) => <SkeletonBlock key={index} className="h-5 w-full" />)}</div><SkeletonBlock className="h-24 w-full rounded-lg" /></div>
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-full w-full items-end gap-3 px-8 pb-6 pt-4">
      <div className="flex h-full w-full items-end justify-around border-b border-l border-slate-200 px-4">
        {[42, 58, 49, 73, 64, 88, 76, 96].map((height, index) => (
          <span key={index} className="tm-skeleton w-3 rounded-t-sm sm:w-5" style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  );
}

export function PublicReportSkeleton({ footer }: { footer?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white"><div className="mx-auto h-16 max-w-[1200px] px-4 sm:px-6 lg:px-8"><SkeletonBlock className="my-4 h-8 w-36" /></div></header>
      <main role="status" aria-label="Loading shared savings report" className="mx-auto w-full max-w-[1200px] flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <span className="sr-only">Loading shared savings report…</span>
        <section className="rounded-2xl border border-[#DCE5EE] bg-white p-5 sm:p-7"><SkeletonBlock className="h-4 w-52" /><SkeletonBlock className="mt-3 h-9 w-96 max-w-full" /><SkeletonBlock className="mt-3 h-4 w-72 max-w-full" /></section>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }, (_, index) => <div key={index} className="rounded-2xl border border-[#DCE5EE] bg-white p-5"><SkeletonBlock className="h-4 w-32" /><SkeletonBlock className="mt-3 h-8 w-36" /><SkeletonBlock className="mt-2 h-4 w-28" /></div>)}</div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">{Array.from({ length: 2 }, (_, index) => <div key={index} className="rounded-2xl border border-[#DCE5EE] bg-white p-5"><SkeletonBlock className="h-5 w-48" /><SkeletonBlock className="mt-5 h-[280px] w-full rounded-lg" /></div>)}</div>
      </main>
      {footer}
    </div>
  );
}
