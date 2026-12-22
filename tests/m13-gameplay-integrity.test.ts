import { describe, expect, it } from "vitest";
import { buildIzmirCampaign } from "../src/campaign/index.js";
import { generatePuzzle, solveChallenge, type Challenge } from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { findShortestPath, validatePlayerRoute } from "../src/routing/index.js";

describe("M13 reference route honours every task constraint", () => {
  const graph = buildTransportGraph(buildIzmirMultiModalBundle().snapshot);
  const challenges: Challenge[] = buildIzmirCampaign(graph)
    .chapters.flatMap((c) => c.levels)
    .map((l) => l.challenge);
  for (let i = 1; i <= 10; i++) {
    const p = generatePuzzle(graph, {
      seed: `senaryo-korfez-${i}`,
      mode: "scenario",
      templateId: "simulated_disruption",
      minEdges: 2,
    }).puzzle;
    if (p) challenges.push(p.challenge);
  }

  const obeys = (c: Challenge, edgeIds: string[], transfers: number) =>
    validatePlayerRoute(graph, edgeIds, { ...c.constraints, startStopId: c.startStopId, targetStopId: c.destinationStopId })
      .valid && (c.constraints.maxTransfers === undefined || transfers <= c.constraints.maxTransfers);

  it("the old mode-only shortest path broke constraints on some tasks (regression evidence)", () => {
    const broken = challenges.filter((c) => {
      const sp = findShortestPath(graph, c.startStopId, c.destinationStopId, { allowedModes: c.constraints.allowedModes });
      return !obeys(c, sp.edges.map((e) => e.id), sp.transferCount);
    });
    expect(broken.length).toBeGreaterThan(0);
  });

  it("solveChallenge reference is valid and equals the scored baseline for all 40 tasks", () => {
    expect(challenges).toHaveLength(40);
    for (const c of challenges) {
      const { reference, paretoFront } = solveChallenge(graph, c);
      expect(reference, c.id).not.toBeNull();
      expect(obeys(c, reference!.edges.map((e) => e.id), reference!.transferCount), c.id).toBe(true);
      expect(reference!.totalCost, c.id).toBe(c.baseline.totalCost);
      expect(reference!.transferCount, c.id).toBe(c.baseline.transferCount);
      expect(paretoFront.length, c.id).toBeGreaterThan(0);
    }
  });
});
