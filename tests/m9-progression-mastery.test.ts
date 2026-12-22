import { describe, expect, it } from "vitest";
import {
  ACHIEVEMENTS,
  buildIzmirCampaign,
  computeDailyStreak,
  createEmptyProgressState,
  evaluateMasteryTier,
  evaluateUnlockedAchievements,
  explainParetoTradeoffTr,
  getProgressiveHint,
  parseProgressState,
  recordCampaignAttempt,
  recordDailyAttempt,
} from "../src/campaign/index.js";
import type { ConstrainedSolution, ScoreResult } from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";

function makeScore(valid: boolean, totalScore: number, totalCost: number, transferCount: number): ScoreResult {
  return {
    valid,
    totalScore,
    rulesetVersion: "1.0.0",
    scoringVersion: "2.0.0",
    datasetVersion: "2026.12.21-izmir-m5",
    challengeId: "test",
    seed: "s1",
    breakdown: [],
    validation: {
      valid,
      errors: [],
      stopIds: ["a", "b"],
      edges: [],
      totalCost,
      transferCount,
      usedModes: ["metro"],
      hasCycle: false,
    },
  };
}

describe("M9 progression, 3-tier mastery, achievements, and v2 storage migration", () => {
  const bundle = buildIzmirMultiModalBundle();
  const graph = buildTransportGraph(bundle.snapshot);

  it("evaluates 3-tier mastery across multiple equally valid Pareto strategies and caps on hints", () => {
    const paretoFront: ConstrainedSolution[] = [
      { stopIds: ["a", "b"], edges: [], totalCost: 300, transferCount: 2, usedModes: ["metro", "tram"] },
      { stopIds: ["a", "b"], edges: [], totalCost: 420, transferCount: 0, usedModes: ["metro"] },
    ];

    // Invalid -> 0
    expect(evaluateMasteryTier(makeScore(false, 0, 300, 0), paretoFront, 0)).toBe(0);
    // Fastest Pareto -> 3
    expect(evaluateMasteryTier(makeScore(true, 135, 300, 2), paretoFront, 0)).toBe(3);
    // Fewest-transfers Pareto (slower but non-dominated) -> 3
    expect(evaluateMasteryTier(makeScore(true, 120, 420, 0), paretoFront, 0)).toBe(3);
    // Hints used caps mastery at 2
    expect(evaluateMasteryTier(makeScore(true, 150, 300, 2), paretoFront, 1)).toBe(2);
    // Valid but dominated & low score -> 1
    expect(evaluateMasteryTier(makeScore(true, 100, 900, 3), paretoFront, 0)).toBe(1);

    const note = explainParetoTradeoffTr(makeScore(true, 120, 420, 0), paretoFront);
    expect(note).toContain("En az aktarmalı");
  });

  it("provides progressive spoiler-safe hints (levels 1..3)", () => {
    const campaign = buildIzmirCampaign(graph);
    const level = campaign.chapters[0]!.levels[0]!;
    const h1 = getProgressiveHint(graph, level.challenge, level.challenge.startStopId, 1);
    const h2 = getProgressiveHint(graph, level.challenge, level.challenge.startStopId, 2);
    const h3 = getProgressiveHint(graph, level.challenge, level.challenge.startStopId, 3);
    expect(h1).toContain("İpucu 1:");
    expect(h2).toContain("İpucu 2:");
    expect(h3).toContain("İpucu 3:");
  });

  it("migrates v1 M8 progress safely to v2 and preserves campaign & daily records", () => {
    const v1Json = JSON.stringify({
      schemaVersion: 1,
      campaignLevels: {
        // karsiyaka-1 kept its puzzle in campaign revision 2 (D-020), so its record survives as is.
        "karsiyaka-1": { completed: true, bestScore: 145, attempts: 2 },
      },
      dailyHistory: {
        "2026-12-20": { completed: true, bestScore: 150, attempts: 1 },
        "2026-12-21": { completed: true, bestScore: 140, attempts: 1 },
      },
    });

    const parsed = parseProgressState(v1Json);
    expect(parsed.recoveredFromCorruption).toBe(false);
    expect(parsed.migratedFromV1).toBe(true);
    expect(parsed.state.schemaVersion).toBe(2);
    expect(parsed.state.campaignLevels["karsiyaka-1"]?.bestScore).toBe(145);
    expect(parsed.state.campaignLevels["karsiyaka-1"]?.bestMastery).toBe(1);
    expect(parsed.state.dailyStreak.current).toBe(2);
    expect(parsed.state.dailyStreak.best).toBe(2);
    expect(parsed.state.unlockedAchievements).toContain("first_journey");
  });

  it("evaluates 12 achievements deterministically and computes daily streaks accurately", () => {
    expect(ACHIEVEMENTS).toHaveLength(12);
    let state = createEmptyProgressState();

    // Invalid attempt must not unlock first_journey
    state = recordCampaignAttempt(state, "konak-1", false, 0, 0, {
      valid: false,
      score: 0,
      mastery: 0,
      visitedStops: ["m:1"],
      usedModes: ["metro"],
      transferCount: 0,
      simulatedDisruption: false,
    });
    expect(state.unlockedAchievements).toEqual([]);

    // Valid completion unlocks first_journey, zero_transfer_pro, disruption_solver
    state = recordCampaignAttempt(state, "konak-1", true, 150, 3, {
      valid: true,
      score: 150,
      mastery: 3,
      visitedStops: ["m:1", "m:2"],
      usedModes: ["metro", "rail", "tram", "ferry", "bus"],
      transferCount: 0,
      simulatedDisruption: true,
    });
    expect(state.unlockedAchievements).toContain("first_journey");
    expect(state.unlockedAchievements).toContain("five_modes");
    expect(state.unlockedAchievements).toContain("zero_transfer_pro");
    expect(state.unlockedAchievements).toContain("disruption_solver");

    // Idempotent evaluation
    expect(evaluateUnlockedAchievements(state)).toEqual(state.unlockedAchievements);

    // 3-day consecutive streak unlocks daily_streak_3
    state = recordDailyAttempt(state, "2026-12-19", true, 140, 2);
    state = recordDailyAttempt(state, "2026-12-20", true, 145, 3);
    state = recordDailyAttempt(state, "2026-12-21", true, 150, 3);
    expect(computeDailyStreak(state.dailyHistory)).toEqual({
      current: 3,
      best: 3,
      lastDateKey: "2026-12-21",
    });
    expect(state.unlockedAchievements).toContain("daily_streak_3");
  });
});
