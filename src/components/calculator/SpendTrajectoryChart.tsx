"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  buildSpendTrajectoryData,
  type TrajectoryMode,
} from "@/lib/spend-trajectory";
import { formatUsd } from "@/lib/calculator";
import { useNearViewport } from "@/components/calculator/use-near-viewport";

interface SpendTrajectoryChartProps {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
}

const SpendTrajectoryRecharts = dynamic(
  () =>
    import("@/components/calculator/SpendTrajectoryRecharts").then(
      (mod) => mod.SpendTrajectoryRecharts,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center rounded-md bg-white text-xs text-[#64748B]">
        Loading spend trajectory chart...
      </div>
    ),
  },
);

/**
 * Responsive 12-month estimated spend projection comparing baseline vs optimized run rate.
 */
export function SpendTrajectoryChart({
  currentMonthlyCost,
  optimizedMonthlyCost,
}: SpendTrajectoryChartProps) {
  const [mode, setMode] = useState<TrajectoryMode>("cumulative");
  const { ref: plotRef, isNearViewport } = useNearViewport<HTMLDivElement>();
  const summary = buildSpendTrajectoryData(
    currentMonthlyCost,
    optimizedMonthlyCost,
    mode,
  );

  const ariaLabel = `Twelve-month ${mode === "cumulative" ? "cumulative" : "monthly"} spend projection estimate: baseline ${summary.formattedBaselineTotal}, optimized ${summary.formattedOptimizedTotal}, estimated savings ${summary.formattedSavingsTotal}.`;

  return (
    <div
      aria-labelledby="spend-trajectory-heading"
      className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_6px_22px_rgba(15,35,58,0.045)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="spend-trajectory-heading"
            className="text-sm font-semibold text-[#0F172A]"
          >
            12-Month Spend Trajectory (Estimate)
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            Projected baseline vs optimized spend assuming steady monthly
            request volume.
          </p>
        </div>

        <div
          role="group"
          aria-label="Spend projection view"
          className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
        >
          <button
            type="button"
            aria-pressed={mode === "cumulative"}
            onClick={() => setMode("cumulative")}
            className={
              mode === "cumulative"
                ? "cursor-pointer rounded-md bg-white px-3 py-1 text-xs font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                : "cursor-pointer rounded-md px-3 py-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
            }
          >
            Annual Cumulative
          </button>
          <button
            type="button"
            aria-pressed={mode === "monthly"}
            onClick={() => setMode("monthly")}
            className={
              mode === "monthly"
                ? "cursor-pointer rounded-md bg-white px-3 py-1 text-xs font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                : "cursor-pointer rounded-md px-3 py-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
            }
          >
            Monthly Breakdown
          </button>
        </div>
      </div>

      <div
        className="mt-4 min-w-0 w-full rounded-xl border border-[#E4EAF1] bg-[#F7F9FC] p-3 sm:p-4"
      >
        <div
          ref={plotRef}
          role="img"
          aria-label={ariaLabel}
          aria-busy={!isNearViewport}
          className="h-[240px] w-full min-w-0"
        >
          {isNearViewport ? (
            <SpendTrajectoryRecharts summary={summary} mode={mode} />
          ) : null}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-[#64748B]">
              <span
                aria-hidden="true"
                className="h-0.5 w-4 border-t-2 border-dashed border-[#64748B]"
              />
              <span>Baseline ({summary.formattedBaselineTotal})</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A]">
              <span
                aria-hidden="true"
                className="h-0.5 w-4 bg-[#059669]"
              />
              <span>Optimized ({summary.formattedOptimizedTotal})</span>
            </span>
          </div>

          <span className="font-semibold text-[#047857] tabular-nums">
            {mode === "cumulative" ? "12-Month" : "Monthly"} savings estimate:{" "}
            {summary.formattedSavingsTotal}
          </span>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-4 text-[#64748B]">
        Projection assumes unchanged request counts and provider list rates over
        12 months; real spend varies with traffic seasonality and rate updates.
      </p>
      <p className="sr-only">
        {mode === "cumulative" ? "Cumulative" : "Monthly"} projection data alternative: {summary.points.map((point) =>
          `Month ${point.monthIndex}: baseline ${formatUsd(point.baselineSpend)}, optimized ${formatUsd(point.optimizedSpend)}, savings ${formatUsd(point.projectedSavings)}.`
        ).join(" ")}
      </p>
    </div>
  );
}
