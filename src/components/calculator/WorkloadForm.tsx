import type React from "react";
import type { ModelPricing } from "@/data/pricing";

interface WorkloadFormProps {
  providers: string[];
  availableModels: readonly string[];
  selectedPricing?: ModelPricing;
  provider: string;
  model: string;
  monthlyRequests: string;
  inputTokens: string;
  outputTokens: string;
  repeatedPrefixPercentage: string;
  batchEligiblePercentage: string;
  requestsError: string;
  inputTokensError: string;
  outputTokensError: string;
  prefixError: string;
  batchError: string;
  onProviderChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  onModelChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  onMonthlyRequestsChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onInputTokensChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOutputTokensChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onPrefixChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onBatchChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onReset: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
}

const selectClassName =
  "mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none";

const inputBaseClassName =
  "block w-full rounded-md border bg-white py-2 pl-3 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none";

const normalInputClassName = `${inputBaseClassName} border-slate-300 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15`;
const errorInputClassName = `${inputBaseClassName} border-red-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/15`;

/**
 * Left-hand workload configuration panel grouped into model, volume, and parameter sections.
 */
export function WorkloadForm({
  providers,
  availableModels,
  selectedPricing,
  provider,
  model,
  monthlyRequests,
  inputTokens,
  outputTokens,
  repeatedPrefixPercentage,
  batchEligiblePercentage,
  requestsError,
  inputTokensError,
  outputTokensError,
  prefixError,
  batchError,
  onProviderChange,
  onModelChange,
  onMonthlyRequestsChange,
  onInputTokensChange,
  onOutputTokensChange,
  onPrefixChange,
  onBatchChange,
  onReset,
  onSubmit,
}: WorkloadFormProps) {
  const hasActivePricing =
    selectedPricing &&
    selectedPricing.inputPerMillion !== null &&
    selectedPricing.outputPerMillion !== null;

  return (
    <section
      aria-labelledby="workload-heading"
      className="rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="border-b border-slate-200 px-6 py-4">
        <h2
          id="workload-heading"
          className="text-sm font-semibold text-slate-900"
        >
          Workload Configuration
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Select a model and enter expected monthly request volume.
        </p>
      </div>

      <form onSubmit={onSubmit} noValidate className="divide-y divide-slate-200">
        {/* Group 1: Model Selection */}
        <div className="px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            01 · Model Selection
          </h3>

          <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ai-provider"
                className="block text-xs font-medium text-slate-700"
              >
                AI Provider
              </label>
              <select
                id="ai-provider"
                value={provider}
                onChange={onProviderChange}
                className={selectClassName}
              >
                {providers.map((providerName) => (
                  <option key={providerName} value={providerName}>
                    {providerName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-model"
                className="block text-xs font-medium text-slate-700"
              >
                AI Model
              </label>
              <select
                id="ai-model"
                value={model}
                onChange={onModelChange}
                className={selectClassName}
              >
                {availableModels.map((modelName) => (
                  <option key={modelName} value={modelName}>
                    {modelName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
            <span className="font-medium text-slate-600">Standard Rate</span>
            {hasActivePricing ? (
              <span className="font-medium text-slate-800 tabular-nums">
                ${selectedPricing.inputPerMillion?.toFixed(2)} / 1M input
                &middot; ${selectedPricing.outputPerMillion?.toFixed(2)} / 1M
                output
              </span>
            ) : (
              <span className="font-medium text-amber-700">
                Unavailable on official pricing page
              </span>
            )}
          </div>
        </div>

        {/* Group 2: Monthly Volume & Token Size */}
        <div className="px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            02 · Request &amp; Token Volume
          </h3>

          <div className="mt-3.5 space-y-4">
            <div>
              <label
                htmlFor="monthly-requests"
                className="block text-xs font-medium text-slate-700"
              >
                Monthly API requests
              </label>
              <div className="relative mt-1.5">
                <input
                  id="monthly-requests"
                  type="number"
                  min="0"
                  value={monthlyRequests}
                  onChange={onMonthlyRequestsChange}
                  placeholder="10000"
                  aria-invalid={Boolean(requestsError)}
                  className={`${requestsError ? errorInputClassName : normalInputClassName} pr-16`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                >
                  req/mo
                </span>
              </div>
              {requestsError && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-red-600"
                >
                  {requestsError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="input-tokens"
                  className="block text-xs font-medium text-slate-700"
                >
                  Input tokens per request
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="input-tokens"
                    type="number"
                    min="0"
                    value={inputTokens}
                    onChange={onInputTokensChange}
                    placeholder="500"
                    aria-invalid={Boolean(inputTokensError)}
                    className={`${inputTokensError ? errorInputClassName : normalInputClassName} pr-16`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                  >
                    tokens
                  </span>
                </div>
                {inputTokensError && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {inputTokensError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="output-tokens"
                  className="block text-xs font-medium text-slate-700"
                >
                  Output tokens per request
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="output-tokens"
                    type="number"
                    min="0"
                    value={outputTokens}
                    onChange={onOutputTokensChange}
                    placeholder="200"
                    aria-invalid={Boolean(outputTokensError)}
                    className={`${outputTokensError ? errorInputClassName : normalInputClassName} pr-16`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                  >
                    tokens
                  </span>
                </div>
                {outputTokensError && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {outputTokensError}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Group 3: Workload Characteristics */}
        <div className="px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            03 · Workload Characteristics
          </h3>

          <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="repeated-prefix-percentage"
                className="block text-xs font-medium text-slate-700"
              >
                Repeated Prefix Percentage
              </label>
              <div className="relative mt-1.5">
                <input
                  id="repeated-prefix-percentage"
                  type="number"
                  min="0"
                  max="100"
                  value={repeatedPrefixPercentage}
                  onChange={onPrefixChange}
                  aria-invalid={Boolean(prefixError)}
                  aria-describedby="repeated-prefix-help"
                  className={`${prefixError ? errorInputClassName : normalInputClassName} pr-8`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                >
                  %
                </span>
              </div>
              <p
                id="repeated-prefix-help"
                className="mt-1.5 text-xs leading-4 text-slate-500"
              >
                Percentage of input tokens that repeat at the beginning of each
                request.
              </p>
              {prefixError && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-red-600"
                >
                  {prefixError}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="batch-eligible-percentage"
                className="block text-xs font-medium text-slate-700"
              >
                Batch Eligible Percentage
              </label>
              <div className="relative mt-1.5">
                <input
                  id="batch-eligible-percentage"
                  type="number"
                  min="0"
                  max="100"
                  value={batchEligiblePercentage}
                  onChange={onBatchChange}
                  aria-invalid={Boolean(batchError)}
                  aria-describedby="batch-eligible-help"
                  className={`${batchError ? errorInputClassName : normalInputClassName} pr-8`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                >
                  %
                </span>
              </div>
              <p
                id="batch-eligible-help"
                className="mt-1.5 text-xs leading-4 text-slate-500"
              >
                Percentage of requests that can wait up to 24 hours for a
                response.
              </p>
              {batchError && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-red-600"
                >
                  {batchError}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 bg-slate-50/70 px-6 py-4">
          <button
            type="submit"
            className="flex-1 cursor-pointer rounded-md bg-[#0f2942] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none"
          >
            Calculate Cost
          </button>
          <button
            type="button"
            onClick={onReset}
            className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:outline-none"
          >
            Reset
          </button>
        </div>
      </form>
    </section>
  );
}
