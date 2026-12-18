"use client";

import Link from "next/link";
import { memo } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { InlineSpinner } from "@/components/ui/LoadingStates";

export type AppWorkspaceStep = "calculator" | "results" | "save";

interface AppNavbarProps {
  currentStep: AppWorkspaceStep;
  hasResults: boolean;
  canCalculate?: boolean;
  isCalculating?: boolean;
  onSelectStep: (step: AppWorkspaceStep) => void;
  onCalculateClick?: () => void;
  onPreloadResults?: () => void;
}

const STEPS: Array<{ id: AppWorkspaceStep; label: string }> = [
  { id: "calculator", label: "Calculator" },
  { id: "results", label: "Optimization Results" },
  { id: "save", label: "Save & Share" },
];

/**
 * Consistent sticky white application navigation bar across Calculator,
 * Optimization Results, and Save & Share screens.
 */
export const AppNavbar = memo(function AppNavbar({
  currentStep,
  hasResults,
  canCalculate = false,
  isCalculating = false,
  onSelectStep,
  onCalculateClick,
  onPreloadResults,
}: AppNavbarProps) {
  function renderPrimaryAction() {
    if (currentStep === "calculator") {
      if (hasResults) {
        return (
          <button
            type="button"
            onClick={() => onSelectStep("results")}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:text-sm"
          >
            <span>View Results</span>
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        );
      }

      return (
        <button
          type="button"
          disabled={!canCalculate || isCalculating}
          aria-busy={isCalculating}
          aria-label={isCalculating ? "Calculating cost" : undefined}
          onClick={onCalculateClick}
          onMouseEnter={onPreloadResults}
          onFocus={onPreloadResults}
          className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 sm:text-sm"
        >
          <span className={isCalculating ? "opacity-0" : ""}>Calculate Cost</span>
          {isCalculating ? <InlineSpinner className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" /> : <ArrowRightIcon className="h-3.5 w-3.5" />}
        </button>
      );
    }

    if (currentStep === "results") {
      return (
        <button
          type="button"
          onClick={() => onSelectStep("save")}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:text-sm"
        >
          <span>Save &amp; Share</span>
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </button>
      );
    }

    return (
      <Link
        href="/sample-report"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:text-sm"
      >
        <span>Sample Report</span>
      </Link>
    );
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <BrandLogo href="/" size="sm" />

          <nav
            aria-label="Workflow steps"
            className="hidden items-center gap-1 md:flex"
          >
            {STEPS.map((step) => {
              const isActive = currentStep === step.id;
              const isDisabled = step.id !== "calculator" && !hasResults;

              return (
                <button
                  key={step.id}
                  type="button"
                  disabled={isDisabled}
                  aria-current={isActive ? "step" : undefined}
                  onClick={() => onSelectStep(step.id)}
                  className={
                    isActive
                      ? "relative inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#F8FAFC] px-3 py-1.5 text-sm font-semibold text-[#0F172A] ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
                      : isDisabled
                        ? "inline-flex cursor-not-allowed items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-400"
                        : "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A]"
                  }
                >
                  <span
                    aria-hidden="true"
                    className={
                      isActive
                        ? "h-1.5 w-1.5 rounded-full bg-[#059669]"
                        : isDisabled
                          ? "h-1.5 w-1.5 rounded-full bg-slate-300"
                          : "h-1.5 w-1.5 rounded-full bg-slate-400"
                    }
                  />
                  <span>{step.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">{renderPrimaryAction()}</div>
      </div>

      {/* Compact mobile step bar */}
      <nav
        aria-label="Mobile workflow steps"
        className="flex border-t border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1.5 md:hidden"
      >
        <div className="mx-auto grid w-full max-w-[1200px] grid-cols-3 gap-1">
          {STEPS.map((step) => {
            const isActive = currentStep === step.id;
            const isDisabled = step.id !== "calculator" && !hasResults;
            const mobileLabel =
              step.id === "results"
                ? "Results"
                : step.id === "save"
                  ? "Save"
                  : "Calculator";

            return (
              <button
                key={step.id}
                type="button"
                disabled={isDisabled}
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelectStep(step.id)}
                className={
                  isActive
                    ? "flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-white px-2 py-1.5 text-xs font-semibold text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0]"
                    : isDisabled
                      ? "flex cursor-not-allowed items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-slate-400"
                      : "flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A]"
                }
              >
                <span
                  aria-hidden="true"
                  className={
                    isActive
                      ? "h-1.5 w-1.5 rounded-full bg-[#059669]"
                      : "h-1.5 w-1.5 rounded-full bg-slate-300"
                  }
                />
                <span>{mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </header>
  );
});
