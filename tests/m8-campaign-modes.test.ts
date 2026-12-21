import { describe, expect, it } from "vitest";
import {
  buildDailyPuzzle,
  buildIzmirCampaign,
  createEmptyProgressState,
  formatShareableDailyResult,
  getIstanbulDailyDateKey,
  isCampaignLevelUnlocked,
  parseProgressState,
  recordCampaignAttempt,
  recordDailyAttempt,
} from "../src/campaign/index.js";
import { findConstrainedSolutions, scorePlayerRoute } from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";

describe("M8 campaign, daily rollover, and versioned progress storage", () => {
  const bundle = buildIzmirMultiModalBundle();
  const graph = buildTransportGraph(bundle.snapshot);

  it("builds a deterministic 30-level campaign across 5 chapters where every level is unique and solvable", () => {
    const campaignA = buildIzmirCampaign(graph);
    const campaignB = buildIzmirCampaign(graph);
    expect(campaignA).toEqual(campaignB);
    expect(campaignA.chapters).toHaveLength(5);

    const allLevels = campaignA.chapters.flatMap((c) => c.levels);
    expect(allLevels).toHaveLength(30);

    const signatures = new Set<string>();
    for (const lvl of allLevels) {
      const sig = `${lvl.challenge.startStopId}|${lvl.challenge.destinationStopId}|${lvl.templateId}`;
      expect(signatures.has(sig)).toBe(false);
      signatures.add(sig);

      const solved = findConstrainedSolutions(
        graph,
        {
          ...lvl.challenge.constraints,
          startStopId: lvl.challenge.startStopId,
          targetStopId: lvl.challenge.destinationStopId,
        },
        { maxSolutions: 1, maxExpansions: 3000 },
      );
      expect(solved.solutions.length).toBeGreaterThan(0);
    }
  });

  it("handles Europe/Istanbul daily date rollover and spoiler-free share text", () => {
    // 20:59:59 UTC is 23:59:59 TRT (same day); 21:00:00 UTC is 00:00:00 TRT (next day)
    expect(getIstanbulDailyDateKey(new Date("2026-12-21T20:59:59Z"))).toBe("2026-12-21");
    expect(getIstanbulDailyDateKey(new Date("2026-12-21T21:00:00Z"))).toBe("2026-12-22");

    const daily = buildDailyPuzzle(graph, "2026-12-21");
    expect(daily).not.toBeNull();
    const sol = findConstrainedSolutions(graph, {
      ...daily!.challenge.constraints,
      startStopId: daily!.challenge.startStopId,
      targetStopId: daily!.challenge.destinationStopId,
    }).solutions[0]!;
    const score = scorePlayerRoute(
      graph,
      daily!.challenge,
      sol.edges.map((e) => e.id),
    );
    const share = formatShareableDailyResult("2026-12-21", score);
    expect(share).toContain("HATTI BUL: İzmir (2026-12-21)");
    expect(share).toContain(`Puan: ${score.totalScore}`);
    expect(share).not.toContain(daily!.challenge.startStopId);
    expect(share).not.toContain(daily!.challenge.destinationStopId);
  });

  it("persists progress, enforces sequential unlock, and recovers from corrupted storage", () => {
    const levelIds = ["konak-1", "konak-2", "konak-3"];
    let state = createEmptyProgressState();

    expect(isCampaignLevelUnlocked(state, levelIds, "konak-1")).toBe(true);
    expect(isCampaignLevelUnlocked(state, levelIds, "konak-2")).toBe(false);

    state = recordCampaignAttempt(state, "konak-1", true, 140);
    expect(isCampaignLevelUnlocked(state, levelIds, "konak-2")).toBe(true);
    expect(isCampaignLevelUnlocked(state, levelIds, "konak-3")).toBe(false);

    state = recordDailyAttempt(state, "2026-12-21", true, 150);
    const serialized = JSON.stringify(state);
    const reloaded = parseProgressState(serialized);
    expect(reloaded.recoveredFromCorruption).toBe(false);
    expect(reloaded.state.campaignLevels["konak-1"]?.bestScore).toBe(140);
    expect(reloaded.state.dailyHistory["2026-12-21"]?.bestScore).toBe(150);

    const corrupted = parseProgressState("{not-valid-json");
    expect(corrupted.recoveredFromCorruption).toBe(true);
    expect(corrupted.state.campaignLevels).toEqual({});
  });
});
