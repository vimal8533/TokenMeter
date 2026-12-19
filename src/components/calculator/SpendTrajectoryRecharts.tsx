"use client";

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
import type {
  SpendTrajectoryPoint,
  SpendTrajectorySummary,
  TrajectoryMode,
} from "@/lib/spend-trajectory";

interface SpendTrajectoryRechartsProps {
  summary: SpendTrajectorySummary;
  mode: TrajectoryMode;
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
        Month {point.monthIndex} (
        {mode === "cumulative" ? "Cumulative Estimate" : "Monthly Estimate"})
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
          <dd className="font-semibold text-[#047857]">
            {formatUsd(point.optimizedSpend)}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-[#E2E8F0] pt-1">
          <dt className="font-medium text-[#047857]">Estimated Savings:</dt>
          <dd className="font-semibold text-[#047857]">
            {formatUsd(point.projectedSavings)}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function SpendTrajectoryRecharts({
  summary,
  mode,
}: SpendTrajectoryRechartsProps) {
  return (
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
          interval={1}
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
  );
}
