import { describe, expect, it } from "vitest";
import { buildDailyPuzzle, parseProgressState } from "../src/campaign/index.js";
import { solveChallenge } from "../src/challenges/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { applyCompletion, evaluateAttempt } from "../apps/web/src/game/outcome.js";
import { resolvePuzzle, seedFor, taskKey } from "../apps/web/src/game/puzzle.js";
import { createInitialState, EMPTY_ATTEMPT, gameReducer } from "../apps/web/src/game/reducer.js";
import { selectDisplayedEdgeIds, selectNextLevel, selectRoute, selectTaskLabel } from "../apps/web/src/game/selectors.js";
import type { Attempt, Task } from "../apps/web/src/game/types.js";
import { createWorld } from "../apps/web/src/game/world.js";

const world = createWorld(buildIzmirMultiModalBundle().snapshot);
const DAILY: Task = { kind: "daily", dateKey: "2026-12-21" };

describe("web puzzles are derived from the task", () => {
  it("the daily task is the date puzzle everyone gets", () => {
    expect(resolvePuzzle(world, DAILY)?.challenge).toEqual(buildDailyPuzzle(world.graph, "2026-12-21")?.challenge);
  });

  it("generated tasks keep their historical seeds and stay deterministic", () => {
    const task: Task = { kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: undefined };
    expect(seedFor(task)).toBe("serbest-1");
    expect(seedFor({ kind: "generated", mode: "scenario", seedIndex: 4, difficulty: undefined })).toBe("senaryo-korfez-5");
    expect(resolvePuzzle(world, task)?.challenge).toEqual(resolvePuzzle(world, { ...task })?.challenge);
  });

  it("campaign tasks are the pinned level definitions", () => {
    const level = world.levels[0]!;
    const puzzle = resolvePuzzle(world, { kind: "campaign", levelId: level.id });
    expect(puzzle?.challenge).toBe(level.challenge);
    expect(resolvePuzzle(world, { kind: "campaign", levelId: "does-not-exist" })).toBeNull();
    expect(selectNextLevel(world, { kind: "campaign", levelId: level.id })).toBe(world.levels[1]);
    expect(selectNextLevel(world, { kind: "campaign", levelId: world.levels.at(-1)!.id })).toBeUndefined();
  });

  it("task keys separate every puzzle-changing field", () => {
    const keys = [
      taskKey({ kind: "intro" }),
      taskKey(DAILY),
      taskKey({ kind: "daily", dateKey: "2026-12-22" }),
      taskKey({ kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: undefined }),
      taskKey({ kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: "hard" }),
      taskKey({ kind: "generated", mode: "scenario", seedIndex: 0, difficulty: undefined }),
    ];
    expect(new Set(keys).size).toBe(keys.length);
    expect(selectTaskLabel(world, DAILY)).toBe("2026-12-21");
  });
});

describe("web route selector on the real İzmir graph", () => {
  const puzzle = resolvePuzzle(world, DAILY)!;
  const { challenge } = puzzle;
  const reference = solveChallenge(world.graph, challenge).reference!;
  const referenceIds = reference.edges.map((e) => e.id);

  it("an empty route stands at the start with choices", () => {
    const route = selectRoute(world, challenge, []);
    expect(route.currentStopId).toBe(challenge.startStopId);
    expect(route.cost).toBe(0);
    expect(route.lastRouteId).toBeNull();
    expect(route.moveOptions.length).toBeGreaterThan(0);
    expect(route.atDestination).toBe(false);
  });

  it("following the reference route reaches the destination with its cost and transfers", () => {
    const route = selectRoute(world, challenge, [referenceIds]);
    expect(route.atDestination).toBe(true);
    expect(route.cost).toBe(reference.totalCost);
    expect(route.transfers).toBe(reference.transferCount);
    expect(route.routeStopIds).toHaveLength(referenceIds.length + 1);
  });

  it("each move option ends where the next route starts", () => {
    const option = selectRoute(world, challenge, []).moveOptions[0]!;
    const after = selectRoute(world, challenge, [option.edges.map((e) => e.id)]);
    expect(after.currentStopId).toBe(option.edges.at(-1)!.to);
    expect(after.selectedEdges).toHaveLength(option.edges.length);
  });

  it("the reference route scores as a valid run; the intro records nothing, Free Journey only journal stats (D-018)", () => {
    const attempt: Attempt = { ...EMPTY_ATTEMPT, moves: [referenceIds] };
    const outcome = evaluateAttempt(world, challenge, solveChallenge(world.graph, challenge).paretoFront, attempt);
    expect(outcome.score.valid).toBe(true);
    expect(outcome.masteryReason).not.toBe("");

    const fresh = parseProgressState(null).state;
    const daily = applyCompletion(fresh, DAILY, outcome, false);
    expect(daily.dailyHistory["2026-12-21"]?.completed).toBe(true);
    expect(applyCompletion(fresh, { kind: "intro" }, outcome, false)).toBe(fresh);
    const free = applyCompletion(
      fresh,
      { kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: undefined },
      outcome,
      false,
    );
    expect(free.totalCompletedMissions).toBe(1);
    expect(free.dailyHistory).toEqual({});
    expect(free.campaignLevels).toEqual({});
  });

  it("the map shows the replay prefix while replaying and the whole route otherwise", () => {
    let s = gameReducer(createInitialState("2026-12-21"), { type: "startTask", task: DAILY });
    s = gameReducer(s, { type: "begin" });
    expect(selectDisplayedEdgeIds(s.screen)).toEqual([]);
    s = gameReducer(s, { type: "move", edgeIds: referenceIds, announcement: "" });
    s = gameReducer(s, {
      type: "complete",
      outcome: evaluateAttempt(world, challenge, [], { ...EMPTY_ATTEMPT, moves: [referenceIds] }),
    });
    expect(selectDisplayedEdgeIds(s.screen)).toEqual(referenceIds);
    s = gameReducer(gameReducer(s, { type: "replayStart" }), { type: "replayTick" });
    expect(selectDisplayedEdgeIds(s.screen)).toEqual(referenceIds.slice(0, 1));
    expect(selectDisplayedEdgeIds(gameReducer(s, { type: "goHome" }).screen)).toEqual([]);
  });
});
