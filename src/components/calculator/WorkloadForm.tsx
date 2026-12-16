import type React from "react";
import {
  PROVIDERS,
  findModelPricing,
  getDefaultModelId,
  getModelsByProvider,
  type Provider,
} from "@/data/pricing";
import {
  QUALITY_REQUIREMENTS,
  TASK_TYPES,
  normalizeNumericInput,
  type QualityRequirement,
  type TaskType,
  type WorkloadErrors,
  type WorkloadFieldKey,
  type WorkloadInput,
} from "@/lib/calculator";

interface WorkloadFormProps {
  workload: WorkloadInput;
  index: number;
  canRemove: boolean;
  onUpdate: (
    id: string,
    updates: Partial<Omit<WorkloadInput, "id" | "errors">>,
    clearErrorKey?: keyof WorkloadErrors,
    reviewedFieldKeys?: WorkloadFieldKey[],
  ) => void;
  onRemove: (id: string) => void;
}

const selectClassName =
  "mt-1.5 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15 focus:outline-none";

const errorSelectClassName =
  "mt-1.5 block w-full rounded-md border border-red-400 bg-white px-3 py-2 text-sm text-slate-900 focus:border-red-600 focus:ring-2 focus:ring-red-600/15 focus:outline-none";

const warningSelectClassName =
  "mt-1.5 block w-full rounded-md border border-amber-400 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15 focus:outline-none";

const inputBaseClassName =
  "block w-full rounded-md border bg-white py-2 pl-3 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none";

const normalInputClassName = `${inputBaseClassName} border-slate-300 focus:border-[#0f2942] focus:ring-2 focus:ring-[#0f2942]/15`;
const errorInputClassName = `${inputBaseClassName} border-red-400 focus:border-red-600 focus:ring-2 focus:ring-red-600/15`;

function formatRate(rate: number): string {
  return `$${Number(rate.toFixed(4))}`;
}

function FieldLabel({
  htmlFor,
  label,
  isInferred,
  isMissing,
}: {
  htmlFor: string;
  label: string;
  isInferred?: boolean;
  isMissing?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-slate-700"
      >
        {label}
      </label>
      {isInferred && (
        <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
          AI inferred
        </span>
      )}
      {!isInferred && isMissing && (
        <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
          Needs input
        </span>
      )}
    </div>
  );
}

/**
 * Single workload configuration card with dynamically populated provider/model dropdowns.
 */
export function WorkloadForm({
  workload,
  index,
  canRemove,
  onUpdate,
  onRemove,
}: WorkloadFormProps) {
  const availableModels = getModelsByProvider(workload.provider);
  const selectedPricing = workload.model
    ? findModelPricing(workload.provider, workload.model)
    : undefined;
  const hasActivePricing =
    selectedPricing &&
    selectedPricing.inputPerMillion !== null &&
    selectedPricing.outputPerMillion !== null;
  const hasUnresolvedModel = Boolean(workload.unavailableRequestedModel);

  const { errors } = workload;
  const inferred = new Set(workload.aiInferredFields ?? []);
  const missing = new Set(workload.missingFields ?? []);

  function handleProviderChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const selectedProvider = event.target.value as Provider;
    onUpdate(
      workload.id,
      {
        provider: selectedProvider,
        model: getDefaultModelId(selectedProvider),
        unavailableRequestedModel: undefined,
      },
      "model",
      ["provider", "model"],
    );
  }

  return (
    <section
      aria-labelledby={`workload-heading-${workload.id}`}
      className="rounded-lg border border-slate-200 bg-white shadow-2xs"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div>
          <h2
            id={`workload-heading-${workload.id}`}
            className="text-sm font-semibold text-slate-900"
          >
            Workload {index + 1}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Select a provider, model, and expected monthly request volume.
          </p>
        </div>

        {canRemove && (
          <button
            type="button"
            onClick={() => onRemove(workload.id)}
            aria-label={`Remove Workload ${index + 1}`}
            className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-700 focus:ring-2 focus:ring-red-500/20 focus:outline-none"
          >
            Remove
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-200">
        {/* Group 1: Model Selection */}
        <div className="px-6 py-5">
          <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
            01 · Model Selection
          </h3>

          <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel
                htmlFor={`ai-provider-${workload.id}`}
                label="AI Provider"
                isInferred={inferred.has("provider")}
              />
              <select
                id={`ai-provider-${workload.id}`}
                value={workload.provider}
                onChange={handleProviderChange}
                className={selectClassName}
              >
                {PROVIDERS.map((providerName) => (
                  <option key={providerName} value={providerName}>
                    {providerName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <FieldLabel
                htmlFor={`ai-model-${workload.id}`}
                label="AI Model"
                isInferred={inferred.has("model")}
                isMissing={
                  !workload.model ||
                  (missing.has("model") && hasUnresolvedModel)
                }
              />
              <select
                id={`ai-model-${workload.id}`}
                value={workload.model}
                onChange={(e) =>
                  onUpdate(
                    workload.id,
                    {
                      model: e.target.value,
                      unavailableRequestedModel: undefined,
                    },
                    "model",
                    ["model"],
                  )
                }
                aria-invalid={Boolean(errors.model)}
                className={
                  errors.model
                    ? errorSelectClassName
                    : hasUnresolvedModel
                      ? warningSelectClassName
                      : selectClassName
                }
              >
                {workload.model === "" && (
                  <option value="" disabled>
                    Select a supported model...
                  </option>
                )}
                {availableModels.map((entry) => (
                  <option key={entry.modelId} value={entry.modelId}>
                    {entry.displayName} ({entry.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {workload.unavailableRequestedModel && (
            <div
              role="alert"
              className="mt-3.5 rounded-md border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-5 text-amber-900"
            >
              <span className="font-semibold">
                Requested model &ldquo;{workload.unavailableRequestedModel}
                &rdquo; is unavailable.
              </span>{" "}
              Please select a supported model manually before calculating costs.
            </div>
          )}

          {errors.model && !workload.unavailableRequestedModel && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600">
              {errors.model}
            </p>
          )}

          <div className="mt-3.5 space-y-2 rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-600">
                Standard Rate{" "}
                {selectedPricing ? `· ${selectedPricing.category}` : ""}
              </span>
              {hasActivePricing ? (
                <span className="font-medium text-slate-800 tabular-nums">
                  {formatRate(selectedPricing.inputPerMillion!)} / 1M in &middot;{" "}
                  {formatRate(selectedPricing.outputPerMillion!)} / 1M out
                </span>
              ) : workload.model === "" ? (
                <span className="font-medium text-slate-500">
                  Select a supported model to view pricing
                </span>
              ) : (
                <span className="font-medium text-amber-700">
                  Unavailable on official pricing page
                </span>
              )}
            </div>

            {selectedPricing && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2 text-[11px] text-slate-500 tabular-nums">
                <span>
                  Cached input:{" "}
                  {selectedPricing.cachedInputPerMillion !== null
                    ? `${formatRate(selectedPricing.cachedInputPerMillion)} / 1M`
                    : "Not supported"}
                </span>
                <span>
                  Batch:{" "}
                  {selectedPricing.batchInputPerMillion !== null &&
                  selectedPricing.batchOutputPerMillion !== null
                    ? `${formatRate(selectedPricing.batchInputPerMillion)} in / ${formatRate(selectedPricing.batchOutputPerMillion)} out`
                    : "Not supported"}
                </span>
              </div>
            )}

            {selectedPricing?.conditionalPricingNote && (
              <p className="border-t border-slate-200/80 pt-2 text-[11px] leading-4 text-slate-600">
                {selectedPricing.conditionalPricingNote}
              </p>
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
              <FieldLabel
                htmlFor={`monthly-requests-${workload.id}`}
                label="Monthly API requests"
                isInferred={inferred.has("monthlyRequests")}
                isMissing={
                  missing.has("monthlyRequests") &&
                  workload.monthlyRequests === ""
                }
              />
              <div className="relative mt-1.5">
                <input
                  id={`monthly-requests-${workload.id}`}
                  type="number"
                  min="0"
                  value={workload.monthlyRequests}
                  onChange={(e) =>
                    onUpdate(
                      workload.id,
                      { monthlyRequests: normalizeNumericInput(e.target.value) },
                      "monthlyRequests",
                      ["monthlyRequests"],
                    )
                  }
                  placeholder="10000"
                  aria-invalid={Boolean(errors.monthlyRequests)}
                  className={`${errors.monthlyRequests ? errorInputClassName : normalInputClassName} pr-16`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                >
                  req/mo
                </span>
              </div>
              {errors.monthlyRequests && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-red-600"
                >
                  {errors.monthlyRequests}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel
                  htmlFor={`input-tokens-${workload.id}`}
                  label="Input tokens per request"
                  isInferred={inferred.has("inputTokens")}
                  isMissing={
                    missing.has("inputTokens") && workload.inputTokens === ""
                  }
                />
                <div className="relative mt-1.5">
                  <input
                    id={`input-tokens-${workload.id}`}
                    type="number"
                    min="0"
                    value={workload.inputTokens}
                    onChange={(e) =>
                      onUpdate(
                        workload.id,
                        { inputTokens: normalizeNumericInput(e.target.value) },
                        "inputTokens",
                        ["inputTokens"],
                      )
                    }
                    placeholder="500"
                    aria-invalid={Boolean(errors.inputTokens)}
                    className={`${errors.inputTokens ? errorInputClassName : normalInputClassName} pr-16`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                  >
                    tokens
                  </span>
                </div>
                {errors.inputTokens && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {errors.inputTokens}
                  </p>
                )}
              </div>

              <div>
                <FieldLabel
                  htmlFor={`output-tokens-${workload.id}`}
                  label="Output tokens per request"
                  isInferred={inferred.has("outputTokens")}
                  isMissing={
                    missing.has("outputTokens") && workload.outputTokens === ""
                  }
                />
                <div className="relative mt-1.5">
                  <input
                    id={`output-tokens-${workload.id}`}
                    type="number"
                    min="0"
                    value={workload.outputTokens}
                    onChange={(e) =>
                      onUpdate(
                        workload.id,
                        { outputTokens: normalizeNumericInput(e.target.value) },
                        "outputTokens",
                        ["outputTokens"],
                      )
                    }
                    placeholder="200"
                    aria-invalid={Boolean(errors.outputTokens)}
                    className={`${errors.outputTokens ? errorInputClassName : normalInputClassName} pr-16`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                  >
                    tokens
                  </span>
                </div>
                {errors.outputTokens && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {errors.outputTokens}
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

          <div className="mt-3.5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel
                  htmlFor={`task-type-${workload.id}`}
                  label="Task Type"
                  isInferred={inferred.has("taskType")}
                />
                <select
                  id={`task-type-${workload.id}`}
                  value={workload.taskType}
                  onChange={(e) =>
                    onUpdate(
                      workload.id,
                      { taskType: e.target.value as TaskType },
                      undefined,
                      ["taskType"],
                    )
                  }
                  className={selectClassName}
                >
                  {TASK_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel
                  htmlFor={`quality-requirement-${workload.id}`}
                  label="Quality Requirement"
                  isInferred={inferred.has("qualityRequirement")}
                />
                <select
                  id={`quality-requirement-${workload.id}`}
                  value={workload.qualityRequirement}
                  onChange={(e) =>
                    onUpdate(
                      workload.id,
                      {
                        qualityRequirement: e.target
                          .value as QualityRequirement,
                      },
                      undefined,
                      ["qualityRequirement"],
                    )
                  }
                  className={selectClassName}
                >
                  {QUALITY_REQUIREMENTS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel
                  htmlFor={`repeated-prefix-percentage-${workload.id}`}
                  label="Repeated Prefix Percentage"
                  isInferred={inferred.has("repeatedPrefixPercentage")}
                />
                <div className="relative mt-1.5">
                  <input
                    id={`repeated-prefix-percentage-${workload.id}`}
                    type="number"
                    min="0"
                    max="100"
                    value={workload.repeatedPrefixPercentage}
                    onChange={(e) =>
                      onUpdate(
                        workload.id,
                        {
                          repeatedPrefixPercentage: normalizeNumericInput(
                            e.target.value,
                          ),
                        },
                        "repeatedPrefixPercentage",
                        ["repeatedPrefixPercentage"],
                      )
                    }
                    aria-invalid={Boolean(errors.repeatedPrefixPercentage)}
                    aria-describedby={`repeated-prefix-help-${workload.id}`}
                    className={`${errors.repeatedPrefixPercentage ? errorInputClassName : normalInputClassName} pr-8`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                  >
                    %
                  </span>
                </div>
                <p
                  id={`repeated-prefix-help-${workload.id}`}
                  className="mt-1.5 text-xs leading-4 text-slate-500"
                >
                  Percentage of input tokens that repeat at the beginning of
                  each request.
                </p>
                {errors.repeatedPrefixPercentage && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {errors.repeatedPrefixPercentage}
                  </p>
                )}
              </div>

              <div>
                <FieldLabel
                  htmlFor={`batch-eligible-percentage-${workload.id}`}
                  label="Batch Eligible Percentage"
                  isInferred={inferred.has("batchEligiblePercentage")}
                />
                <div className="relative mt-1.5">
                  <input
                    id={`batch-eligible-percentage-${workload.id}`}
                    type="number"
                    min="0"
                    max="100"
                    value={workload.batchEligiblePercentage}
                    onChange={(e) =>
                      onUpdate(
                        workload.id,
                        {
                          batchEligiblePercentage: normalizeNumericInput(
                            e.target.value,
                          ),
                        },
                        "batchEligiblePercentage",
                        ["batchEligiblePercentage"],
                      )
                    }
                    aria-invalid={Boolean(errors.batchEligiblePercentage)}
                    aria-describedby={`batch-eligible-help-${workload.id}`}
                    className={`${errors.batchEligiblePercentage ? errorInputClassName : normalInputClassName} pr-8`}
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-400"
                  >
                    %
                  </span>
                </div>
                <p
                  id={`batch-eligible-help-${workload.id}`}
                  className="mt-1.5 text-xs leading-4 text-slate-500"
                >
                  Percentage of requests that can wait up to 24 hours for a
                  response.
                </p>
                {errors.batchEligiblePercentage && (
                  <p
                    role="alert"
                    className="mt-1.5 text-xs font-medium text-red-600"
                  >
                    {errors.batchEligiblePercentage}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
