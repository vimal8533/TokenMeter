import type React from "react";
import { memo } from "react";
import { TrashIcon } from "@/components/ui/Icons";
import { Tooltip } from "@/components/ui/Tooltip";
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
  formatUsd,
  normalizeNumericInput,
  validateAndCalculateWorkload,
  type QualityRequirement,
  type TaskType,
  type WorkloadErrors,
  type WorkloadFieldKey,
  type WorkloadInput,
  type WorkloadResult,
} from "@/lib/calculator";

interface WorkloadFormProps {
  workload: WorkloadInput;
  index: number;
  liveEvaluation?: { errors: WorkloadErrors; result: WorkloadResult | null };
  onUpdate: (
    id: string,
    updates: Partial<Omit<WorkloadInput, "id" | "errors">>,
    clearErrorKey?: keyof WorkloadErrors,
    reviewedFieldKeys?: WorkloadFieldKey[],
  ) => void;
  onRemove: (id: string) => void;
}

const selectClassName =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-[#DCE5EE] bg-white px-3 py-2 text-sm text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#087A58] focus:ring-2 focus:ring-emerald-700/10 focus:outline-none";

const errorSelectClassName =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-[#DC2626] bg-white px-3 py-2 text-sm text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-[#DC2626] focus:ring-2 focus:ring-red-600/15 focus:outline-none";

const warningSelectClassName =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-amber-400 bg-white px-3 py-2 text-sm text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.03)] focus:border-amber-600 focus:ring-2 focus:ring-amber-600/15 focus:outline-none";

const inputBaseClassName =
  "block min-h-11 w-full rounded-xl border bg-white py-2 pl-3 text-sm text-[#0F172A] tabular-nums shadow-[0_1px_2px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:outline-none";

const normalInputClassName = `${inputBaseClassName} border-[#DCE5EE] focus:border-[#087A58] focus:ring-2 focus:ring-emerald-700/10`;
const errorInputClassName = `${inputBaseClassName} border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-red-600/15`;

function formatRate(rate: number): string {
  return `$${Number(rate.toFixed(4))}`;
}

function FieldLabel({
  htmlFor,
  label,
  isInferred,
  isMissing,
  tooltip,
}: {
  htmlFor: string;
  label: string;
  isInferred?: boolean;
  isMissing?: boolean;
  tooltip?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-1.5">
      <div className="inline-flex items-center gap-1.5">
        <label
          htmlFor={htmlFor}
          className="block text-xs font-medium text-[#0F172A]"
        >
          {label}
        </label>
        {tooltip && <Tooltip label={`Info: ${label}`} content={tooltip} />}
      </div>
      {isInferred && (
        <span className="rounded border border-emerald-200 bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-medium text-[#047857]">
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
 * Editable workload configuration card with live monthly cost preview,
 * provider/model selectors, caching/batch tooltips, and AI-inferred tags.
 */
export const WorkloadForm = memo(function WorkloadForm({
  workload,
  index,
  liveEvaluation: providedEvaluation,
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

  const liveEvaluation =
    providedEvaluation ?? validateAndCalculateWorkload(workload, index);
  const liveMonthlyCost = liveEvaluation.result?.costs?.monthlyCost ?? null;

  const { errors } = workload;
  const inferred = workload.aiInferredFields?.length
    ? new Set(workload.aiInferredFields)
    : null;
  const missing = workload.missingFields?.length
    ? new Set(workload.missingFields)
    : null;

  const displayWorkloadName =
    workload.name !== undefined ? workload.name : `Workload ${index + 1}`;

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
      className="overflow-hidden rounded-2xl border border-[#DCE5EE] bg-white shadow-[0_5px_20px_rgba(15,35,58,0.045)] transition-shadow hover:shadow-[0_8px_28px_rgba(15,35,58,0.07)]"
    >
      {/* Card Header with Editable Workload Name + Live Monthly Cost + Remove */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EBF1] bg-[#FAFBFD] px-5 py-4 sm:px-6">
        <div className="min-w-0 flex-1">
          <label htmlFor={`workload-name-${workload.id}`} className="sr-only">
            Workload {index + 1} name
          </label>
          <input
            id={`workload-name-${workload.id}`}
            type="text"
            maxLength={80}
            value={displayWorkloadName}
            onChange={(e) =>
              onUpdate(workload.id, { name: e.target.value })
            }
            placeholder={`Workload ${index + 1}`}
            className="w-full max-w-xs rounded-md border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#E2E8F0] hover:bg-[#F8FAFC] focus:border-[#0F172A] focus:bg-white focus:outline-none"
          />
          <p className="mt-0.5 px-1.5 text-xs text-[#64748B]">
            Workload {index + 1} &middot; {workload.taskType}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] font-medium text-[#64748B]">
              Est. monthly
            </p>
            <p
              id={`workload-heading-${workload.id}`}
              className="text-sm font-semibold text-[#0F172A] tabular-nums"
            >
              {liveMonthlyCost !== null
                ? `${formatUsd(liveMonthlyCost)} / mo`
                : workload.model === ""
                  ? "Select model"
                  : !hasActivePricing
                    ? "No rate"
                    : "Enter volume"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRemove(workload.id)}
            aria-label={`Remove ${displayWorkloadName || `Workload ${index + 1}`}`}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-[#DC2626]"
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="divide-y divide-[#E2E8F0]">
        {/* Group 1: Model Selection */}
        <div className="px-5 py-5 sm:px-6">
          <h3 className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Model &amp; Provider
          </h3>

          <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel
                htmlFor={`ai-provider-${workload.id}`}
                label="AI Provider"
                isInferred={inferred?.has("provider")}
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
                label="Current Model"
                isInferred={inferred?.has("model")}
                isMissing={
                  !workload.model ||
                  Boolean(missing?.has("model") && hasUnresolvedModel)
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
              className="mt-3.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-5 text-amber-900"
            >
              <span className="font-semibold">
                Requested model &ldquo;{workload.unavailableRequestedModel}
                &rdquo; is unavailable.
              </span>{" "}
              Select a supported model manually before calculating costs.
            </div>
          )}

          {errors.model && !workload.unavailableRequestedModel && (
            <p role="alert" className="mt-2 text-xs font-medium text-[#DC2626]">
              {errors.model}
            </p>
          )}

          <div className="mt-3.5 space-y-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-[#64748B]">
                Standard Rate{" "}
                {selectedPricing ? (
                  <span className="font-mono-code text-[11px] text-[#0F172A]">
                    ({selectedPricing.modelId})
                  </span>
                ) : null}
              </span>
              {hasActivePricing ? (
                <span className="font-mono-code font-medium text-[#0F172A] tabular-nums">
                  {formatRate(selectedPricing.inputPerMillion!)}/1M in &middot;{" "}
                  {formatRate(selectedPricing.outputPerMillion!)}/1M out
                </span>
              ) : workload.model === "" ? (
                <span className="font-medium text-[#64748B]">
                  Select a model to view rates
                </span>
              ) : (
                <span className="font-medium text-amber-700">
                  Unavailable on official pricing page
                </span>
              )}
            </div>

            {selectedPricing && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-2 text-[11px] text-[#64748B] tabular-nums">
                <span>
                  Cached input:{" "}
                  <span className="font-mono-code text-[#0F172A]">
                    {selectedPricing.cachedInputPerMillion !== null
                      ? `${formatRate(selectedPricing.cachedInputPerMillion)}/1M`
                      : "Not supported"}
                  </span>
                </span>
                <span>
                  Batch:{" "}
                  <span className="font-mono-code text-[#0F172A]">
                    {selectedPricing.batchInputPerMillion !== null &&
                    selectedPricing.batchOutputPerMillion !== null
                      ? `${formatRate(selectedPricing.batchInputPerMillion)} in / ${formatRate(selectedPricing.batchOutputPerMillion)} out`
                      : "Not supported"}
                  </span>
                </span>
              </div>
            )}

            {selectedPricing?.conditionalPricingNote && (
              <p className="border-t border-[#E2E8F0] pt-2 text-[11px] leading-4 text-[#64748B]">
                {selectedPricing.conditionalPricingNote}
              </p>
            )}
          </div>
        </div>

        {/* Group 2: Monthly Volume & Token Size */}
        <div className="px-5 py-5 sm:px-6">
          <h3 className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Request &amp; Token Volume
          </h3>

          <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <FieldLabel
                htmlFor={`monthly-requests-${workload.id}`}
                label="Monthly API requests"
                isInferred={inferred?.has("monthlyRequests")}
                isMissing={
                  Boolean(
                    missing?.has("monthlyRequests") &&
                    workload.monthlyRequests === "",
                  )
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
                  placeholder="100000"
                  aria-invalid={Boolean(errors.monthlyRequests)}
                  className={`${errors.monthlyRequests ? errorInputClassName : normalInputClassName} font-mono-code pr-14`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-[#64748B]"
                >
                  req/mo
                </span>
              </div>
              {errors.monthlyRequests && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626]"
                >
                  {errors.monthlyRequests}
                </p>
              )}
            </div>

            <div>
              <FieldLabel
                htmlFor={`input-tokens-${workload.id}`}
                label="Avg input tokens"
                isInferred={inferred?.has("inputTokens")}
                isMissing={
                  Boolean(
                    missing?.has("inputTokens") && workload.inputTokens === "",
                  )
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
                  placeholder="1500"
                  aria-invalid={Boolean(errors.inputTokens)}
                  className={`${errors.inputTokens ? errorInputClassName : normalInputClassName} font-mono-code pr-14`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-[#64748B]"
                >
                  tokens
                </span>
              </div>
              {errors.inputTokens && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626]"
                >
                  {errors.inputTokens}
                </p>
              )}
            </div>

            <div>
              <FieldLabel
                htmlFor={`output-tokens-${workload.id}`}
                label="Avg output tokens"
                isInferred={inferred?.has("outputTokens")}
                isMissing={
                  Boolean(
                    missing?.has("outputTokens") &&
                    workload.outputTokens === "",
                  )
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
                  placeholder="500"
                  aria-invalid={Boolean(errors.outputTokens)}
                  className={`${errors.outputTokens ? errorInputClassName : normalInputClassName} font-mono-code pr-14`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[11px] text-[#64748B]"
                >
                  tokens
                </span>
              </div>
              {errors.outputTokens && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626]"
                >
                  {errors.outputTokens}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Group 3: Task, Quality & Optimization Eligibility */}
        <div className="px-5 py-5 sm:px-6">
          <h3 className="text-[11px] font-semibold tracking-wider text-[#64748B] uppercase">
            Task Profile &amp; Eligibility
          </h3>

          <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <FieldLabel
                htmlFor={`task-type-${workload.id}`}
                label="Task Type"
                isInferred={inferred?.has("taskType")}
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
                isInferred={inferred?.has("qualityRequirement")}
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

            <div>
              <FieldLabel
                htmlFor={`repeated-prefix-percentage-${workload.id}`}
                label="Repeated Prefix Percentage"
                isInferred={inferred?.has("repeatedPrefixPercentage")}
                tooltip="Share of input tokens that repeat verbatim at the start of every prompt (e.g., system prompt and shared context). Used to evaluate prompt caching eligibility."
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
                  className={`${errors.repeatedPrefixPercentage ? errorInputClassName : normalInputClassName} font-mono-code pr-8`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-[#64748B]"
                >
                  %
                </span>
              </div>
              <p
                id={`repeated-prefix-help-${workload.id}`}
                className="mt-1.5 text-[11px] leading-4 text-[#64748B]"
              >
                Percentage of input tokens repeated at the beginning of each
                request.
              </p>
              {errors.repeatedPrefixPercentage && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626]"
                >
                  {errors.repeatedPrefixPercentage}
                </p>
              )}
            </div>

            <div>
              <FieldLabel
                htmlFor={`batch-eligible-percentage-${workload.id}`}
                label="Batch Eligible Percentage"
                isInferred={inferred?.has("batchEligiblePercentage")}
                tooltip="Share of monthly requests that can tolerate up to a 24-hour asynchronous turnaround via provider Batch APIs."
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
                  className={`${errors.batchEligiblePercentage ? errorInputClassName : normalInputClassName} font-mono-code pr-8`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-[#64748B]"
                >
                  %
                </span>
              </div>
              <p
                id={`batch-eligible-help-${workload.id}`}
                className="mt-1.5 text-[11px] leading-4 text-[#64748B]"
              >
                Percentage of requests that can wait up to 24 hours for a
                response.
              </p>
              {errors.batchEligiblePercentage && (
                <p
                  role="alert"
                  className="mt-1.5 text-xs font-medium text-[#DC2626]"
                >
                  {errors.batchEligiblePercentage}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
});
