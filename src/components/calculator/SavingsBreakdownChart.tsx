"use client";

import { useState, useSyncExternalStore } from "react";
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
import {
  buildSavingsChartData,
  type SavingsBreakdownInput,
  type SavingsChartDatum,
  type SavingsPeriod,
} from "@/lib/savings-chart";

interface SavingsBreakdownChartProps {
  savings: SavingsBreakdownInput;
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
      <p className="mt-1 font-semibold text-[#059669] tabular-nums">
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

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

/**
 * Responsive Recharts bar chart visualizing deterministic savings
 * contributions across all five optimization strategies.
 */
export function SavingsBreakdownChart({ savings }: SavingsBreakdownChartProps) {
  const [period, setPeriod] = useState<SavingsPeriod>("monthly");
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    getClientMounted,
    getServerMounted,
  );
  const chartData = buildSavingsChartData(savings, period);
  const periodLabel = period === "annual" ? "Annual" : "Monthly";
  const accessibleSummary = chartData.bars
    .map((bar) => `${bar.label}: ${bar.formattedAmount}`)
    .join(", ");

  return (
    <div
      aria-labelledby="savings-breakdown-chart-heading"
      className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="savings-breakdown-chart-heading"
            className="text-sm font-semibold text-[#0F172A]"
          >
            Savings Contribution by Strategy
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">
            {periodLabel} net savings without double-counting (total:{" "}
            <span className="font-semibold text-[#059669] tabular-nums">
              {chartData.formattedTotalSavings}
            </span>
            ).
          </p>
        </div>

        <div
          role="group"
          aria-label="Savings chart billing period"
          className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
        >
          <button
            type="button"
            aria-pressed={period === "monthly"}
            onClick={() => setPeriod("monthly")}
            className={
              period === "monthly"
                ? "cursor-pointer rounded-md bg-white px-3 py-1 text-xs font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                : "cursor-pointer rounded-md px-3 py-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
            }
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={period === "annual"}
            onClick={() => setPeriod("annual")}
            className={
              period === "annual"
                ? "cursor-pointer rounded-md bg-white px-3 py-1 text-xs font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                : "cursor-pointer rounded-md px-3 py-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
            }
          >
            Annual
          </button>
        </div>
      </div>

      {!chartData.hasAnySavings && (
        <p
          role="status"
          className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs text-[#64748B]"
        >
          No savings identified for the current configuration ($0.00 across all
          five optimization strategies).
        </p>
      )}

      <div
        role="img"
        aria-label={`${periodLabel} savings breakdown bar chart. Total ${chartData.formattedTotalSavings}. ${accessibleSummary}`}
        className="mt-4 min-w-0 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/50 p-3 sm:p-4"
      >
        <div className="h-[260px] w-full min-w-0">
          {isMounted ? (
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
          ) : (
            <div className="flex h-full items-center justify-center rounded-md bg-white text-xs text-[#64748B]">
              Loading savings breakdown chart...
            </div>
          )}
        </div>

        {/* Concise visible legend/value strip matching navy + emerald theme */}
        <dl className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-5">
          {chartData.bars.map((bar) => (
            <div key={bar.key} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-xs"
                style={{ backgroundColor: bar.fill }}
              />
              <div className="min-w-0">
                <dt className="truncate text-[11px] text-slate-500">
                  {bar.label}
                </dt>
                <dd className="font-semibold text-slate-900 tabular-nums">
                  {bar.formattedAmount}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
