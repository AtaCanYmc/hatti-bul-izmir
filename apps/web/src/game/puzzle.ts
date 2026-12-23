import { buildDailyPuzzle, buildIntroPuzzle, generatePuzzle, type DifficultyTier, type GeneratedPuzzle } from "../domain.js";
import { resolveStory } from "./story.js";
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

/**
 * Difficulties a player can choose per mode (undefined is "Karışık"). A closed stop alone puts a
 * task near "hard", and with at least two real choices almost every Disruption task is hard, so
 * Disruption offers only Karışık and Zor: a chosen tier is always met (D-020).
 */
export function difficultyChoices(mode: GeneratedMode): readonly (DifficultyTier | undefined)[] {
  return mode === "scenario" ? [undefined, "hard"] : [undefined, "easy", "medium", "hard"];
}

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
    case "story":
      return `story:${task.seed}`;
  }
}

/** Extra seeds tried when a task's own seed does not give a puzzle that fits it. */
const DIFFICULTY_RETRIES = 6;

/** Each generated task differs from this many tasks before it in the same mode and difficulty. */
const DISTINCT_WINDOW = 7;

type GeneratedTask = Extract<Task, { kind: "generated" }>;

const generatedCache = new WeakMap<World, Map<string, GeneratedPuzzle | null>>();

const tripOf = (p: GeneratedPuzzle) => `${p.challenge.startStopId}|${p.challenge.destinationStopId}`;

/**
 * A generated task's puzzle. The generator can fall back to a plain trip or another tier, and
 * different seeds can land on the same trip, so candidates are tried in a fixed order (the task's
 * seed, then derived seeds) and the first that fits wins: the chosen tier (F15), a closure for
 * Disruption, and a trip none of the previous tasks used. Deterministic for every player.
 */
function resolveGenerated(world: World, task: GeneratedTask): GeneratedPuzzle | null {
  let cache = generatedCache.get(world);
  if (!cache) generatedCache.set(world, (cache = new Map()));
  const key = taskKey(task);
  if (cache.has(key)) return cache.get(key)!;

  const recent = new Set<string>();
  for (let j = Math.max(0, task.seedIndex - DISTINCT_WINDOW); j < task.seedIndex; j++) {
    const earlier = resolveGenerated(world, { ...task, seedIndex: j });
    if (earlier) recent.add(tripOf(earlier));
  }
  const fits = (p: GeneratedPuzzle) =>
    (!task.difficulty || p.difficulty === task.difficulty) &&
    (task.mode !== "scenario" || p.simulatedDisruption) &&
    !recent.has(tripOf(p));

  let first: GeneratedPuzzle | null = null;
  let chosen: GeneratedPuzzle | null = null;
  for (let retry = 0; retry <= DIFFICULTY_RETRIES && !chosen; retry++) {
    const candidate = generatePuzzle(world.graph, {
      seed: retry === 0 ? seedFor(task) : `${seedFor(task)}~${retry}`,
      mode: task.mode,
      templateId: task.mode === "scenario" ? "simulated_disruption" : undefined,
      requestedDifficulty: task.difficulty,
      minEdges: 2,
    }).puzzle;
    first ??= candidate;
    if (candidate && fits(candidate)) chosen = candidate;
  }
  const result = chosen ?? first;
  cache.set(key, result);
  return result;
}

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
          choicePoints: 0,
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
    case "generated":
      return resolveGenerated(world, task);
    case "story":
      return resolveStory(world, task.seed)?.puzzle ?? null;
  }
}
