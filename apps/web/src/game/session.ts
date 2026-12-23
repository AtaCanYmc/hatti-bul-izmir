import type { DifficultyTier } from "../domain.js";
import { difficultyChoices, resolvePuzzle } from "./puzzle.js";
import { isCurrentStory } from "./story.js";
import type { Attempt, GeneratedMode, HintLevel, Screen, Task } from "./types.js";
import type { World } from "./world.js";

/** What survives a reload mid-route (F11): the task and the moves so far. Hints and undos count too. */
export interface PlaySession {
  task: Task;
  moves: string[][];
  hintsUsed: HintLevel;
  undoCount: number;
}

const DIFFICULTIES = new Set(["easy", "medium", "hard"]);
const STORY_SEED = /^[\w~-]{1,64}$/;
const GENERATED_MODES = new Set(["free_journey", "scenario"]);

function parseTask(raw: unknown): Task | null {
  if (!raw || typeof raw !== "object") return null;
  const t = raw as Record<string, unknown>;
  switch (t.kind) {
    case "intro":
      return { kind: "intro" };
    case "campaign":
      return typeof t.levelId === "string" ? { kind: "campaign", levelId: t.levelId } : null;
    case "daily":
      return typeof t.dateKey === "string" ? { kind: "daily", dateKey: t.dateKey } : null;
    case "generated":
      if (typeof t.mode !== "string" || !GENERATED_MODES.has(t.mode)) return null;
      if (!Number.isInteger(t.seedIndex) || (t.seedIndex as number) < 0) return null;
      if (t.difficulty !== undefined && !DIFFICULTIES.has(t.difficulty as string)) return null;
      if (!difficultyChoices(t.mode as GeneratedMode).includes(t.difficulty as DifficultyTier | undefined)) return null;
      return {
        kind: "generated",
        mode: t.mode as Extract<Task, { kind: "generated" }>["mode"],
        seedIndex: t.seedIndex as number,
        difficulty: t.difficulty as Extract<Task, { kind: "generated" }>["difficulty"],
      };
    case "story":
      if (typeof t.seed !== "string" || !STORY_SEED.test(t.seed) || typeof t.identity !== "string") return null;
      return { kind: "story", seed: t.seed, identity: t.identity };
    default:
      return null;
  }
}

/**
 * Turns a saved session back into a planning screen, or null when it cannot
 * be trusted: unknown shape, a task that no longer resolves, a daily task from
 * another day, a story this build would tell differently, or moves that do not
 * chain from the start along real edges.
 */
export function restorePlanning(world: World, raw: unknown, todayKey: string): Extract<Screen, { name: "planning" }> | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  const task = parseTask(s.task);
  if (!task || (task.kind === "daily" && task.dateKey !== todayKey)) return null;
  // Any difference would be another journey under the same moves.
  if (task.kind === "story" && !isCurrentStory(world, task)) return null;
  const hints = s.hintsUsed;
  if (hints !== 0 && hints !== 1 && hints !== 2 && hints !== 3) return null;
  // Saved before scoring 2.0.0: no count, so no undo is known. A malformed count is not trusted.
  const undos = s.undoCount ?? 0;
  if (!Number.isInteger(undos) || (undos as number) < 0) return null;
  // No moves yet (or undone back to the start) is still a session: the task and hints used must survive.
  if (!Array.isArray(s.moves)) return null;
  const puzzle = resolvePuzzle(world, task);
  if (!puzzle) return null;
  let at = puzzle.challenge.startStopId;
  const moves: string[][] = [];
  for (const move of s.moves) {
    if (!Array.isArray(move) || move.length === 0) return null;
    for (const id of move) {
      const edge = typeof id === "string" ? world.edgeById.get(id) : undefined;
      if (!edge || edge.from !== at) return null;
      at = edge.to;
    }
    moves.push(move as string[]);
  }
  const attempt: Attempt = { moves, hintsUsed: hints, undoCount: undos as number, hintText: null, confirmReset: false };
  return { name: "planning", task, attempt };
}

export interface RestoredSession {
  screen: Extract<Screen, { name: "planning" }> | null;
  /** An unfinished story was saved but cannot be trusted: the player is told instead of losing it silently. */
  storyLost: boolean;
}

export function restoreSession(world: World, raw: unknown, todayKey: string): RestoredSession {
  const screen = restorePlanning(world, raw, todayKey);
  const kind = (raw as { task?: { kind?: unknown } | null } | null)?.task?.kind;
  return { screen, storyLost: screen === null && kind === "story" };
}

/** The part of a planning screen worth saving. */
export function toPlaySession(screen: Extract<Screen, { name: "planning" }>): PlaySession {
  return {
    task: screen.task,
    moves: screen.attempt.moves.map((m) => [...m]),
    hintsUsed: screen.attempt.hintsUsed,
    undoCount: screen.attempt.undoCount,
  };
}
