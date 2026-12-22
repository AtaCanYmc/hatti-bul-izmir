import { describe, expect, it } from "vitest";
import {
  buildDailyPuzzle,
  buildIzmirCampaign,
  evaluateMasteryTier,
  explainMasteryTr,
  explainParetoTradeoffTr,
  getProgressiveHint,
} from "../src/campaign/index.js";
import { solveChallenge, type Challenge, type ConstrainedSolution, type ScoreResult } from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";

const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);
const tasks: Challenge[] = [
  ...buildIzmirCampaign(graph).chapters.flatMap((ch) => ch.levels.map((l) => l.challenge)),
  buildDailyPuzzle(graph, "2026-12-21")!.challenge,
];

function score(totalCost: number, transferCount: number, totalScore = 130): ScoreResult {
  return {
    valid: true,
    totalScore,
    rulesetVersion: "1.0.0",
    scoringVersion: "2.0.0",
    datasetVersion: "test",
    challengeId: "test",
    seed: "s",
    breakdown: [],
    validation: { valid: true, errors: [], stopIds: [], edges: [], totalCost, transferCount, usedModes: ["metro"], hasCycle: false },
  };
}
const option = (totalCost: number, transferCount: number): ConstrainedSolution => ({
  stopIds: [],
  edges: [],
  totalCost,
  transferCount,
  usedModes: ["metro"],
});

describe("M14 F01 mastery reason line", () => {
  const front = [option(300, 2), option(420, 0)];

  it("explains a slower route with fewer transfers as Pareto mastery", () => {
    const s = score(420, 0, 120);
    expect(evaluateMasteryTier(s, front, 0)).toBe(3);
    expect(explainMasteryTr(3, s, front, 0)).toBe("Ustalık: daha az aktarmalı rotalar içinde en hızlısı.");
  });

  it("names the hint cap when a hint is the only thing between the player and 3/3", () => {
    const s = score(300, 2, 150);
    expect(evaluateMasteryTier(s, front, 1)).toBe(2);
    expect(explainMasteryTr(2, s, front, 1)).toBe("İpucu kullandın: bu görevde en fazla 2/3 alınabilir.");
  });

  it("says what beats a dominated route, without hiding sub-minute gaps", () => {
    const s = score(330, 2);
    const tier = evaluateMasteryTier(s, front, 0);
    expect(tier).toBe(2);
    expect(explainMasteryTr(tier, s, front, 0)).toBe("Ustalık için: aynı aktarmayla 1 dakikadan az daha hızlı bir yol var.");
  });

  it("gives every valid non-3 result on real tasks a reason", () => {
    for (const c of tasks) {
      const solved = solveChallenge(graph, c);
      const ref = solved.reference!;
      const slow = score(ref.totalCost + 600, ref.transferCount + 1, 110);
      const tier = evaluateMasteryTier(slow, solved.paretoFront, 0);
      if (tier < 3) expect(explainMasteryTr(tier, slow, solved.paretoFront, 0), c.id).not.toBe("");
    }
  });
});

describe("M14 F08 trade-off note never contradicts the displayed minutes", () => {
  it("reports a gap, not the other route's duration, and says when it is under a minute", () => {
    // Casual playtest case: both shown as ~27 dk, the best route uses 2 transfers.
    const note = explainParetoTradeoffTr(score(1630, 0), [option(1600, 2), option(1630, 0)]);
    expect(note).toBe("En az aktarmalı yolu seçtin (0 aktarma); 2 aktarmayla 1 dakikadan az daha hızlı gidilebiliyor.");
    expect(note).not.toContain("dakikalık");
  });

  it("does not claim 'en az aktarma' when a route with the same transfers is faster", () => {
    // Hardcore playtest case: same transfer count, a few seconds slower.
    const note = explainParetoTradeoffTr(score(1450, 2), [option(1420, 2)]);
    expect(note).toBe("Aynı aktarmayla 1 dakikadan az daha hızlı bir yol var.");
  });

  it("states larger gaps in whole minutes", () => {
    expect(explainParetoTradeoffTr(score(1500, 1), [option(900, 1), option(1700, 0)])).toBe(
      "Aynı aktarmayla ~10 dk daha hızlı bir yol var.",
    );
  });
});

describe("M14 F09/F13 hints agree with the transfer counter and the option list", () => {
  it("hint 1 counts switching off the current line as a transfer", () => {
    for (const c of tasks) {
      const plain = getProgressiveHint(graph, c, c.startStopId, 1);
      const riding = getProgressiveHint(graph, c, c.startStopId, 1, [], { lastRouteId: "not-a-real-route" });
      const n = (text: string) => (text.includes("aktarma yapmadan") ? 0 : Number(/kadar (\d+) aktarma/.exec(text)?.[1]));
      expect(n(riding), `${c.id}: ${plain} / ${riding}`).toBe(n(plain) + 1);
    }
  });

  it("hint 2 never points to the transfer stop the player is standing on", () => {
    for (const c of tasks) {
      const ref = solveChallenge(graph, c).reference!;
      ref.edges.forEach((edge, i) => {
        if (edge.kind !== "transfer") return;
        const visited = [c.startStopId, ...ref.edges.slice(0, i).map((e) => e.to)];
        const here = graph.nodes.get(edge.from)!.stop.name;
        const hint = getProgressiveHint(graph, c, edge.from, 2, visited);
        expect(hint, c.id).not.toBe(`İpucu 2: ${here} aktarma noktasını kullanmayı düşünün.`);
      });
    }
  });

  it("hint 3 names the line when one is given, and still ends with a selectable stop", () => {
    const c = tasks[0]!;
    const hint = getProgressiveHint(graph, c, c.startStopId, 3, [c.startStopId], { routeLabel: (id) => `Hat ${id}` });
    expect(hint).toMatch(/^İpucu 3: (Hat .+ ile sıradaki|Yürüyerek aktarma yapın, sıradaki) önerilen durak .+\.$/);
  });
});
