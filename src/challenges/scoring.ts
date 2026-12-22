import type { TransportGraph } from "../graph/index.js";
import { validatePlayerRoute } from "../routing/index.js";
import {
  RULESET_VERSION,
  SCORING_VERSION,
  type Challenge,
  type ScoreBreakdownItem,
  type ScoreResult,
} from "./types.js";

/** How the player got to the route: each undo, and each reset of a started route, counts once. */
export interface PlayContext {
  undoCount: number;
}

/** Breakdown code of the planning bonus; everything else in the breakdown scores the route itself. */
export const PLANNING_BONUS_CODE = "PLANNING_BONUS";

/**
 * Evaluates a player's submitted route against a Challenge and produces a transparent score breakdown.
 * Hard constraint failures always yield valid=false and totalScore=0. Without a play context the route
 * counts as planned without undo, as for a route built by code.
 */
export function scorePlayerRoute(
  graph: TransportGraph,
  challenge: Challenge,
  edgeIds: readonly string[],
  play: PlayContext = { undoCount: 0 },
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
      scoringVersion: SCORING_VERSION,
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

  const undoCount = Math.max(0, Math.floor(play.undoCount));
  breakdown.push({
    code: PLANNING_BONUS_CODE,
    label: "Planning",
    points: undoCount === 0 ? 20 : undoCount === 1 ? 10 : 0,
    explanation: undoCount === 0 ? "Finished without undo" : `${undoCount} undo${undoCount === 1 ? "" : "s"} before finishing`,
  });

  const rawTotal = breakdown.reduce((sum, item) => sum + item.points, 0);
  const totalScore = Math.max(0, rawTotal);

  return {
    valid: true,
    totalScore,
    rulesetVersion: RULESET_VERSION,
    scoringVersion: SCORING_VERSION,
    datasetVersion: challenge.datasetVersion,
    challengeId: challenge.id,
    seed: challenge.seed,
    breakdown,
    validation,
  };
}

/**
 * The score of the route alone, without the planning bonus: what mastery thresholds compare, so the
 * same route earns the same mastery however it was found (D-021).
 */
export function routeScore(score: ScoreResult): number {
  if (!score.valid) return 0;
  const planning = score.breakdown.find((item) => item.code === PLANNING_BONUS_CODE)?.points ?? 0;
  return Math.max(0, score.totalScore - planning);
}
