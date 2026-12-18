"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type XAxisTickContentProps,
} from "recharts";
import { formatUsd } from "@/lib/calculator";
import type {
  SavingsChartDatum,
  SavingsChartSummary,
  SavingsPeriod,
} from "@/lib/savings-chart";

interface SavingsBreakdownRechartsProps {
  chartData: SavingsChartSummary;
  period: SavingsPeriod;
}

const SHORT_LINES_BY_LABEL: Record<string, [string, string]> = {
  "Model Switching": ["Model", "Switching"],
  "Prompt Caching": ["Prompt", "Caching"],
  "Batch Processing": ["Batch", "Processing"],
  "Dynamic Routing": ["Dynamic", "Routing"],
  "Committed Capacity": ["Committed", "Capacity"],
};

function WrappedXAxisTick(props: XAxisTickContentProps) {
  const { x, y, payload } = props;
  const numX = typeof x === "number" ? x : Number(x) || 0;
  const numY = typeof y === "number" ? y : Number(y) || 0;
  const label = String(payload?.value ?? "");
  const lines = SHORT_LINES_BY_LABEL[label] ?? [label, ""];

  return (
    <g transform={`translate(${numX},${numY})`}>
      <text
        x={0}
        y={0}
        dy={12}
        textAnchor="middle"
        fill="#475569"
        fontSize={11}
        fontWeight={500}
      >
        <tspan x={0} dy={12}>
          {lines[0]}
        </tspan>
        {lines[1] ? (
          <tspan x={0} dy={13}>
            {lines[1]}
          </tspan>
        ) : null}
      </text>
    </g>
  );
}

function CustomSavingsTooltip({
  active,
  payload,
  period,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  period: SavingsPeriod;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const datum = payload[0]?.payload as SavingsChartDatum | undefined;
  if (!datum) {
    return null;
  }

  const periodSuffix = period === "annual" ? "/ yr" : "/ mo";

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-[#0F172A]">{datum.label}</p>
      <p className="mt-1 font-semibold text-[#047857] tabular-nums">
        {formatUsd(datum.amount)} {periodSuffix}
      </p>
      <p className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
        {datum.sharePercent.toFixed(1)}% of total savings
      </p>
    </div>
  );
}

function formatYAxisCurrency(value: number): string {
  return formatUsd(value);
}

export function SavingsBreakdownRecharts({
  chartData,
  period,
}: SavingsBreakdownRechartsProps) {
  return (
    <ResponsiveContainer
      width="100%"
      height="100%"
      minWidth={0}
      initialDimension={{ width: 640, height: 260 }}
    >
      <BarChart
        accessibilityLayer
        data={chartData.bars}
        margin={{ top: 12, right: 12, left: 4, bottom: 26 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="#e2e8f0"
        />
        <XAxis
          dataKey="label"
          interval={0}
          axisLine={{ stroke: "#cbd5e1" }}
          tickLine={false}
          tick={WrappedXAxisTick}
          height={42}
        />
        <YAxis
          width={80}
          axisLine={false}
          tickLine={false}
          tick={{ fontSize: 11, fill: "#475569" }}
          tickFormatter={formatYAxisCurrency}
          domain={chartData.hasAnySavings ? [0, "auto"] : [0, 1]}
        />
        <Tooltip
          cursor={{ fill: "#f8fafc" }}
          content={(tooltipProps) => (
            <CustomSavingsTooltip
              active={tooltipProps.active}
              payload={tooltipProps.payload}
              period={period}
            />
          )}
        />
        <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={56}>
          {chartData.bars.map((entry) => (
            <Cell key={entry.key} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
