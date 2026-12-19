import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense } from "react";
import { PublicReportView } from "@/components/report/PublicReportView";
import { PublicReportSkeleton } from "@/components/ui/LoadingStates";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { formatUsd } from "@/lib/calculator";
import { getPublicReportByShareId, isValidShareId } from "@/lib/public-reports";

const getCachedPublicReport = cache((shareId: string) =>
  getPublicReportByShareId(shareId),
);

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
  const report = await getCachedPublicReport(shareId);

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

async function PublicReportLoader({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  await connection();
  const { shareId } = await params;
  const report = await getCachedPublicReport(shareId);

  if (!report) {
    notFound();
  }

  return <PublicReportView report={report} />;
}

export default function PublicReportPage({ params }: ReportPageProps) {
  return (
    <Suspense fallback={<PublicReportSkeleton footer={<SiteFooter />} />}>
      <PublicReportLoader params={params} />
    </Suspense>
  );
}
