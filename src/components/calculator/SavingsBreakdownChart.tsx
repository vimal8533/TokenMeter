"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  buildSavingsChartData,
  type SavingsBreakdownInput,
  type SavingsPeriod,
} from "@/lib/savings-chart";
import { useNearViewport } from "@/components/calculator/use-near-viewport";

interface SavingsBreakdownChartProps {
  savings: SavingsBreakdownInput;
}

const SavingsBreakdownRecharts = dynamic(
  () =>
    import("@/components/calculator/SavingsBreakdownRecharts").then(
      (mod) => mod.SavingsBreakdownRecharts,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center rounded-md bg-white text-xs text-[#64748B]">
        Loading savings breakdown chart...
      </div>
    ),
  },
);

/**
 * Responsive Recharts bar chart visualizing deterministic savings
 * contributions across all five optimization strategies.
 */
export function SavingsBreakdownChart({ savings }: SavingsBreakdownChartProps) {
  const [period, setPeriod] = useState<SavingsPeriod>("monthly");
  const { ref: plotRef, isNearViewport } = useNearViewport<HTMLDivElement>();
  const chartData = buildSavingsChartData(savings, period);
  const periodLabel = period === "annual" ? "Annual" : "Monthly";
  const accessibleSummary = chartData.bars
    .map((bar) => `${bar.label}: ${bar.formattedAmount}`)
    .join(", ");

  return (
    <div
      aria-labelledby="savings-breakdown-chart-heading"
      className="rounded-2xl border border-[#DCE5EE] bg-white p-5 shadow-[0_6px_22px_rgba(15,35,58,0.045)] sm:p-6"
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
            <span className="font-semibold text-[#047857] tabular-nums">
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
        className="mt-4 min-w-0 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/50 p-3 sm:p-4"
      >
        <div
          ref={plotRef}
          role="img"
          aria-label={`${periodLabel} savings breakdown bar chart. Total ${chartData.formattedTotalSavings}. ${accessibleSummary}`}
          aria-busy={!isNearViewport}
          className="h-[260px] w-full min-w-0"
        >
          {isNearViewport ? (
            <SavingsBreakdownRecharts chartData={chartData} period={period} />
          ) : null}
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
