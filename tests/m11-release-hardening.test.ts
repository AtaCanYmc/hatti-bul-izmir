import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildDailyPuzzle,
  buildIzmirCampaign,
  CAMPAIGN_REVISIONS,
  evaluateMasteryTier,
  getIstanbulDailyDateKey,
  parseProgressState,
} from "../src/campaign/index.js";
import {
  CHALLENGE_GENERATOR_VERSION,
  findConstrainedSolutions,
  type ConstrainedSolution,
  type ScoreResult,
} from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";

/**
 * Golden fingerprints. Campaign and daily seeds include CHALLENGE_GENERATOR_VERSION,
 * so a generator change can silently reshuffle levels under existing saved progress
 * (keyed by level id). If one of these fails, the change altered player-facing puzzles:
 * bump CAMPAIGN_VERSION / record a decision instead of updating the hash blindly.
 * The fingerprints cover puzzle identity (stops, rules, template), not ids that carry the
 * dataset version: these values were taken on dataset 2026.12.21-izmir-m5 and must hold on
 * every later dataset, because the campaign and launch dailies are pinned (D-019).
 * Campaign revision 2 (D-020) replaced nine levels; the other 21 keep their revision-1 fingerprint.
 */
const GOLDEN = {
  generatorVersion: "3.0.0",
  campaign: "46cf260b4b6646eb",
  campaignUnrevised: "482f1bf0e4e5506f",
  daily_2026_12_21: "8b5a21f8ac48eb57",
};

function sha(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

function makeScore(totalScore: number, totalCost: number, transferCount: number): ScoreResult {
  return {
    valid: true,
    totalScore,
    rulesetVersion: "1.0.0",
    scoringVersion: "2.0.0",
    datasetVersion: "test",
    challengeId: "test",
    seed: "s",
    breakdown: [],
    validation: {
      valid: true,
      errors: [],
      stopIds: [],
      edges: [],
      totalCost,
      transferCount,
      usedModes: ["metro"],
      hasCycle: false,
    },
  };
}

const front = (...pts: Array<[number, number]>): ConstrainedSolution[] =>
  pts.map(([totalCost, transferCount]) => ({ stopIds: [], edges: [], totalCost, transferCount, usedModes: ["metro"] }));

describe("M11 release hardening: determinism, solvability, Pareto, storage", () => {
  const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);
  const campaign = buildIzmirCampaign(graph);
  const levels = campaign.chapters.flatMap((c) => c.levels);

  it("keeps the campaign definition byte-stable for the current generator version", () => {
    expect(CHALLENGE_GENERATOR_VERSION).toBe(GOLDEN.generatorVersion);
    const fingerprint = levels.map((l) => ({
      id: l.id,
      start: l.challenge.startStopId,
      dest: l.challenge.destinationStopId,
      template: l.templateId,
      constraints: l.challenge.constraints,
      disruption: l.simulatedDisruption ?? null,
    }));
    expect(sha(fingerprint)).toBe(GOLDEN.campaign);
    const revised = new Set(Object.values(CAMPAIGN_REVISIONS).flat());
    expect(sha(fingerprint.filter((f) => !revised.has(f.id)))).toBe(GOLDEN.campaignUnrevised);
  });

  it("solves 100% of campaign levels with at least one constrained solution", () => {
    expect(levels).toHaveLength(30);
    const unsolved = levels.filter(
      (l) =>
        findConstrainedSolutions(
          graph,
          { ...l.challenge.constraints, startStopId: l.challenge.startStopId, targetStopId: l.challenge.destinationStopId },
          { maxSolutions: 1, maxExpansions: 5000 },
        ).solutions.length === 0,
    );
    expect(unsolved.map((l) => l.id)).toEqual([]);
  });

  it("reproduces daily identity per Europe/Istanbul date and isolates neighbouring days", () => {
    const a = buildDailyPuzzle(graph, "2026-12-21");
    const b = buildDailyPuzzle(buildTransportGraph(buildIzmirMultiModalBundle().snapshot), "2026-12-21");
    const next = buildDailyPuzzle(graph, "2026-12-22");
    expect(a).not.toBeNull();
    expect(a).toEqual(b);
    expect(next?.challenge.id).not.toBe(a?.challenge.id);
    expect(sha({ s: a!.challenge.startStopId, d: a!.challenge.destinationStopId, c: a!.challenge.constraints })).toBe(
      GOLDEN.daily_2026_12_21,
    );
    // 20:59:59Z and 21:00:00Z straddle Istanbul (UTC+3) midnight.
    expect(getIstanbulDailyDateKey(new Date("2026-12-21T20:59:59Z"))).toBe("2026-12-21");
    expect(getIstanbulDailyDateKey(new Date("2026-12-21T21:00:00Z"))).toBe("2026-12-22");
  });

  it("applies Pareto dominance strictly: ties are optimal, one-sided dominance is not", () => {
    const f = front([300, 2], [420, 0]);
    // Exact tie with a front member is non-dominated.
    expect(evaluateMasteryTier(makeScore(100, 300, 2), f)).toBe(3);
    // Same transfers, 1s slower: dominated, low score, but within 25% budget -> 2.
    expect(evaluateMasteryTier(makeScore(100, 301, 2), f)).toBe(2);
    // Same cost, one more transfer: dominated and over transfer budget of every option -> 1.
    expect(evaluateMasteryTier(makeScore(100, 420, 3), f)).toBe(1);
    // Strictly better than the front (stale front) is non-dominated.
    expect(evaluateMasteryTier(makeScore(100, 200, 0), f)).toBe(3);
    // Empty front never claims Pareto optimality.
    expect(evaluateMasteryTier(makeScore(100, 1, 0), [])).toBe(1);
  });

  it("recovers from invalid stored progress shapes without throwing", () => {
    for (const raw of ["{", "null", "[]", "42", '"x"', '{"schemaVersion":99,"campaignLevels":"bad"}', '{"campaignLevels":{"konak-1":{"bestScore":"NaN"}}}']) {
      const { state } = parseProgressState(raw);
      expect(state.campaignLevels).toEqual({});
    }
  });
});
