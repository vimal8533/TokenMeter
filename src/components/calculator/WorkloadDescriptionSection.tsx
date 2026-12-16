import type React from "react";
import { MAX_DESCRIPTION_LENGTH } from "@/lib/extraction-schema";

export type InputMode = "describe" | "manual";

export type ExtractionStatus = "idle" | "loading" | "error" | "success";

export interface WorkloadExtractionState {
  status: ExtractionStatus;
  errorMessage: string;
  extractedCount: number;
  hasMissingFields: boolean;
}

export const EXAMPLE_WORKLOAD_DESCRIPTION =
  "We use an AI model for customer support with 40,000 monthly requests, averaging 500 input tokens and 200 output tokens per request.";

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
 * Plain-English workload intake section with mode toggle, character limit, loading, error, and success states.
 */
export function WorkloadDescriptionSection({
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
      className="mb-6 rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id="describe-workload-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Describe your workload
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Write a plain-English summary or configure workloads manually below.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Workload input mode"
          className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5"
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
                ? "cursor-pointer rounded bg-white px-3 py-1.5 text-xs font-medium text-slate-900 shadow-2xs focus:ring-2 focus:ring-[#0f2942]/20 focus:outline-none"
                : "cursor-pointer rounded px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 focus:ring-2 focus:ring-[#0f2942]/20 focus:outline-none"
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
                ? "cursor-pointer rounded bg-white px-3 py-1.5 text-xs font-medium text-slate-900 shadow-2xs focus:ring-2 focus:ring-[#0f2942]/20 focus:outline-none"
                : "cursor-pointer rounded px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 focus:ring-2 focus:ring-[#0f2942]/20 focus:outline-none"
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
          className="px-6 py-5"
        >
          <form onSubmit={onExtract} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="workload-description"
                className="block text-xs font-medium text-slate-700"
              >
                Workload description
              </label>
              <button
                type="button"
                onClick={onTryExample}
                disabled={isLoading}
                className="cursor-pointer rounded px-1.5 py-0.5 text-xs font-medium text-[#0f2942] underline-offset-2 hover:underline focus:ring-2 focus:ring-[#0f2942]/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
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
              className="block w-full resize-y rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 placeholder:text-slate-400 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500"
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p
                id="extract-helper-note"
                className="text-xs leading-5 text-slate-500 tabular-nums"
              >
                {charCount.toLocaleString()} /{" "}
                {MAX_DESCRIPTION_LENGTH.toLocaleString()} characters &middot;
                Review extracted values below before clicking Calculate Cost.
              </p>

              <button
                type="submit"
                disabled={!canExtract}
                className="shrink-0 cursor-pointer rounded-md bg-[#0f2942] px-4 py-2 text-xs font-medium text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                {isLoading ? "Extracting..." : "Extract workload"}
              </button>
            </div>
          </form>

          {extraction.status === "loading" && (
            <p
              role="status"
              aria-live="polite"
              className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700"
            >
              Extracting workload details...
            </p>
          )}

          {extraction.status === "error" && extraction.errorMessage && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-red-200 bg-red-50/70 px-3.5 py-2.5 text-xs text-red-800"
            >
              {extraction.errorMessage}
            </div>
          )}

          {extraction.status === "success" && (
            <div
              role="status"
              className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700"
            >
              Populated {extraction.extractedCount}{" "}
              {extraction.extractedCount === 1 ? "workload" : "workloads"} in
              the form below.{" "}
              {extraction.hasMissingFields
                ? "Resolve any unavailable models or empty fields marked Needs input, and review AI inferred values before clicking Calculate Cost."
                : "Review any AI inferred values below, then click Calculate Cost."}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
