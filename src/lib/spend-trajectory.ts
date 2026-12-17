import { formatUsd } from "@/lib/calculator";

export type TrajectoryMode = "cumulative" | "monthly";

export interface SpendTrajectoryPoint {
  monthIndex: number;
  label: string;
  baselineSpend: number;
  optimizedSpend: number;
  projectedSavings: number;
}

export interface SpendTrajectorySummary {
  mode: TrajectoryMode;
  points: SpendTrajectoryPoint[];
  finalBaselineTotal: number;
  finalOptimizedTotal: number;
  finalSavingsTotal: number;
  formattedBaselineTotal: string;
  formattedOptimizedTotal: string;
  formattedSavingsTotal: string;
}

function sanitizeSpend(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return value;
}

/**
 * Projects 12-month baseline vs optimized spend assuming constant monthly request
 * volume and rate tables (for illustrative projection planning only).
 */
export function buildSpendTrajectoryData(
  currentMonthlyCost: number,
  optimizedMonthlyCost: number,
  mode: TrajectoryMode,
): SpendTrajectorySummary {
  const safeBaselineMonthly = sanitizeSpend(currentMonthlyCost);
  const safeOptimizedMonthly = Math.min(
    safeBaselineMonthly,
    sanitizeSpend(optimizedMonthlyCost),
  );
  const monthlyDelta = Math.max(0, safeBaselineMonthly - safeOptimizedMonthly);

  const points: SpendTrajectoryPoint[] = Array.from(
    { length: 12 },
    (_, idx) => {
      const monthNumber = idx + 1;
      const multiplier = mode === "cumulative" ? monthNumber : 1;
      return {
        monthIndex: monthNumber,
        label: `M${monthNumber}`,
        baselineSpend: safeBaselineMonthly * multiplier,
        optimizedSpend: safeOptimizedMonthly * multiplier,
        projectedSavings: monthlyDelta * multiplier,
      };
    },
  );

  const annualFactor = mode === "cumulative" ? 12 : 1;
  const finalBaselineTotal = safeBaselineMonthly * annualFactor;
  const finalOptimizedTotal = safeOptimizedMonthly * annualFactor;
  const finalSavingsTotal = monthlyDelta * annualFactor;

  return {
    mode,
    points,
    finalBaselineTotal,
    finalOptimizedTotal,
    finalSavingsTotal,
    formattedBaselineTotal: formatUsd(finalBaselineTotal),
    formattedOptimizedTotal: formatUsd(finalOptimizedTotal),
    formattedSavingsTotal: formatUsd(finalSavingsTotal),
  };
}
