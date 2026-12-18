"use client";

import dynamic from "next/dynamic";
import {
  startTransition,
  useCallback,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { CostAnalysisPanel } from "@/components/calculator/CostAnalysisPanel";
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
import { ResultsDashboardSkeleton, SaveShareSkeleton } from "@/components/ui/LoadingStates";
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
import { DEFAULT_SIMPLE_ROUTING_PERCENTAGE } from "@/lib/constants";
import type { computeOptimizationPipeline } from "@/lib/optimization-pipeline";
import {
  commitWorkloads,
  getNextWorkloadId,
  getServerWorkloadsSnapshot,
  getWorkloadsSnapshot,
  subscribeWorkloads,
} from "@/lib/storage";

const loadOptimizationResultsView = () =>
  import("@/components/calculator/OptimizationResultsView").then(
    (mod) => mod.OptimizationResultsView,
  );

const loadSaveShareReportView = () =>
  import("@/components/calculator/SaveShareReportView").then(
    (mod) => mod.SaveShareReportView,
  );

const loadOptimizationPipeline = () => import("@/lib/optimization-pipeline");

const OptimizationResultsView = dynamic(loadOptimizationResultsView, {
  loading: () => <ResultsDashboardSkeleton />,
});

const SaveShareReportView = dynamic(loadSaveShareReportView, {
  loading: () => <SaveShareSkeleton />,
});

const INITIAL_EXTRACTION_STATE: WorkloadExtractionState = {
  status: "idle",
  errorMessage: "",
  extractedCount: 0,
  hasMissingFields: false,
};

function scrollTopSmooth() {
  if (typeof window !== "undefined") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
}

interface CalculatorWorkspaceProps {
  footer?: ReactNode;
}

/**
 * Interactive multi-step TokenMeter workspace connecting:
 * - Screen 2: AI Cost Calculator (Configure workloads & Gemini extraction)
 * - Screen 3: Optimization Results Dashboard (lazy-loaded)
 * - Screen 4: Save & Share Report (lazy-loaded)
 */
export function CalculatorWorkspace({ footer }: CalculatorWorkspaceProps) {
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
  const [pipelineFn, setPipelineFn] = useState<
    typeof computeOptimizationPipeline | null
  >(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const calculationPendingRef = useRef(false);
  const [simpleRoutingInput, setSimpleRoutingInput] = useState(
    String(DEFAULT_SIMPLE_ROUTING_PERCENTAGE),
  );
  const [validSimpleRoutingPct, setValidSimpleRoutingPct] = useState(
    DEFAULT_SIMPLE_ROUTING_PERCENTAGE,
  );
  const [routingSplitError, setRoutingSplitError] = useState("");
  const [committedCapacityEnabled, setCommittedCapacityEnabled] =
    useState(false);

  const preloadResultsBundle = useCallback(() => {
    void loadOptimizationPipeline();
    void loadOptimizationResultsView();
  }, []);

  const handleTryExample = useCallback(() => {
    setDescriptionText(EXAMPLE_WORKLOAD_DESCRIPTION);
    setExtraction((prev) =>
      prev.status === "error" ? INITIAL_EXTRACTION_STATE : prev,
    );
  }, []);

  const handleDescriptionChange = useCallback((value: string) => {
    setDescriptionText(value);
    setExtraction((prev) =>
      prev.status === "error" ? INITIAL_EXTRACTION_STATE : prev,
    );
  }, []);

  const handleExtractSubmit = useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmed = descriptionText.trim();
      if (!trimmed) {
        setExtraction({
          status: "error",
          errorMessage:
            "Please enter a workload description before extracting.",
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
    },
    [descriptionText],
  );

  const handleAddWorkload = useCallback(() => {
    setConfirmingClearAll(false);
    commitWorkloads((prev) => [
      ...prev,
      createDefaultWorkload(String(getNextWorkloadId(prev))),
    ]);
  }, []);

  const handleRemoveWorkload = useCallback((id: string) => {
    setConfirmingClearAll(false);
    setResults(null);
    commitWorkloads((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleUpdateWorkload = useCallback(
    (
      id: string,
      updates: Partial<Omit<WorkloadInput, "id" | "errors">>,
      clearErrorKey?: keyof WorkloadErrors,
      reviewedFieldKeys?: WorkloadFieldKey[],
    ) => {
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
    },
    [],
  );

  const handleSimpleRoutingChange = useCallback((value: string) => {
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
  }, []);

  const handleConfirmClearAll = useCallback(() => {
    commitWorkloads(() => []);
    setResults(null);
    setConfirmingClearAll(false);
    setExtraction(INITIAL_EXTRACTION_STATE);
    setSimpleRoutingInput(String(DEFAULT_SIMPLE_ROUTING_PERCENTAGE));
    setValidSimpleRoutingPct(DEFAULT_SIMPLE_ROUTING_PERCENTAGE);
    setRoutingSplitError("");
    setCommittedCapacityEnabled(false);
    setStep("calculator");
  }, []);

  const runCalculationAndOpenResults = useCallback(async () => {
    if (workloads.length === 0 || calculationPendingRef.current) {
      return;
    }
    setConfirmingClearAll(false);

    const evaluated = workloads.map((workload, index) =>
      validateAndCalculateWorkload(workload, index),
    );

    commitWorkloads((prev) =>
      prev.map((item, index) => ({
        ...item,
        errors: evaluated[index]?.errors ?? item.errors,
      })),
    );

    const validResults = evaluated
      .map((entry) => entry.result)
      .filter((item): item is WorkloadResult => item !== null);

    if (validResults.length !== workloads.length) {
      return;
    }

    const combined = combineWorkloadResults(validResults);

    if (pipelineFn) {
      startTransition(() => {
        setResults(combined);
        setStep("results");
      });
      scrollTopSmooth();
      return;
    }

    calculationPendingRef.current = true;
    setIsCalculating(true);
    try {
      void loadOptimizationResultsView();
      const mod = await loadOptimizationPipeline();
      startTransition(() => {
        setPipelineFn(() => mod.computeOptimizationPipeline);
        setResults(combined);
        setStep("results");
      });
      scrollTopSmooth();
    } finally {
      calculationPendingRef.current = false;
      setIsCalculating(false);
    }
  }, [workloads, pipelineFn]);

  const handleSelectStep = useCallback(
    (nextStep: AppWorkspaceStep) => {
      if (nextStep === "calculator") {
        setStep("calculator");
        scrollTopSmooth();
        return;
      }
      if (results) {
        startTransition(() => {
          setStep(nextStep);
        });
        scrollTopSmooth();
      }
    },
    [results],
  );

  const handleEditWorkloads = useCallback(
    () => handleSelectStep("calculator"),
    [handleSelectStep],
  );

  const handleOpenSaveStep = useCallback(
    () => handleSelectStep("save"),
    [handleSelectStep],
  );

  const handleBackToResults = useCallback(
    () => handleSelectStep("results"),
    [handleSelectStep],
  );

  const evaluatedWorkloads = useMemo(
    () => workloads.map((w, idx) => validateAndCalculateWorkload(w, idx)),
    [workloads],
  );

  const hasValidationError = useMemo(
    () => workloads.some((item) => Object.values(item.errors).some(Boolean)),
    [workloads],
  );

  const canCalculateNow = useMemo(
    () =>
      workloads.length > 0 &&
      !hasValidationError &&
      evaluatedWorkloads.every((entry) => entry.result !== null),
    [workloads.length, hasValidationError, evaluatedWorkloads],
  );

  const optimizationSummary = useMemo(() => {
    if (!results || !pipelineFn) {
      return null;
    }
    return pipelineFn(results, validSimpleRoutingPct, committedCapacityEnabled);
  }, [results, pipelineFn, validSimpleRoutingPct, committedCapacityEnabled]);

  const activeStep: AppWorkspaceStep =
    step !== "calculator" && !results ? "calculator" : step;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <AppNavbar
        currentStep={activeStep}
        hasResults={Boolean(results)}
        canCalculate={canCalculateNow}
        isCalculating={isCalculating}
        onSelectStep={handleSelectStep}
        onCalculateClick={runCalculationAndOpenResults}
        onPreloadResults={preloadResultsBundle}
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
                          liveEvaluation={evaluatedWorkloads[index]}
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
                  evaluatedWorkloads={evaluatedWorkloads}
                  hasValidationError={hasValidationError}
                  onCalculateClick={runCalculationAndOpenResults}
                  onPreloadResults={preloadResultsBundle}
                  isCalculating={isCalculating}
                />
              </div>
            </div>
          </div>
        )}

        {activeStep === "results" && results && optimizationSummary && (
          <OptimizationResultsView
            workloads={workloads}
            results={results}
            recommendations={optimizationSummary.recommendations}
            cachingOptimization={optimizationSummary.cachingOptimization}
            batchOptimization={optimizationSummary.batchOptimization}
            routingOptimization={optimizationSummary.routingOptimization}
            committedOptimization={optimizationSummary.committedOptimization}
            simpleRoutingInput={simpleRoutingInput}
            validSimpleRoutingPct={validSimpleRoutingPct}
            routingSplitError={routingSplitError}
            committedCapacityEnabled={committedCapacityEnabled}
            onSimpleRoutingChange={handleSimpleRoutingChange}
            onCommittedCapacityToggle={setCommittedCapacityEnabled}
            onEditWorkloads={handleEditWorkloads}
            onSaveShareClick={handleOpenSaveStep}
          />
        )}

        {activeStep === "save" && optimizationSummary && (
          <SaveShareReportView
            workloads={workloads}
            optimization={optimizationSummary.committedOptimization}
            simpleRoutingPercentage={validSimpleRoutingPct}
            committedCapacityEnabled={committedCapacityEnabled}
            onBackToResults={handleBackToResults}
          />
        )}
      </main>

      {footer}
    </div>
  );
}
