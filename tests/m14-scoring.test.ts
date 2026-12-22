import { describe, expect, it } from "vitest";
import { evaluateMasteryTier } from "../src/campaign/index.js";
import {
  findConstrainedSolutions,
  PLANNING_BONUS_CODE,
  routeScore,
  scorePlayerRoute,
  SCORING_VERSION,
} from "../src/challenges/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { evaluateAttempt } from "../apps/web/src/game/outcome.js";
import { resolvePuzzle } from "../apps/web/src/game/puzzle.js";
import { createInitialState, EMPTY_ATTEMPT, gameReducer } from "../apps/web/src/game/reducer.js";
import { restorePlanning } from "../apps/web/src/game/session.js";
import type { GameState, Task } from "../apps/web/src/game/types.js";
import { createWorld } from "../apps/web/src/game/world.js";

// F27, D-021: scoring 2.0.0 adds a planning bonus for finishing without undo.
const world = createWorld(buildIzmirMultiModalBundle().snapshot);
const TODAY = "2026-12-21";
const FREE: Task = { kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: undefined };
const puzzle = resolvePuzzle(world, FREE)!;
const { challenge } = puzzle;
const best = findConstrainedSolutions(world.graph, {
  ...challenge.constraints,
  startStopId: challenge.startStopId,
  targetStopId: challenge.destinationStopId,
}).solutions[0]!;
const edges = best.edges.map((e) => e.id);

const planning = (undoCount: number) =>
  scorePlayerRoute(world.graph, challenge, edges, { undoCount }).breakdown.find((i) => i.code === PLANNING_BONUS_CODE)!;

describe("planning bonus (scoring 2.0.0)", () => {
  it("is versioned apart from the ruleset that seeds puzzles", () => {
    const score = scorePlayerRoute(world.graph, challenge, edges);
    expect(SCORING_VERSION).toBe("2.0.0");
    expect(score.scoringVersion).toBe("2.0.0");
    expect(score.rulesetVersion).toBe("1.0.0");
  });

  it("gives +20 with no undo, +10 with one, 0 with more", () => {
    expect(planning(0).points).toBe(20);
    expect(planning(1).points).toBe(10);
    expect(planning(2).points).toBe(0);
    expect(planning(7).points).toBe(0);
  });

  it("separates planning from routing: the best route scores 170 planned and 150 after two undos", () => {
    const planned = scorePlayerRoute(world.graph, challenge, edges);
    const searched = scorePlayerRoute(world.graph, challenge, edges, { undoCount: 2 });
    expect(planned.totalScore).toBe(170);
    expect(searched.totalScore).toBe(150);
    expect(routeScore(planned)).toBe(150);
    expect(routeScore(searched)).toBe(150);
  });

  it("an invalid route scores 0 whatever the undo count", () => {
    const invalid = scorePlayerRoute(world.graph, challenge, edges.slice(0, 1), { undoCount: 0 });
    expect(invalid.valid).toBe(false);
    expect(invalid.totalScore).toBe(0);
    expect(invalid.breakdown.some((i) => i.code === PLANNING_BONUS_CODE)).toBe(false);
  });

  it("undo changes the score, never the mastery", () => {
    for (const undoCount of [0, 1, 2, 5]) {
      const score = scorePlayerRoute(world.graph, challenge, edges, { undoCount });
      expect(evaluateMasteryTier(score, puzzle.paretoFront, 0)).toBe(3);
    }
  });
});

describe("the game counts undos", () => {
  const planningState = (): GameState => {
    let s = gameReducer(createInitialState(TODAY), { type: "startTask", task: FREE });
    s = gameReducer(s, { type: "begin" });
    return s;
  };
  const attempt = (s: GameState) => (s.screen.name === "planning" ? s.screen.attempt : null);
  const move = (s: GameState, i: number) => gameReducer(s, { type: "move", edgeIds: [edges[i]!], announcement: "" });

  it("starts at 0 and counts each undo", () => {
    let s = move(move(planningState(), 0), 1);
    expect(attempt(s)!.undoCount).toBe(0);
    s = gameReducer(s, { type: "undo" });
    s = gameReducer(s, { type: "undo" });
    expect(attempt(s)!.undoCount).toBe(2);
    // Nothing left to undo: not counted.
    s = gameReducer(s, { type: "undo" });
    expect(attempt(s)!.undoCount).toBe(2);
  });

  it("counts a reset once, only when it clears a started route", () => {
    let s = move(move(planningState(), 0), 1);
    s = gameReducer(s, { type: "reset" });
    expect(attempt(s)!.confirmReset).toBe(true);
    expect(attempt(s)!.undoCount).toBe(0);
    s = gameReducer(s, { type: "reset" });
    expect(attempt(s)!.moves).toEqual([]);
    expect(attempt(s)!.undoCount).toBe(1);
    expect(gameReducer(s, { type: "reset" })).toBe(s);
  });

  it("scores the finished attempt with its undo count", () => {
    const moves = edges.map((id) => [id]);
    const once = evaluateAttempt(world, challenge, puzzle.paretoFront, { ...EMPTY_ATTEMPT, moves, undoCount: 1 });
    expect(once.score.totalScore).toBe(160);
    expect(once.mastery).toBe(3);
  });

  it("a reload keeps the count; a save from before scoring 2.0.0 restores as 0; a bad count is refused", () => {
    const base = { task: FREE, moves: [], hintsUsed: 0 };
    expect(restorePlanning(world, { ...base, undoCount: 3 }, TODAY)!.attempt.undoCount).toBe(3);
    expect(restorePlanning(world, base, TODAY)!.attempt.undoCount).toBe(0);
    expect(restorePlanning(world, { ...base, undoCount: -1 }, TODAY)).toBeNull();
    expect(restorePlanning(world, { ...base, undoCount: 1.5 }, TODAY)).toBeNull();
    expect(restorePlanning(world, { ...base, undoCount: "2" }, TODAY)).toBeNull();
  });
});
