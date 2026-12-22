import { buildDailyPuzzle, buildIntroPuzzle, generatePuzzle, type GeneratedPuzzle } from "../domain.js";
import type { GeneratedMode, Task } from "./types.js";
import type { World } from "./world.js";

/**
 * Unbounded deterministic seed sequence per mode. The first tasks keep the
 * seeds earlier builds used ("serbest-1", "senaryo-korfez-1", ...). Daily
 * tasks are not seeded: they always come from the Istanbul date.
 */
const SEED_PREFIX: Record<GeneratedMode, string> = {
  free_journey: "serbest",
  scenario: "senaryo-korfez",
};

export function seedFor(task: Extract<Task, { kind: "generated" }>): string {
  return `${SEED_PREFIX[task.mode]}-${task.seedIndex + 1}`;
}

/** Stable identity of a task, for memoising the puzzle derived from it. */
export function taskKey(task: Task): string {
  switch (task.kind) {
    case "intro":
      return "intro";
    case "campaign":
      return `campaign:${task.levelId}`;
    case "daily":
      return `daily:${task.dateKey}`;
    case "generated":
      return `generated:${task.mode}:${task.seedIndex}:${task.difficulty ?? "auto"}`;
  }
}

/** Extra seeds tried when a chosen difficulty is not met by the task's own seed. */
const DIFFICULTY_RETRIES = 6;

/** The puzzle a task stands for. Same task, same puzzle: deterministic for every player. */
export function resolvePuzzle(world: World, task: Task): GeneratedPuzzle | null {
  switch (task.kind) {
    case "campaign": {
      const level = world.levelById.get(task.levelId);
      if (!level) return null;
      return {
        challenge: level.challenge,
        templateId: level.templateId,
        difficulty: level.difficulty,
        difficultyBasis: "heuristic",
        simulatedDisruption: level.simulatedDisruption,
        quality: {
          decisionPoints: 0,
          alternativeRouteCount: 1,
          paretoTradeoffCount: 1,
          transferComplexity: level.challenge.baseline.transferCount,
          modeCount: 1,
          qualityScore: 0,
        },
        paretoFront: [],
        attemptsUsed: 1,
        fallbackUsed: false,
      };
    }
    case "intro":
      return buildIntroPuzzle(world.graph);
    // The daily task is one date-based puzzle for everyone; difficulty never overrides it.
    case "daily":
      return buildDailyPuzzle(world.graph, task.dateKey);
    case "generated": {
      const generate = (seed: string) =>
        generatePuzzle(world.graph, {
          seed,
          mode: task.mode,
          templateId: task.mode === "scenario" ? "simulated_disruption" : undefined,
          requestedDifficulty: task.difficulty,
          minEdges: 2,
        }).puzzle;
      const first = generate(seedFor(task));
      if (!task.difficulty || !first || first.difficulty === task.difficulty) return first;
      // The generator can fall back to another tier. A chosen tier is a promise (F15): try a few
      // derived seeds, always in the same order, so every player still gets the same puzzle.
      for (let retry = 1; retry <= DIFFICULTY_RETRIES; retry++) {
        const next = generate(`${seedFor(task)}~${retry}`);
        if (next?.difficulty === task.difficulty) return next;
      }
      return first;
    }
  }
}
