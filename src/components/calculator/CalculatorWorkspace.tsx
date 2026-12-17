"use client";

import { useState, useSyncExternalStore } from "react";
import { CostAnalysisPanel } from "@/components/calculator/CostAnalysisPanel";
import { OptimizationResultsView } from "@/components/calculator/OptimizationResultsView";
import { SaveShareReportView } from "@/components/calculator/SaveShareReportView";
import {
  EXAMPLE_WORKLOAD_DESCRIPTION,
  WorkloadDescriptionSection,
  type InputMode,
  type WorkloadExtractionState,
} from "@/components/calculator/WorkloadDescriptionSection";
import { WorkloadForm } from "@/components/calculator/WorkloadForm";
import {
  AppNavbar,
  type AppWorkspaceStep,
} from "@/components/ui/AppNavbar";
import { CalculatorIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";
import { SiteFooter } from "@/components/ui/SiteFooter";
import { computeCombinedBatchOptimization } from "@/lib/batch-processing";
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
  subscribeWorkloads,
} from "@/lib/storage";

const INITIAL_EXTRACTION_STATE: WorkloadExtractionState = {
  status: "idle",
  errorMessage: "",
  extractedCount: 0,
  hasMissingFields: false,
};

/**
 * Interactive multi-step TokenMeter workspace connecting:
 * - Screen 2: AI Cost Calculator (Configure workloads & Gemini extraction)
 * - Screen 3: Optimization Results Dashboard
 * - Screen 4: Save & Share Report
 */
export function CalculatorWorkspace() {
  const workloads = useSyncExternalStore(
    subscribeWorkloads,
    getWorkloadsSnapshot,
    getServerWorkloadsSnapshot,
  );

  const [step, setStep] = useState<AppWorkspaceStep>("calculator");
  const [inputMode, setInputMode] = useState<InputMode>("describe");
  const [descriptionText, setDescriptionText] = useState("");
  const [extraction, setExtraction] = useState<WorkloadExtractionState>(
    INITIAL_EXTRACTION_STATE,
  );
  const [confirmingClearAll, setConfirmingClearAll] = useState(false);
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

  function scrollTopSmooth() {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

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

    setConfirmingClearAll(false);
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
            "Unable to extract workloads right now. You can continue configuring manually below.",
          extractedCount: 0,
          hasMissingFields: false,
        });
        return;
      }

      if (payload.workloads.length === 0) {
        setExtraction({
          status: "error",
          errorMessage:
            "No workloads could be identified. Add more detail or configure manually below.",
          extractedCount: 0,
          hasMissingFields: false,
        });
        return;
      }

      const extracted = payload.workloads.map((item, idx) => ({
        ...item,
        name: item.name ?? `Workload ${idx + 1}`,
      }));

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
          "Network error while contacting the extraction service. You can continue manually below.",
        extractedCount: 0,
        hasMissingFields: false,
      });
    }
  }

  function handleAddWorkload() {
    setConfirmingClearAll(false);
    commitWorkloads((prev) => [
      ...prev,
      createDefaultWorkload(String(getNextWorkloadId(prev))),
    ]);
  }

  function handleRemoveWorkload(id: string) {
    setConfirmingClearAll(false);
    setResults(null);
    commitWorkloads((prev) => prev.filter((item) => item.id !== id));
  }

  function handleUpdateWorkload(
    id: string,
    updates: Partial<Omit<WorkloadInput, "id" | "errors">>,
    clearErrorKey?: keyof WorkloadErrors,
    reviewedFieldKeys?: WorkloadFieldKey[],
  ) {
    setResults(null);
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

  function handleConfirmClearAll() {
    commitWorkloads(() => []);
    setResults(null);
    setConfirmingClearAll(false);
    setExtraction(INITIAL_EXTRACTION_STATE);
    setSimpleRoutingInput(String(DEFAULT_SIMPLE_ROUTING_PERCENTAGE));
    setValidSimpleRoutingPct(DEFAULT_SIMPLE_ROUTING_PERCENTAGE);
    setRoutingSplitError("");
    setCommittedCapacityEnabled(false);
    setStep("calculator");
  }

  function runCalculationAndOpenResults() {
    if (workloads.length === 0) {
      return;
    }
    setConfirmingClearAll(false);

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
    setStep("results");
    scrollTopSmooth();
  }

  function handleSelectStep(nextStep: AppWorkspaceStep) {
    if (nextStep === "calculator") {
      setStep("calculator");
      scrollTopSmooth();
      return;
    }
    if (results) {
      setStep(nextStep);
      scrollTopSmooth();
    }
  }

  const hasValidationError = workloads.some((item) =>
    Object.values(item.errors).some(Boolean),
  );
  const canCalculateNow =
    workloads.length > 0 &&
    !hasValidationError &&
    workloads.every(
      (w, idx) => validateAndCalculateWorkload(w, idx).result !== null,
    );

  const recommendations = results
    ? computeCombinedRecommendations(results)
    : null;
  const cachingOptimization = results
    ? computeCombinedOptimization(results, recommendations ?? undefined)
    : null;
  const batchOptimization = results
    ? computeCombinedBatchOptimization(
        results,
        cachingOptimization ?? undefined,
      )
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

  const activeStep: AppWorkspaceStep =
    step !== "calculator" && !results ? "calculator" : step;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <AppNavbar
        currentStep={activeStep}
        hasResults={Boolean(results)}
        canCalculate={canCalculateNow}
        onSelectStep={handleSelectStep}
        onCalculateClick={runCalculationAndOpenResults}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeStep === "calculator" && (
          <div className="space-y-6">
            {/* Screen 2 Page Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A]">
                  AI Cost Calculator
                </h1>
                <p className="mt-1 text-sm text-[#64748B]">
                  Configure one or more workloads using plain-English extraction
                  or manual token volume estimates.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {workloads.length > 0 && !confirmingClearAll && (
                  <button
                    type="button"
                    onClick={() => setConfirmingClearAll(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#64748B] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-[#DC2626] focus-visible:outline-2 focus-visible:outline-[#DC2626] sm:text-sm"
                  >
                    <TrashIcon className="h-3.5 w-3.5" />
                    <span>Clear All</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAddWorkload}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] transition-colors hover:bg-[#1E293B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F172A] sm:text-sm"
                >
                  <PlusIcon className="h-3.5 w-3.5" />
                  <span>Add Workload</span>
                </button>
              </div>
            </div>

            {confirmingClearAll && (
              <div
                role="alertdialog"
                aria-label="Confirm clear all workloads"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5"
              >
                <p className="text-xs font-medium text-[#0F172A]">
                  Remove all {workloads.length} workloads and clear saved
                  browser data?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmClearAll}
                    className="cursor-pointer rounded-lg bg-[#DC2626] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Confirm Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingClearAll(false)}
                    className="cursor-pointer rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* 8-Column Configuration Area */}
              <div className="space-y-5 lg:col-span-8">
                <WorkloadDescriptionSection
                  mode={inputMode}
                  description={descriptionText}
                  extraction={extraction}
                  onModeChange={setInputMode}
                  onDescriptionChange={handleDescriptionChange}
                  onTryExample={handleTryExample}
                  onExtract={handleExtractSubmit}
                />

                <div id="panel-manual-input" className="space-y-4">
                  {workloads.length === 0 ? (
                    <section
                      aria-label="Empty workloads state"
                      className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
                    >
                      <span
                        aria-hidden="true"
                        className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
                      >
                        <CalculatorIcon className="h-5 w-5" />
                      </span>
                      <h2 className="mt-4 text-base font-semibold text-[#0F172A]">
                        No workloads configured
                      </h2>
                      <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-[#64748B]">
                        Add your first LLM workload manually or describe your
                        AI traffic above to estimate baseline spend and savings.
                      </p>
                      <button
                        type="button"
                        onClick={handleAddWorkload}
                        className="mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B]"
                      >
                        <PlusIcon className="h-4 w-4" />
                        <span>Add First Workload</span>
                      </button>
                    </section>
                  ) : (
                    <>
                      {workloads.map((workload, index) => (
                        <WorkloadForm
                          key={workload.id}
                          workload={workload}
                          index={index}
                          onUpdate={handleUpdateWorkload}
                          onRemove={handleRemoveWorkload}
                        />
                      ))}

                      <button
                        type="button"
                        onClick={handleAddWorkload}
                        className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm font-medium text-[#0F172A] transition-colors hover:border-[#0F172A]/40 hover:bg-[#F8FAFC] focus-visible:outline-2 focus-visible:outline-[#0F172A]"
                      >
                        <PlusIcon className="h-4 w-4" />
                        <span>Add Another Workload</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* 4-Column Sticky Baseline Summary */}
              <div className="lg:col-span-4">
                <CostAnalysisPanel
                  workloads={workloads}
                  hasValidationError={hasValidationError}
                  onCalculateClick={runCalculationAndOpenResults}
                />
              </div>
            </div>
          </div>
        )}

        {activeStep === "results" &&
          results &&
          recommendations &&
          cachingOptimization &&
          batchOptimization &&
          routingOptimization &&
          committedOptimization && (
            <OptimizationResultsView
              workloads={workloads}
              results={results}
              recommendations={recommendations}
              cachingOptimization={cachingOptimization}
              batchOptimization={batchOptimization}
              routingOptimization={routingOptimization}
              committedOptimization={committedOptimization}
              simpleRoutingInput={simpleRoutingInput}
              validSimpleRoutingPct={validSimpleRoutingPct}
              routingSplitError={routingSplitError}
              committedCapacityEnabled={committedCapacityEnabled}
              onSimpleRoutingChange={handleSimpleRoutingChange}
              onCommittedCapacityToggle={setCommittedCapacityEnabled}
              onEditWorkloads={() => handleSelectStep("calculator")}
              onSaveShareClick={() => handleSelectStep("save")}
            />
          )}

        {activeStep === "save" && committedOptimization && (
          <SaveShareReportView
            workloads={workloads}
            optimization={committedOptimization}
            simpleRoutingPercentage={validSimpleRoutingPct}
            committedCapacityEnabled={committedCapacityEnabled}
            onBackToResults={() => handleSelectStep("results")}
          />
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
