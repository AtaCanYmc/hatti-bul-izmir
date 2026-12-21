import type { TransportGraph } from "../graph/index.js";
import { validatePlayerRoute } from "../routing/index.js";
import {
  RULESET_VERSION,
  type Challenge,
  type ScoreBreakdownItem,
  type ScoreResult,
} from "./types.js";

/**
 * Evaluates a player's submitted route against a Challenge and produces a transparent score breakdown.
 * Hard constraint failures always yield valid=false and totalScore=0.
 */
export function scorePlayerRoute(
  graph: TransportGraph,
  challenge: Challenge,
  edgeIds: readonly string[],
): ScoreResult {
  const validation = validatePlayerRoute(graph, edgeIds, {
    ...challenge.constraints,
    startStopId: challenge.startStopId,
    targetStopId: challenge.destinationStopId,
  });

  if (!validation.valid) {
    return {
      valid: false,
      totalScore: 0,
      rulesetVersion: RULESET_VERSION,
      datasetVersion: challenge.datasetVersion,
      challengeId: challenge.id,
      seed: challenge.seed,
      breakdown: [
        {
          code: "HARD_CONSTRAINT_FAILED",
          label: "Invalid route",
          points: 0,
          explanation: validation.errors.map((e) => e.message).join("; "),
        },
      ],
      validation,
    };
  }

  const breakdown: ScoreBreakdownItem[] = [
    {
      code: "COMPLETION_BASE",
      label: "Valid completion",
      points: 100,
      explanation: "Completed a valid route from start to destination",
    },
  ];

  const baselineCost = challenge.baseline.totalCost;
  let efficiencyPoints = 0;
  let efficiencyExplanation = "Route cost exceeded 125% of baseline";
  if (validation.totalCost <= baselineCost) {
    efficiencyPoints = 30;
    efficiencyExplanation = "Matched or beat baseline route cost";
  } else if (validation.totalCost <= baselineCost * 1.25) {
    efficiencyPoints = 15;
    efficiencyExplanation = "Within 125% of baseline route cost";
  }
  breakdown.push({
    code: "EFFICIENCY_BONUS",
    label: "Route efficiency",
    points: efficiencyPoints,
    explanation: efficiencyExplanation,
  });

  const baselineTransfers = challenge.baseline.transferCount;
  let transferPoints = 0;
  let transferExplanation = "More than 1 extra transfer compared to baseline";
  if (validation.transferCount <= baselineTransfers) {
    transferPoints = 20;
    transferExplanation = "Matched or beat baseline transfer count";
  } else if (validation.transferCount === baselineTransfers + 1) {
    transferPoints = 10;
    transferExplanation = "1 extra transfer compared to baseline";
  }
  breakdown.push({
    code: "TRANSFER_BONUS",
    label: "Transfer efficiency",
    points: transferPoints,
    explanation: transferExplanation,
  });

  if (validation.hasCycle) {
    breakdown.push({
      code: "CYCLE_PENALTY",
      label: "Repeated stop penalty",
      points: -15,
      explanation: "Route revisited one or more stops",
    });
  }

  const rawTotal = breakdown.reduce((sum, item) => sum + item.points, 0);
  const totalScore = Math.max(0, rawTotal);

  return {
    valid: true,
    totalScore,
    rulesetVersion: RULESET_VERSION,
    datasetVersion: challenge.datasetVersion,
    challengeId: challenge.id,
    seed: challenge.seed,
    breakdown,
    validation,
  };
}
