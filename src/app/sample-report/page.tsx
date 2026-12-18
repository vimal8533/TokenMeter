import type { Metadata } from "next";
import { PublicReportView } from "@/components/report/PublicReportView";
import { getSampleDemoPreview } from "@/data/sample-report";

export const metadata: Metadata = {
  title: "Sample Cost Optimization Report — TokenMeter",
  description:
    "Illustrative three-workload LLM cost optimization report showing TokenMeter recommendations, trajectory projections, and five-strategy breakdown.",
  alternates: { canonical: "/sample-report" },
};

export default function SampleReportPage() {
  const demo = getSampleDemoPreview();
  return <PublicReportView report={demo.publicReport} isSampleDemo />;
}
