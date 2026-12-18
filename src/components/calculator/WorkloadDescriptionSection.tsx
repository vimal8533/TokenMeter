import type React from "react";
import { memo } from "react";
import { SparklesIcon } from "@/components/ui/Icons";
import { InlineSpinner } from "@/components/ui/LoadingStates";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/constants";

export type InputMode = "describe" | "manual";

export type ExtractionStatus = "idle" | "loading" | "error" | "success";

export interface WorkloadExtractionState {
  status: ExtractionStatus;
  errorMessage: string;
  extractedCount: number;
  hasMissingFields: boolean;
}

export const EXAMPLE_WORKLOAD_DESCRIPTION =
  "We use GPT-4o for customer support with 100,000 monthly requests, averaging 1,500 input tokens and 500 output tokens per request.";

interface WorkloadDescriptionSectionProps {
  mode: InputMode;
  description: string;
  extraction: WorkloadExtractionState;
  onModeChange: (mode: InputMode) => void;
  onDescriptionChange: (value: string) => void;
  onTryExample: () => void;
  onExtract: (event: React.FormEvent<HTMLFormElement>) => void;
}

/**
 * Plain-English workload intake card with mode switcher, Gemini extraction,
 * validation bounds, loading/error states, and manual configuration fallback.
 */
export const WorkloadDescriptionSection = memo(
  function WorkloadDescriptionSection({
    mode,
    description,
    extraction,
    onModeChange,
    onDescriptionChange,
    onTryExample,
    onExtract,
  }: WorkloadDescriptionSectionProps) {
  const isLoading = extraction.status === "loading";
  const charCount = description.length;
  const isOverLimit = charCount > MAX_DESCRIPTION_LENGTH;
  const canExtract =
    !isLoading && description.trim().length > 0 && !isOverLimit;

  return (
    <section
      aria-labelledby="describe-workload-heading"
      className="overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_5px_20px_rgba(15,35,58,0.045)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF1] bg-[#FAFBFD] px-5 py-4 sm:px-6">
        <div className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
          >
            <SparklesIcon className="h-3.5 w-3.5" />
          </span>
          <div>
            <h2
              id="describe-workload-heading"
              className="text-sm font-semibold text-[#0F172A]"
            >
              AI Workload Description
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Describe your AI usage in plain English to auto-fill workloads, or
              configure fields manually below.
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Workload input mode"
          className="inline-flex rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5"
        >
          <button
            type="button"
            role="tab"
            id="tab-describe-workload"
            aria-selected={mode === "describe"}
            aria-controls="panel-describe-workload"
            onClick={() => onModeChange("describe")}
            className={
              mode === "describe"
                ? "cursor-pointer rounded-md bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                : "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
            }
          >
            Describe workload
          </button>
          <button
            type="button"
            role="tab"
            id="tab-manual-input"
            aria-selected={mode === "manual"}
            aria-controls="panel-manual-input"
            onClick={() => onModeChange("manual")}
            className={
              mode === "manual"
                ? "cursor-pointer rounded-md bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] shadow-2xs ring-1 ring-[#E2E8F0] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                : "cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
            }
          >
            Manual input
          </button>
        </div>
      </div>

      {mode === "describe" && (
        <div
          id="panel-describe-workload"
          role="tabpanel"
          aria-labelledby="tab-describe-workload"
          className="px-5 py-5 sm:px-6"
        >
          <form onSubmit={onExtract} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="workload-description"
                className="block text-xs font-medium text-[#0F172A]"
              >
                Workload summary (supports multiple workloads in one prompt)
              </label>
              <button
                type="button"
                onClick={onTryExample}
                disabled={isLoading}
                className="cursor-pointer rounded px-1.5 py-0.5 text-xs font-medium text-[#047857] underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-[#0F172A] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Try an example
              </button>
            </div>

            <textarea
              id="workload-description"
              rows={3}
              maxLength={MAX_DESCRIPTION_LENGTH}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder={EXAMPLE_WORKLOAD_DESCRIPTION}
              disabled={isLoading}
              aria-describedby="extract-helper-note"
              className="block w-full resize-y rounded-xl border border-[#DCE5EE] bg-[#FBFCFE] px-3.5 py-3 text-sm leading-6 text-[#0F172A] placeholder:text-slate-400 focus:border-[#087A58] focus:ring-2 focus:ring-emerald-700/10 focus:outline-none disabled:bg-[#F8FAFC] disabled:text-[#64748B]"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                id="extract-helper-note"
                className="text-xs leading-5 text-[#64748B] tabular-nums"
              >
                <span className={isOverLimit ? "font-semibold text-[#DC2626]" : ""}>
                  {charCount.toLocaleString()} /{" "}
                  {MAX_DESCRIPTION_LENGTH.toLocaleString()} characters
                </span>{" "}
                &middot; Review AI-inferred fields before calculating.
              </p>

              <button
                type="submit"
                disabled={!canExtract}
                aria-busy={isLoading}
                aria-label={isLoading ? "Auto-filling workload parameters" : undefined}
                className="relative inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#102238] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(16,34,56,0.14)] transition-all hover:-translate-y-px hover:bg-[#1B3047] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#087A58] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <SparklesIcon className={`h-3.5 w-3.5 ${isLoading ? "opacity-0" : ""}`} />
                <span className={isLoading ? "opacity-0" : ""}>Auto-fill Parameters</span>
                {isLoading && <InlineSpinner className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />}
              </button>
            </div>
          </form>

          {extraction.status === "loading" && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs text-[#0F172A]"
            >
              Analyzing your description with Gemini and mapping parameters...
            </p>
          )}

          {extraction.status === "error" && extraction.errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]"
            >
              {extraction.errorMessage}
            </div>
          )}

          {extraction.status === "success" && (
            <div
              role="status"
              className="mt-4 rounded-lg border border-emerald-200 bg-[#ECFDF5] px-3.5 py-2.5 text-xs text-[#0F172A]"
            >
              <span className="font-semibold text-[#047857]">
                Auto-filled {extraction.extractedCount}{" "}
                {extraction.extractedCount === 1 ? "workload" : "workloads"}.
              </span>{" "}
              {extraction.hasMissingFields
                ? "Please resolve any unavailable models or fields labeled Needs input, and review AI inferred fields below."
                : "Review any AI inferred fields below before clicking Calculate Cost."}
            </div>
          )}
        </div>
      )}
    </section>
  );
});
