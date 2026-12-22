import { describe, expect, it } from "vitest";
import { createEmptyProgressState } from "../src/campaign/index.js";
import { findConstrainedSolutions } from "../src/challenges/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { applyCompletion } from "../apps/web/src/game/outcome.js";
import { resolvePuzzle } from "../apps/web/src/game/puzzle.js";
import { createInitialState, gameReducer } from "../apps/web/src/game/reducer.js";
import { restorePlanning, toPlaySession } from "../apps/web/src/game/session.js";
import type { GameState, Outcome, Task } from "../apps/web/src/game/types.js";
import { createWorld } from "../apps/web/src/game/world.js";

const world = createWorld(buildIzmirMultiModalBundle().snapshot);
const TODAY = "2026-12-21";
const FREE: Task = { kind: "generated", mode: "free_journey", seedIndex: 0, difficulty: undefined };
const DISRUPTION: Task = { kind: "generated", mode: "scenario", seedIndex: 0, difficulty: undefined };

const outcome = (valid: boolean): Outcome =>
  ({
    mastery: valid ? 2 : 0,
    tradeoffNote: "",
    masteryReason: "",
    score: {
      valid,
      totalScore: valid ? 120 : 0,
      validation: { stopIds: ["a", "b", "c"], usedModes: ["ferry", "metro"], transferCount: 1 },
    },
  }) as unknown as Outcome;

describe("journal counts (M14 phase 4, D-018)", () => {
  const empty = createEmptyProgressState();

  it("a Free Journey win counts toward missions, stops, modes and İlk Yolculuk", () => {
    const next = applyCompletion(empty, FREE, outcome(true), false);
    expect(next.totalCompletedMissions).toBe(1);
    expect(next.visitedStopIds).toEqual(["a", "b", "c"]);
    expect(next.modeUsageCounts.ferry).toBe(1);
    expect(next.unlockedAchievements).toContain("first_journey");
    expect(next.campaignLevels).toEqual({});
    expect(next.dailyHistory).toEqual({});
  });

  it("a Disruption win unlocks Kesinti Çözücü", () => {
    const next = applyCompletion(empty, DISRUPTION, outcome(true), true);
    expect(next.completedDisruptions).toBe(1);
    expect(next.unlockedAchievements).toContain("disruption_solver");
  });

  it("the intro tour and invalid routes record nothing", () => {
    expect(applyCompletion(empty, { kind: "intro" }, outcome(true), false)).toBe(empty);
    expect(applyCompletion(empty, FREE, outcome(false), false)).toBe(empty);
  });
});

describe("route kept across reload (M14 phase 4)", () => {
  const puzzle = resolvePuzzle(world, FREE)!;
  const c = puzzle.challenge;
  const path = findConstrainedSolutions(world.graph, {
    ...c.constraints,
    startStopId: c.startStopId,
    targetStopId: c.destinationStopId,
  }).solutions[0]!.edges.map((e) => e.id);
  const saved = { task: FREE, moves: [path.slice(0, 1), path.slice(1, 2)], hintsUsed: 1, undoCount: 2 };

  it("restores the task, the moves and the hints used", () => {
    const screen = restorePlanning(world, JSON.parse(JSON.stringify(saved)), TODAY)!;
    expect(screen).toMatchObject({ name: "planning", task: FREE });
    expect(screen.attempt.moves).toEqual(saved.moves);
    expect(screen.attempt.hintsUsed).toBe(1);
    expect(screen.attempt.undoCount).toBe(2);
    expect(toPlaySession(screen)).toEqual(saved);
  });

  it("restores a session with no moves yet, so hints used before the first move survive", () => {
    const screen = restorePlanning(world, { task: FREE, moves: [], hintsUsed: 2 }, TODAY)!;
    expect(screen.attempt.moves).toEqual([]);
    expect(screen.attempt.hintsUsed).toBe(2);
  });

  it("refuses anything it cannot trust", () => {
    const bad = [
      null,
      "x",
      { ...saved, task: { kind: "campaign", levelId: "nope" } },
      { ...saved, task: { kind: "generated", mode: "daily", seedIndex: 0 } },
      { ...saved, task: { kind: "daily", dateKey: "2026-12-20" } },
      { ...saved, hintsUsed: 4 },
      { ...saved, moves: [[]] }, // an empty move
      { ...saved, moves: [["no-such-edge"]] },
      { ...saved, moves: [path.slice(1, 2)] }, // does not start at the start stop
    ];
    for (const raw of bad) expect(restorePlanning(world, raw, TODAY)).toBeNull();
  });
});

describe("refused input (M14 phase 4)", () => {
  const planning = (): GameState =>
    [{ type: "startTask", task: FREE }, { type: "begin" }].reduce(
      (s, a) => gameReducer(s, a as Parameters<typeof gameReducer>[1]),
      createInitialState(TODAY),
    );

  it("shows a note, announces it, and a move or a newer note replaces it", () => {
    let s = gameReducer(planning(), { type: "refuse", text: "9 numaralı seçenek yok." });
    expect(s.notice).toEqual({ id: 1, text: "9 numaralı seçenek yok." });
    expect(s.announcement).toBe("9 numaralı seçenek yok.");
    s = gameReducer(s, { type: "refuse", text: "Henüz hedef durağa ulaşmadınız." });
    expect(gameReducer(s, { type: "clearNotice", id: 1 }).notice?.id).toBe(2);
    expect(gameReducer(s, { type: "clearNotice", id: 2 }).notice).toBeNull();
    expect(gameReducer(s, { type: "move", edgeIds: ["e"], announcement: "" }).notice).toBeNull();
  });

  it("is ignored outside planning", () => {
    const home = createInitialState(TODAY);
    expect(gameReducer(home, { type: "refuse", text: "x" })).toBe(home);
  });
});

describe("chosen difficulty is the difficulty you get (M14 phase 4, F15)", () => {
  // Seeds where the generator used to fall back to another tier.
  const cases = [
    ["free_journey", 2, "medium"],
    ["scenario", 2, "hard"],
    ["scenario", 3, "hard"],
  ] as const;
  // Disruption offers only Karışık and Zor since D-020.

  it.each(cases)("%s #%i %s", (mode, seedIndex, difficulty) => {
    const task: Task = { kind: "generated", mode, seedIndex, difficulty };
    const first = resolvePuzzle(world, task)!;
    expect(first.difficulty).toBe(difficulty);
    // Deterministic: the same task gives every player the same puzzle.
    expect(resolvePuzzle(world, task)!.challenge.id).toBe(first.challenge.id);
  });
});
