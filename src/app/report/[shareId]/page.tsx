import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { AppHeader } from "@/components/calculator/AppHeader";
import { PublicReportView } from "@/components/report/PublicReportView";
import { formatUsd } from "@/lib/calculator";
import { getPublicReportByShareId } from "@/lib/public-reports";

interface ReportPageProps {
  params: Promise<{ shareId: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { shareId } = await params;
  const report = await getPublicReportByShareId(shareId);

  if (!report) {
    return {
      title: "Report Not Found — TokenMeter",
      description: "The requested TokenMeter savings report does not exist.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const monthlySavings = formatUsd(report.summary.monthlySavings);
  const annualSavings = formatUsd(report.summary.annualSavings);
  const currentSpend = formatUsd(report.summary.currentMonthlyCost);
  const optimizedSpend = formatUsd(report.summary.optimizedMonthlyCost);
  const workloadLabel =
    report.workloads.length === 1 ? "1 workload" : `${report.workloads.length} workloads`;

  const title = `TokenMeter Report — Save ${monthlySavings}/mo (${report.summary.savingsPercentage.toFixed(1)}%)`;
  const description = `Verified LLM cost optimization across ${workloadLabel}: ${currentSpend}/mo reduced to ${optimizedSpend}/mo (${annualSavings}/yr estimated savings).`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: `/report/${report.shareId}`,
      siteName: "TokenMeter",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

function PublicReportLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-2xs">
          <p className="text-sm font-medium text-slate-700">
            Loading shared savings report...
          </p>
        </div>
      </main>
    </div>
  );
}

async function PublicReportLoader({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  await connection();
  const { shareId } = await params;
  const report = await getPublicReportByShareId(shareId);

  if (!report) {
    notFound();
  }

  return <PublicReportView report={report} />;
}

export default function PublicReportPage({ params }: ReportPageProps) {
  return (
    <Suspense fallback={<PublicReportLoadingFallback />}>
      <PublicReportLoader params={params} />
    </Suspense>
  );
}
