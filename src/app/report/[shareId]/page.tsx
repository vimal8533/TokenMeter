import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicReportView } from "@/components/report/PublicReportView";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { formatUsd } from "@/lib/calculator";
import { getPublicReportByShareId, isValidShareId } from "@/lib/public-reports";

interface ReportPageProps {
  params: Promise<{ shareId: string }>;
}

export async function generateMetadata({
  params,
}: ReportPageProps): Promise<Metadata> {
  const { shareId } = await params;
  if (!isValidShareId(shareId)) {
    return {
      title: "Report Not Found — TokenMeter",
      description: "The requested TokenMeter savings report does not exist.",
      robots: { index: false, follow: false },
    };
  }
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
    report.workloads.length === 1
      ? "1 workload"
      : `${report.workloads.length} workloads`;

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
      images: [
        {
          url: `/report/${report.shareId}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: "TokenMeter anonymized LLM cost savings report",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/report/${report.shareId}/twitter-image`],
    },
    alternates: {
      canonical: `/report/${report.shareId}`,
    },
  };
}

function PublicReportLoadingFallback() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" size="sm" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-sm font-medium text-[#64748B]">
            Loading shared savings report...
          </p>
        </div>
      </main>
      <SiteFooter />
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
