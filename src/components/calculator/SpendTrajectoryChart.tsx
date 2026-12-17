"use client";

import { useState, useSyncExternalStore } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUsd } from "@/lib/calculator";
import {
  buildSpendTrajectoryData,
  type SpendTrajectoryPoint,
  type TrajectoryMode,
} from "@/lib/spend-trajectory";

interface SpendTrajectoryChartProps {
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
}

function CustomTrajectoryTooltip({
  active,
  payload,
  mode,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  mode: TrajectoryMode;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0]?.payload as SpendTrajectoryPoint | undefined;
  if (!point) {
    return null;
  }

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-xs shadow-md">
      <p className="font-semibold text-[#0F172A]">
        Month {point.monthIndex} ({mode === "cumulative" ? "Cumulative Estimate" : "Monthly Estimate"})
      </p>
      <dl className="mt-1.5 space-y-1 tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#64748B]">Current Baseline:</dt>
          <dd className="font-medium text-[#0F172A]">
            {formatUsd(point.baselineSpend)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4">
          <dt className="text-[#64748B]">Optimized Spend:</dt>
          <dd className="font-semibold text-[#059669]">
            {formatUsd(point.optimizedSpend)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-1">
          <dt className="font-medium text-[#059669]">Estimated Savings:</dt>
          <dd className="font-semibold text-[#059669]">
            {formatUsd(point.projectedSavings)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

/**
 * Responsive 12-month estimated spend projection comparing baseline vs optimized run rate.
 */
export function SpendTrajectoryChart({
  currentMonthlyCost,
  optimizedMonthlyCost,
}: SpendTrajectoryChartProps) {
  const [mode, setMode] = useState<TrajectoryMode>("cumulative");
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    getClientMounted,
    getServerMounted,
  );
  const summary = buildSpendTrajectoryData(
    currentMonthlyCost,
    optimizedMonthlyCost,
    mode,
  );

  const ariaLabel = `Twelve-month ${mode === "cumulative" ? "cumulative" : "monthly"} spend projection estimate: baseline ${summary.formattedBaselineTotal}, optimized ${summary.formattedOptimizedTotal}, estimated savings ${summary.formattedSavingsTotal}.`;

  return (
    <div
      aria-labelledby="spend-trajectory-heading"
      className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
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
        role="img"
        aria-label={ariaLabel}
        className="mt-4 min-w-0 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/50 p-3 sm:p-4"
      >
        <div className="h-[240px] w-full min-w-0">
          {isMounted ? (
            <ResponsiveContainer
              width="100%"
              height="100%"
              minWidth={0}
              initialDimension={{ width: 640, height: 240 }}
            >
              <AreaChart
                accessibilityLayer
                data={summary.points}
                margin={{ top: 10, right: 12, left: 4, bottom: 4 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="label"
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                />
                <YAxis
                  width={76}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickFormatter={(v) => formatUsd(Number(v) || 0)}
                />
                <Tooltip
                  content={(tooltipProps) => (
                    <CustomTrajectoryTooltip
                      active={tooltipProps.active}
                      payload={tooltipProps.payload}
                      mode={mode}
                    />
                  )}
                />
                <Area
                  type="monotone"
                  dataKey="baselineSpend"
                  name="Current Baseline Spend"
                  stroke="#64748B"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="#E2E8F0"
                  fillOpacity={0.35}
                />
                <Area
                  type="monotone"
                  dataKey="optimizedSpend"
                  name="Optimized Spend"
                  stroke="#059669"
                  strokeWidth={2.25}
                  fill="#ECFDF5"
                  fillOpacity={0.85}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-md bg-white text-xs text-[#64748B]">
              Loading spend trajectory chart...
            </div>
          )}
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

          <span className="font-semibold text-[#059669] tabular-nums">
            {mode === "cumulative" ? "12-Month" : "Monthly"} savings estimate:{" "}
            {summary.formattedSavingsTotal}
          </span>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-4 text-[#64748B]">
        Projection assumes unchanged request counts and provider list rates over
        12 months; real spend varies with traffic seasonality and rate updates.
      </p>
    </div>
  );
}
