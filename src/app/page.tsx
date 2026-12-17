"use client";

import { useState, useSyncExternalStore } from "react";
import { AppHeader } from "@/components/calculator/AppHeader";
import { BatchProcessingSection } from "@/components/calculator/BatchProcessingSection";
import { CommittedCapacitySection } from "@/components/calculator/CommittedCapacitySection";
import { CostAnalysisPanel } from "@/components/calculator/CostAnalysisPanel";
import { DynamicRoutingSection } from "@/components/calculator/DynamicRoutingSection";
import { PromptCachingSection } from "@/components/calculator/PromptCachingSection";
import { RecommendedModelsSection } from "@/components/calculator/RecommendedModelsSection";
import { SavingsCtaSection } from "@/components/calculator/SavingsCtaSection";
import {
  EXAMPLE_WORKLOAD_DESCRIPTION,
  WorkloadDescriptionSection,
  type InputMode,
  type WorkloadExtractionState,
} from "@/components/calculator/WorkloadDescriptionSection";
import { WorkloadForm } from "@/components/calculator/WorkloadForm";
import {
  combineWorkloadResults,
  createDefaultWorkload,
  parsePercentage,
  validateAndCalculateWorkload,
  type CombinedResults,
  type WorkloadErrors,
  type WorkloadFieldKey,
  type WorkloadInput,
  type WorkloadResult,
} from "@/lib/calculator";
import { computeCombinedBatchOptimization } from "@/lib/batch-processing";
import { computeCombinedCommittedCapacity } from "@/lib/committed-capacity";
import {
  DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
  computeCombinedDynamicRouting,
} from "@/lib/dynamic-routing";
import { computeCombinedOptimization } from "@/lib/prompt-caching";
import { computeCombinedRecommendations } from "@/lib/recommendations";
import {
  commitWorkloads,
  getNextWorkloadId,
  getServerWorkloadsSnapshot,
  getWorkloadsSnapshot,
  resetWorkloadsStore,
  subscribeWorkloads,
} from "@/lib/storage";

const INITIAL_EXTRACTION_STATE: WorkloadExtractionState = {
  status: "idle",
  errorMessage: "",
  extractedCount: 0,
  hasMissingFields: false,
};

export default function Home() {
  const workloads = useSyncExternalStore(
    subscribeWorkloads,
    getWorkloadsSnapshot,
    getServerWorkloadsSnapshot,
  );
  const [inputMode, setInputMode] = useState<InputMode>("describe");
  const [descriptionText, setDescriptionText] = useState("");
  const [extraction, setExtraction] = useState<WorkloadExtractionState>(
    INITIAL_EXTRACTION_STATE,
  );
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [results, setResults] = useState<CombinedResults | null>(null);
  const [simpleRoutingInput, setSimpleRoutingInput] = useState(
    String(DEFAULT_SIMPLE_ROUTING_PERCENTAGE),
  );
  const [validSimpleRoutingPct, setValidSimpleRoutingPct] = useState(
    DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
  );
  const [routingSplitError, setRoutingSplitError] = useState("");
  const [committedCapacityEnabled, setCommittedCapacityEnabled] =
    useState(false);

  function handleTryExample() {
    setDescriptionText(EXAMPLE_WORKLOAD_DESCRIPTION);
    if (extraction.status === "error") {
      setExtraction(INITIAL_EXTRACTION_STATE);
    }
  }

  function handleDescriptionChange(value: string) {
    setDescriptionText(value);
    if (extraction.status === "error") {
      setExtraction(INITIAL_EXTRACTION_STATE);
    }
  }

  async function handleExtractSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = descriptionText.trim();
    if (!trimmed) {
      setExtraction({
        status: "error",
        errorMessage: "Please enter a workload description before extracting.",
        extractedCount: 0,
        hasMissingFields: false,
      });
      return;
    }

    setConfirmingReset(false);
    setExtraction({
      status: "loading",
      errorMessage: "",
      extractedCount: 0,
      hasMissingFields: false,
    });

    try {
      const response = await fetch("/api/extract-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });

      const payload = (await response.json().catch(() => null)) as {
        workloads?: WorkloadInput[];
        error?: string;
      } | null;

      if (!response.ok || !payload || !Array.isArray(payload.workloads)) {
        setExtraction({
          status: "error",
          errorMessage:
            payload?.error ??
            "Unable to extract workloads right now. You can continue using Manual input below.",
          extractedCount: 0,
          hasMissingFields: false,
        });
        return;
      }

      if (payload.workloads.length === 0) {
        setExtraction({
          status: "error",
          errorMessage:
            "No workloads could be identified. Try adding more detail or use Manual input below.",
          extractedCount: 0,
          hasMissingFields: false,
        });
        return;
      }

      const extracted = payload.workloads;
      const hasMissingCritical = extracted.some(
        (item) =>
          item.model === "" ||
          Boolean(item.unavailableRequestedModel) ||
          item.monthlyRequests === "" ||
          item.inputTokens === "" ||
          item.outputTokens === "",
      );

      commitWorkloads(() => extracted);
      setResults(null);
      setExtraction({
        status: "success",
        errorMessage: "",
        extractedCount: extracted.length,
        hasMissingFields: hasMissingCritical,
      });
    } catch {
      setExtraction({
        status: "error",
        errorMessage:
          "Network error while contacting the extraction service. You can continue using Manual input below.",
        extractedCount: 0,
        hasMissingFields: false,
      });
    }
  }

  function handleAddWorkload() {
    setConfirmingReset(false);
    commitWorkloads((prev) => [
      ...prev,
      createDefaultWorkload(String(getNextWorkloadId(prev))),
    ]);
  }

  function handleRemoveWorkload(id: string) {
    setConfirmingReset(false);
    commitWorkloads((prev) => {
      if (prev.length <= 1) {
        return prev;
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function handleUpdateWorkload(
    id: string,
    updates: Partial<Omit<WorkloadInput, "id" | "errors">>,
    clearErrorKey?: keyof WorkloadErrors,
    reviewedFieldKeys?: WorkloadFieldKey[],
  ) {
    commitWorkloads((prev) =>
      prev.map((item) => {
        if (item.id !== id) {
          return item;
        }

        const nextErrors = clearErrorKey
          ? { ...item.errors, [clearErrorKey]: "" }
          : item.errors;

        const reviewedSet = reviewedFieldKeys
          ? new Set(reviewedFieldKeys)
          : null;

        const nextInferred = reviewedSet
          ? item.aiInferredFields?.filter((k) => !reviewedSet.has(k))
          : item.aiInferredFields;

        const nextMissing = reviewedSet
          ? item.missingFields?.filter((k) => !reviewedSet.has(k))
          : item.missingFields;

        return {
          ...item,
          ...updates,
          errors: nextErrors,
          aiInferredFields: nextInferred?.length ? nextInferred : undefined,
          missingFields: nextMissing?.length ? nextMissing : undefined,
        };
      }),
    );
  }

  function handleSimpleRoutingChange(value: string) {
    setSimpleRoutingInput(value);
    const parsed = parsePercentage(value);
    if (parsed === null) {
      setRoutingSplitError(
        "Simple requests percentage must be between 0 and 100.",
      );
      return;
    }
    setRoutingSplitError("");
    setValidSimpleRoutingPct(parsed);
  }

  function handleConfirmReset() {
    resetWorkloadsStore();
    setResults(null);
    setConfirmingReset(false);
    setExtraction(INITIAL_EXTRACTION_STATE);
    setSimpleRoutingInput(String(DEFAULT_SIMPLE_ROUTING_PERCENTAGE));
    setValidSimpleRoutingPct(DEFAULT_SIMPLE_ROUTING_PERCENTAGE);
    setRoutingSplitError("");
    setCommittedCapacityEnabled(false);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setConfirmingReset(false);

    const evaluated = workloads.map((workload, index) =>
      validateAndCalculateWorkload(workload, index),
    );

    commitWorkloads((prev) =>
      prev.map((item, index) => ({
        ...item,
        errors: evaluated[index].errors,
      })),
    );

    const validResults = evaluated
      .map((entry) => entry.result)
      .filter((item): item is WorkloadResult => item !== null);

    if (validResults.length !== workloads.length) {
      return;
    }

    setResults(combineWorkloadResults(validResults));
  }

  const hasValidationError = workloads.some((item) =>
    Object.values(item.errors).some(Boolean),
  );
  const recommendations = results
    ? computeCombinedRecommendations(results)
    : null;
  const optimization = results
    ? computeCombinedOptimization(results, recommendations ?? undefined)
    : null;
  const batchOptimization = results
    ? computeCombinedBatchOptimization(results, optimization ?? undefined)
    : null;
  const routingOptimization = results
    ? computeCombinedDynamicRouting(
        results,
        validSimpleRoutingPct,
        batchOptimization ?? undefined,
      )
    : null;
  const committedOptimization = results
    ? computeCombinedCommittedCapacity(
        results,
        committedCapacityEnabled,
        routingOptimization ?? undefined,
      )
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <AppHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            API Workload Cost Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Estimate individual and combined monthly spend across multiple LLM
            workloads using verified standard-tier rates.
          </p>
        </div>

        <WorkloadDescriptionSection
          mode={inputMode}
          description={descriptionText}
          extraction={extraction}
          onModeChange={setInputMode}
          onDescriptionChange={handleDescriptionChange}
          onTryExample={handleTryExample}
          onExtract={handleExtractSubmit}
        />

        <div
          id="panel-manual-input"
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
        >
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-4 lg:col-span-6"
          >
            {workloads.map((workload, index) => (
              <WorkloadForm
                key={workload.id}
                workload={workload}
                index={index}
                canRemove={workloads.length > 1}
                onUpdate={handleUpdateWorkload}
                onRemove={handleRemoveWorkload}
              />
            ))}

            <button
              type="button"
              onClick={handleAddWorkload}
              className="w-full cursor-pointer rounded-lg border border-dashed border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-50 focus:ring-2 focus:ring-[#0f2942]/20 focus:outline-none"
            >
              + Add Workload
            </button>

            <div className="rounded-lg border border-slate-200 bg-white px-6 py-4 shadow-2xs">
              {!confirmingReset ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="flex-1 cursor-pointer rounded-md bg-[#0f2942] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0a1c2e] focus:ring-2 focus:ring-[#0f2942] focus:ring-offset-2 focus:outline-none"
                  >
                    Calculate Cost
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(true)}
                    className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:outline-none"
                  >
                    Reset Workloads
                  </button>
                </div>
              ) : (
                <div
                  role="alertdialog"
                  aria-label="Confirm workload reset"
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <p className="text-xs font-medium text-slate-700">
                    Reset all workloads and clear saved browser data?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConfirmReset}
                      className="cursor-pointer rounded-md bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700 focus:ring-2 focus:ring-red-600 focus:ring-offset-2 focus:outline-none"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingReset(false)}
                      className="cursor-pointer rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 focus:outline-none"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </form>

          <div className="lg:col-span-6">
            <CostAnalysisPanel
              workloadCount={workloads.length}
              hasValidationError={hasValidationError}
              results={results}
            />
          </div>
        </div>

        <RecommendedModelsSection
          summary={recommendations}
          optimization={optimization}
          batchOptimization={batchOptimization}
          routingOptimization={routingOptimization}
          committedOptimization={committedOptimization}
        />

        <PromptCachingSection optimization={optimization} />

        <BatchProcessingSection optimization={batchOptimization} />

        <DynamicRoutingSection
          optimization={routingOptimization}
          simplePercentageInput={simpleRoutingInput}
          splitError={routingSplitError}
          onSimplePercentageChange={handleSimpleRoutingChange}
        />

        <CommittedCapacitySection
          optimization={committedOptimization}
          enabled={committedCapacityEnabled}
          onToggle={setCommittedCapacityEnabled}
        />

        <SavingsCtaSection
          optimization={committedOptimization}
          workloads={workloads}
          simpleRoutingPercentage={validSimpleRoutingPct}
          committedCapacityEnabled={committedCapacityEnabled}
        />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>TokenMeter · LLM cost analysis and optimization</span>
          <span>
            Rates sourced from official provider pricing tables · Baseline
            shows standard on-demand pricing
          </span>
        </div>
      </footer>
    </div>
  );
}
