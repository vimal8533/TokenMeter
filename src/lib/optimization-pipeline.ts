import {
  computeCombinedBatchOptimization,
  type CombinedBatchOptimizationSummary,
} from "@/lib/batch-processing";
import type { CombinedResults } from "@/lib/calculator";
import {
  computeCombinedCommittedCapacity,
  type CombinedCommittedCapacitySummary,
} from "@/lib/committed-capacity";
import {
  computeCombinedDynamicRouting,
  type CombinedDynamicRoutingSummary,
} from "@/lib/dynamic-routing";
import {
  computeCombinedOptimization,
  type CombinedOptimizationSummary,
} from "@/lib/prompt-caching";
import {
  computeCombinedRecommendations,
  type CombinedRecommendationsSummary,
} from "@/lib/recommendations";

export interface OptimizationPipelineResult {
  recommendations: CombinedRecommendationsSummary;
  cachingOptimization: CombinedOptimizationSummary;
  batchOptimization: CombinedBatchOptimizationSummary;
  routingOptimization: CombinedDynamicRoutingSummary;
  committedOptimization: CombinedCommittedCapacitySummary;
}

/**
 * Runs all five sequential deterministic optimization stages on demand
 * so calculator initialization does not eagerly bundle or execute them.
 */
export function computeOptimizationPipeline(
  results: CombinedResults,
  simpleRoutingPercentage: number,
  committedCapacityEnabled: boolean,
): OptimizationPipelineResult {
  const recommendations = computeCombinedRecommendations(results);
  const cachingOptimization = computeCombinedOptimization(
    results,
    recommendations,
  );
  const batchOptimization = computeCombinedBatchOptimization(
    results,
    cachingOptimization,
  );
  const routingOptimization = computeCombinedDynamicRouting(
    results,
    simpleRoutingPercentage,
    batchOptimization,
  );
  const committedOptimization = computeCombinedCommittedCapacity(
    results,
    committedCapacityEnabled,
    routingOptimization,
  );

  return {
    recommendations,
    cachingOptimization,
    batchOptimization,
    routingOptimization,
    committedOptimization,
  };
}
