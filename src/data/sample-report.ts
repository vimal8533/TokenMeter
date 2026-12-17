import {
  EMPTY_ERRORS,
  combineWorkloadResults,
  validateAndCalculateWorkload,
  type WorkloadInput,
  type WorkloadResult,
} from "@/lib/calculator";
import { computeCombinedBatchOptimization } from "@/lib/batch-processing";
import { computeCombinedCommittedCapacity } from "@/lib/committed-capacity";
import { computeCombinedDynamicRouting } from "@/lib/dynamic-routing";
import { computeCombinedOptimization } from "@/lib/prompt-caching";
import type { PublicSavingsReport } from "@/lib/public-reports";
import { computeCombinedRecommendations } from "@/lib/recommendations";

export interface SampleWorkloadRow {
  name: string;
  taskType: string;
  currentProvider: string;
  currentModel: string;
  recommendedModel: string;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  strategyLabel: string;
}

export interface SampleDemoPreview {
  workloads: SampleWorkloadRow[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  strategyContributions: {
    modelSwitchingMonthly: number;
    promptCachingMonthly: number;
    batchProcessingMonthly: number;
    dynamicRoutingMonthly: number;
    committedCapacityMonthly: number;
  };
  publicReport: PublicSavingsReport;
}

const DEMO_WORKLOAD_SPECS: Array<{ name: string; input: WorkloadInput }> = [
  {
    name: "Customer Support Triage",
    input: {
      id: "demo-1",
      name: "Customer Support Triage",
      provider: "OpenAI",
      model: "gpt-6.3-astra",
      monthlyRequests: "100000",
      inputTokens: "1500",
      outputTokens: "500",
      taskType: "Chat",
      qualityRequirement: "Good enough is fine",
      repeatedPrefixPercentage: "45",
      batchEligiblePercentage: "0",
      errors: { ...EMPTY_ERRORS },
    },
  },
  {
    name: "Invoice & Contract Extraction",
    input: {
      id: "demo-2",
      name: "Invoice & Contract Extraction",
      provider: "Anthropic",
      model: "claude-sonnet-5-5",
      monthlyRequests: "60000",
      inputTokens: "2400",
      outputTokens: "350",
      taskType: "Classification / Extraction",
      qualityRequirement: "Cheapest that works",
      repeatedPrefixPercentage: "60",
      batchEligiblePercentage: "80",
      errors: { ...EMPTY_ERRORS },
    },
  },
  {
    name: "Engineering Code Assistant",
    input: {
      id: "demo-3",
      name: "Engineering Code Assistant",
      provider: "Google Gemini",
      model: "gemini-4-carbon",
      monthlyRequests: "25000",
      inputTokens: "3000",
      outputTokens: "900",
      taskType: "Code Generation",
      qualityRequirement: "Must stay frontier",
      repeatedPrefixPercentage: "40",
      batchEligiblePercentage: "0",
      errors: { ...EMPTY_ERRORS },
    },
  },
];

let cachedDemoPreview: SampleDemoPreview | null = null;

/**
 * Deterministically computes the illustrative 3-workload demo dataset using
 * TokenMeter's live pricing catalog and 5-strategy engine.
 */
export function getSampleDemoPreview(): SampleDemoPreview {
  if (cachedDemoPreview) {
    return cachedDemoPreview;
  }

  const evaluated = DEMO_WORKLOAD_SPECS.map((spec, idx) =>
    validateAndCalculateWorkload(spec.input, idx).result,
  ).filter((r): r is WorkloadResult => r !== null);

  const combined = combineWorkloadResults(evaluated);
  const recommendations = computeCombinedRecommendations(combined);
  const caching = computeCombinedOptimization(combined, recommendations);
  const batch = computeCombinedBatchOptimization(combined, caching);
  const routing = computeCombinedDynamicRouting(combined, 70, batch);
  const committed = computeCombinedCommittedCapacity(combined, false, routing);

  const workloads: SampleWorkloadRow[] = evaluated.map((w, idx) => {
    const rec = recommendations.workloads[idx];
    const r = routing.workloads[idx];
    const c = committed.workloads[idx];
    const currentCost = w.costs?.monthlyCost ?? 0;
    const optimizedCost = c.estimatedCostAfterCommitment ?? currentCost;
    const recommendedName = rec.recommendedAlternative
      ? `${rec.recommendedAlternative.provider} ${rec.recommendedAlternative.modelDisplayName}`
      : `${w.provider} ${w.modelDisplayName}`;

    return {
      name: DEMO_WORKLOAD_SPECS[idx].name,
      taskType: w.taskType,
      currentProvider: w.provider,
      currentModel: w.modelDisplayName,
      recommendedModel: recommendedName,
      currentMonthlyCost: currentCost,
      optimizedMonthlyCost: optimizedCost,
      monthlySavings: Math.max(0, currentCost - optimizedCost),
      strategyLabel:
        r.selectedStrategy === "dynamic-routing"
          ? "Dynamic Routing"
          : r.selectedStrategy === "full-model-switching"
            ? "Model Switching"
            : "Retained Model",
    };
  });

  const publicReport: PublicSavingsReport = {
    shareId: "sample-demo",
    createdAt: "2026-12-17T00:00:00.000Z",
    summary: {
      currentMonthlyCost: committed.baselineMonthlyCost,
      optimizedMonthlyCost: committed.finalOptimizedMonthlyCost,
      monthlySavings: committed.totalMonthlySavings,
      annualSavings: committed.totalAnnualSavings,
      savingsPercentage: committed.totalSavingsPercentage,
    },
    settings: {
      simpleRoutingPercentage: routing.simplePercentage,
      complexRoutingPercentage: routing.complexPercentage,
      committedCapacityEnabled: false,
    },
    strategyContributions: {
      modelSwitchingMonthly: committed.modelSwitchingMonthlySavings,
      dynamicRoutingMonthly: committed.dynamicRoutingMonthlySavings,
      promptCachingMonthly: committed.promptCachingMonthlySavings,
      batchProcessingMonthly: committed.batchMonthlySavings,
      committedCapacityMonthly: committed.committedCapacityMonthlySavings,
    },
    workloads: evaluated.map((w, idx) => {
      const rec = recommendations.workloads[idx];
      const r = routing.workloads[idx];
      const c = committed.workloads[idx];
      return {
        index: idx,
        name: DEMO_WORKLOAD_SPECS[idx].name,
        provider: w.provider,
        modelId: w.modelId,
        modelDisplayName: w.modelDisplayName,
        monthlyRequests: w.monthlyRequests,
        inputTokens: w.inputTokens,
        outputTokens: w.outputTokens,
        taskType: w.taskType,
        qualityRequirement: w.qualityRequirement,
        repeatedPrefixPercentage: w.repeatedPrefixPercentage,
        batchEligiblePercentage: w.batchEligiblePercentage,
        baselineMonthlyCost: w.costs?.monthlyCost ?? null,
        finalOptimizedMonthlyCost: c.estimatedCostAfterCommitment,
        selectedStrategy: r.selectedStrategy,
        recommendedModelDisplayName:
          rec.recommendedAlternative?.modelDisplayName ?? null,
        recommendedProvider: rec.recommendedAlternative?.provider ?? null,
        recommendedQualityTier:
          rec.recommendedAlternative?.taskQualityTier ??
          rec.currentTaskQualityTier ??
          null,
        recommendationExplanation:
          r.selectedStrategy === "dynamic-routing"
            ? r.selectionReason
            : rec.recommendedAlternative?.reason ??
              rec.noAlternativeReason ??
              null,
        commitmentDecision: c.decisionStatus,
      };
    }),
  };

  cachedDemoPreview = {
    workloads,
    currentMonthlyCost: committed.baselineMonthlyCost,
    optimizedMonthlyCost: committed.finalOptimizedMonthlyCost,
    monthlySavings: committed.totalMonthlySavings,
    annualSavings: committed.totalAnnualSavings,
    savingsPercentage: committed.totalSavingsPercentage,
    strategyContributions: publicReport.strategyContributions,
    publicReport,
  };

  return cachedDemoPreview;
}
