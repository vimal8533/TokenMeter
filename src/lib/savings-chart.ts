import { formatUsd } from "@/lib/calculator";

export type SavingsPeriod = "monthly" | "annual";

export interface SavingsBreakdownInput {
  modelSwitchingMonthly: number;
  promptCachingMonthly: number;
  batchProcessingMonthly: number;
  dynamicRoutingMonthly: number;
  committedCapacityMonthly: number;
  totalMonthlySavings: number;
}

export interface SavingsChartDatum {
  key:
    | "modelSwitching"
    | "promptCaching"
    | "batchProcessing"
    | "dynamicRouting"
    | "committedCapacity";
  label: string;
  shortLines: [string, string];
  amount: number;
  formattedAmount: string;
  sharePercent: number;
  fill: string;
}

export interface SavingsChartSummary {
  period: SavingsPeriod;
  bars: SavingsChartDatum[];
  totalSavings: number;
  formattedTotalSavings: string;
  sumOfContributions: number;
  hasAnySavings: boolean;
}

function sanitizeAmount(value: number): number {
  if (!Number.isFinite(value) || value <= 1e-9) {
    return 0;
  }
  return value;
}

/**
 * Transforms existing deterministic optimization savings into chart-ready data
 * for Monthly or Annual views without hardcoding or double-counting.
 */
export function buildSavingsChartData(
  input: SavingsBreakdownInput,
  period: SavingsPeriod,
): SavingsChartSummary {
  const multiplier = period === "annual" ? 12 : 1;

  const entries: Array<{
    key: SavingsChartDatum["key"];
    label: string;
    shortLines: [string, string];
    monthlyValue: number;
    fill: string;
  }> = [
    {
      key: "modelSwitching",
      label: "Model Switching",
      shortLines: ["Model", "Switching"],
      monthlyValue: sanitizeAmount(input.modelSwitchingMonthly),
      fill: "#0f2942",
    },
    {
      key: "promptCaching",
      label: "Prompt Caching",
      shortLines: ["Prompt", "Caching"],
      monthlyValue: sanitizeAmount(input.promptCachingMonthly),
      fill: "#047857",
    },
    {
      key: "batchProcessing",
      label: "Batch Processing",
      shortLines: ["Batch", "Processing"],
      monthlyValue: sanitizeAmount(input.batchProcessingMonthly),
      fill: "#059669",
    },
    {
      key: "dynamicRouting",
      label: "Dynamic Routing",
      shortLines: ["Dynamic", "Routing"],
      monthlyValue: sanitizeAmount(input.dynamicRoutingMonthly),
      fill: "#1e3a5f",
    },
    {
      key: "committedCapacity",
      label: "Committed Capacity",
      shortLines: ["Committed", "Capacity"],
      monthlyValue: sanitizeAmount(input.committedCapacityMonthly),
      fill: "#10b981",
    },
  ];

  const sumOfContributions = entries.reduce(
    (acc, item) => acc + item.monthlyValue * multiplier,
    0,
  );
  const totalSavings = sanitizeAmount(input.totalMonthlySavings) * multiplier;
  const effectiveTotal = totalSavings > 1e-9 ? totalSavings : sumOfContributions;

  const bars: SavingsChartDatum[] = entries.map((item) => {
    const amount = item.monthlyValue * multiplier;
    const sharePercent =
      effectiveTotal > 1e-9 ? (amount / effectiveTotal) * 100 : 0;
    return {
      key: item.key,
      label: item.label,
      shortLines: item.shortLines,
      amount,
      formattedAmount: formatUsd(amount),
      sharePercent,
      fill: amount > 0 ? item.fill : "#cbd5e1",
    };
  });

  return {
    period,
    bars,
    totalSavings: effectiveTotal,
    formattedTotalSavings: formatUsd(effectiveTotal),
    sumOfContributions,
    hasAnySavings: effectiveTotal > 1e-9,
  };
}
