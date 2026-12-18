import type { Metadata } from "next";
import { CalculatorWorkspace } from "@/components/calculator/CalculatorWorkspace";
import { SiteFooter } from "@/components/ui/SiteFooter";

export const metadata: Metadata = {
  title: "AI Cost Calculator — TokenMeter",
  description:
    "Configure LLM workloads, compare verified provider rates, and calculate deterministic savings across five optimization strategies.",
};

export default function CalculatorPage() {
  return <CalculatorWorkspace footer={<SiteFooter />} />;
}
