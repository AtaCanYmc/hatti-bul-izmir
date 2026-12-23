import {
  evaluateMasteryTier,
  explainMasteryTr,
  explainParetoTradeoffTr,
  recordCampaignAttempt,
  recordDailyAttempt,
  recordJourneyCompletion,
  scorePlayerRoute,
  type Challenge,
  type ConstrainedSolution,
  type PlayerProgressState,
} from "../domain.js";
import type { Attempt, Outcome, Task } from "./types.js";
import type { World } from "./world.js";

/** Scores a finished attempt and explains the verdict. Pure. */
export function evaluateAttempt(
  world: World,
  challenge: Challenge,
  paretoFront: readonly ConstrainedSolution[],
  attempt: Attempt,
): Outcome {
  const score = scorePlayerRoute(world.graph, challenge, attempt.moves.flat(), { undoCount: attempt.undoCount });
  const mastery = evaluateMasteryTier(score, paretoFront, attempt.hintsUsed);
  return {
    score,
    mastery,
    tradeoffNote: explainParetoTradeoffTr(score, paretoFront),
    masteryReason: explainMasteryTr(mastery, score, paretoFront, attempt.hintsUsed),
  };
}

/**
 * Progress after one completion. The intro and generated tasks are practice
 * for progress purposes and leave it unchanged (same object returned).
 */
export function applyCompletion(
  progress: PlayerProgressState,
  task: Task,
  outcome: Outcome,
  simulatedDisruption: boolean,
): PlayerProgressState {
  const { score, mastery } = outcome;
  const ctx = {
    valid: score.valid,
    score: score.totalScore,
    mastery,
    visitedStops: score.validation.stopIds,
    usedModes: score.validation.usedModes,
    transferCount: score.validation.transferCount,
    simulatedDisruption,
  };
  switch (task.kind) {
    case "campaign":
      return recordCampaignAttempt(progress, task.levelId, score.valid, score.totalScore, mastery, ctx);
    case "daily":
      return recordDailyAttempt(progress, task.dateKey, score.valid, score.totalScore, mastery, ctx);
    // Free Journey and Disruption count toward the journal and achievements (D-018).
    case "generated":
      return recordJourneyCompletion(progress, ctx);
    // The intro tour is a tutorial and records nothing. Story journeys record nothing until STORY-06
    // settles how they count (D-030).
    case "intro":
    case "story":
      return progress;
  }
}
