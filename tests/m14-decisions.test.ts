import { describe, expect, it } from "vitest";
import {
  buildDailyPuzzle,
  buildIzmirCampaign,
  CAMPAIGN_REVISION,
  CAMPAIGN_REVISIONS,
  createEmptyProgressState,
  isCampaignLevelUnlocked,
  parseProgressState,
} from "../src/campaign/index.js";
import {
  CHALLENGE_GENERATOR_VERSION,
  countChoicePoints,
  generatePuzzle,
  MIN_CHOICE_POINTS,
  solveChallenge,
  type Challenge,
} from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { difficultyChoices, resolvePuzzle } from "../apps/web/src/game/puzzle.js";
import { createInitialState, gameReducer } from "../apps/web/src/game/reducer.js";
import { restorePlanning } from "../apps/web/src/game/session.js";
import { createWorld } from "../apps/web/src/game/world.js";

const bundle = buildIzmirMultiModalBundle();
const graph = buildTransportGraph(bundle.snapshot);
const choicesOf = (c: Challenge) => countChoicePoints(graph, c, solveChallenge(graph, c).reference!.edges);
const nameOf = (id: string) => graph.nodes.get(id)!.stop.name;

describe("M14 phase 6: every generated puzzle has real choices (F02, D-020)", () => {
  it("reports a nonnegative attempt count when the last-resort pass is needed", () => {
    // bench-18 with 24 attempts needs the last-resort pass on this dataset.
    const r = generatePuzzle(graph, { seed: "bench-18", maxAttempts: 24 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.puzzle.attemptsUsed).toBeGreaterThan(0);
      expect(r.puzzle.attemptsUsed).toBeLessThanOrEqual(3 * 24);
    }
  });

  it("is generator 3.0.0", () => {
    expect(CHALLENGE_GENERATOR_VERSION).toBe("3.0.0");
    expect(MIN_CHOICE_POINTS).toBe(2);
  });

  it.each([
    ["daily", { mode: "daily", minEdges: 3, maxEdges: 14 }],
    ["free journey", { mode: "free_journey", minEdges: 2 }],
    ["disruption", { mode: "scenario", templateId: "simulated_disruption", minEdges: 2 }],
  ] as const)("gives %s at least two choice points on 200 seeds, with no failures", (_, options) => {
    for (let i = 0; i < 200; i++) {
      const p = generatePuzzle(graph, { ...options, seed: `phase6-${i}` }).puzzle;
      expect(p).not.toBeNull();
      expect(p!.quality.choicePoints).toBeGreaterThanOrEqual(MIN_CHOICE_POINTS);
      expect(choicesOf(p!.challenge)).toBe(p!.quality.choicePoints);
    }
  });

  it("applies from 2026-12-23; today's and earlier pinned dailies stay", () => {
    for (let day = 23; day <= 31; day++) {
      expect(choicesOf(buildDailyPuzzle(graph, `2026-12-${day}`)!.challenge)).toBeGreaterThanOrEqual(2);
    }
    expect(buildDailyPuzzle(graph, "2026-12-22")!.challenge.seed).toBe("daily-2026-12-22");
  });
});

describe("M14 phase 6: campaign revision 2 (F02, F16)", () => {
  const levels = buildIzmirCampaign(graph).chapters.flatMap((c) => c.levels);
  const byId = new Map(levels.map((l) => [l.id, l]));

  it("replaces the nine levels that had fewer than two choices, and every level now has two or more", () => {
    expect(CAMPAIGN_REVISION).toBe(2);
    expect(CAMPAIGN_REVISIONS[2]).toHaveLength(9);
    for (const level of levels) expect(choicesOf(level.challenge), level.id).toBeGreaterThanOrEqual(2);
  });

  it("teaches what the early Konak titles say", () => {
    const ref = (id: string) => solveChallenge(graph, byId.get(id)!.challenge).reference!;
    // İlk Hat: one line, no transfer.
    expect(ref("konak-1").transferCount).toBe(0);
    // Kısa aktarma denemesi: a transfer.
    expect(ref("konak-2").transferCount).toBe(1);
    // Aktarma sınırına dikkat: the limit rules out the unconstrained best route.
    const k3 = byId.get("konak-3")!.challenge;
    const free = solveChallenge(graph, { ...k3, constraints: {} }).reference!;
    expect(free.transferCount).toBeGreaterThan(k3.constraints.maxTransfers!);
    for (const id of ["konak-1", "konak-2", "konak-3"]) {
      const c = byId.get(id)!.challenge;
      for (const stop of [c.startStopId, c.destinationStopId]) {
        const s = graph.nodes.get(stop)!.stop;
        expect(s.lat > 38.39 && s.lat < 38.45 && s.lon > 27.07 && s.lon < 27.16, `${id} ${nameOf(stop)}`).toBe(true);
      }
    }
  });
});

describe("M14 phase 6: saved progress on replaced levels", () => {
  const revised = CAMPAIGN_REVISIONS[2]!;
  const legacy = JSON.stringify({
    schemaVersion: 2,
    campaignLevels: {
      "konak-1": { completed: true, bestScore: 148, bestMastery: 3, attempts: 2 },
      "konak-4": { completed: true, bestScore: 131, bestMastery: 2, attempts: 1 },
    },
  });

  it("keeps completed (so unlocks stay) but clears score and mastery of replaced levels once", () => {
    const { state } = parseProgressState(legacy);
    expect(revised).toContain("konak-1");
    expect(state.campaignRevision).toBe(2);
    expect(state.campaignLevels["konak-1"]).toEqual({ completed: true, bestScore: 0, bestMastery: 0, attempts: 2 });
    expect(state.campaignLevels["konak-4"]).toEqual({ completed: true, bestScore: 131, bestMastery: 2, attempts: 1 });
    const ids = buildIzmirCampaign(graph).chapters.flatMap((c) => c.levels).map((l) => l.id);
    expect(isCampaignLevelUnlocked(state, ids, "konak-2")).toBe(true);
    // A new best on the replaced level after migration is kept on the next load.
    const replayed = { ...state, campaignLevels: { ...state.campaignLevels, "konak-1": { completed: true, bestScore: 140, bestMastery: 2 as const, attempts: 3 } } };
    expect(parseProgressState(JSON.stringify(replayed)).state.campaignLevels["konak-1"]!.bestScore).toBe(140);
  });

  it("loads a corrupt revision as revision 1, quickly, and resets the replaced levels", () => {
    for (const campaignRevision of [-100000000000000000000, -1, 0, 2.5, 1e21, "2"]) {
      const raw = JSON.stringify({ ...JSON.parse(legacy), campaignRevision });
      const started = Date.now();
      const { state } = parseProgressState(raw);
      expect(Date.now() - started).toBeLessThan(1000);
      expect(state.campaignRevision).toBe(2);
      expect(state.campaignLevels["konak-1"]!.bestScore).toBe(0);
    }
  });

  it("never resets again once a save is at the current revision", () => {
    const { state } = parseProgressState(JSON.stringify({ ...JSON.parse(legacy), campaignRevision: 2 }));
    expect(state.campaignLevels["konak-1"]!.bestScore).toBe(148);
  });

  it("starts new players at the current revision", () => {
    expect(createEmptyProgressState().campaignRevision).toBe(2);
  });
});

describe("M14 phase 6: Disruption offers only Karışık and Zor", () => {
  const world = createWorld(bundle.snapshot);
  const TODAY = "2026-12-22";

  it("offers Karışık and Zor for Disruption and all four for Free Journey", () => {
    expect(difficultyChoices("scenario")).toEqual([undefined, "hard"]);
    expect(difficultyChoices("free_journey")).toEqual([undefined, "easy", "medium", "hard"]);
  });

  it("ignores easy or medium in Disruption and never restores them", () => {
    let s = gameReducer(createInitialState(TODAY), { type: "startTask", task: { kind: "generated", mode: "scenario", seedIndex: 0, difficulty: undefined } });
    expect(gameReducer(s, { type: "setDifficulty", difficulty: "easy" })).toBe(s);
    expect(gameReducer(s, { type: "setDifficulty", difficulty: "medium" })).toBe(s);
    s = gameReducer(s, { type: "setDifficulty", difficulty: "hard" });
    expect(s.screen.name === "briefing" && s.screen.task.kind === "generated" && s.screen.task.difficulty).toBe("hard");
    for (const difficulty of ["easy", "medium"]) {
      const raw = JSON.stringify({ task: { kind: "generated", mode: "scenario", seedIndex: 0, difficulty }, moves: [], hintsUsed: 0 });
      expect(restorePlanning(world, raw, TODAY)).toBeNull();
    }
  });

  it("always closes a stop and meets a chosen tier in Disruption", () => {
    for (const difficulty of [undefined, "hard"] as const) {
      for (let i = 0; i < 12; i++) {
        const p = resolvePuzzle(world, { kind: "generated", mode: "scenario", seedIndex: i, difficulty })!;
        expect(p.simulatedDisruption).toBe(true);
        if (difficulty) expect(p.difficulty).toBe(difficulty);
      }
    }
  });
});
