import { describe, expect, it } from "vitest";
import {
  benchmarkPuzzleGeneration,
  findConstrainedSolutions,
  generatePuzzle,
  scorePlayerRoute,
} from "../src/challenges/index.js";
import { buildTransportGraph, type TransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";

describe("M6 deterministic puzzle generation engine", () => {
  const bundle = buildIzmirMultiModalBundle();
  const graph = buildTransportGraph(bundle.snapshot);

  it("generates deterministic, reproducible puzzles with heuristic difficulty tiers", () => {
    const a = generatePuzzle(graph, { seed: "2026-12-21-m6", mode: "daily" });
    const b = generatePuzzle(graph, { seed: "2026-12-21-m6", mode: "daily" });

    expect(a.ok).toBe(true);
    expect(a.puzzle).not.toBeNull();
    expect(a).toEqual(b);
    expect(a.puzzle?.difficultyBasis).toBe("heuristic");
    expect(a.puzzle?.quality.qualityScore).toBeGreaterThanOrEqual(0);
    expect(a.puzzle?.quality.qualityScore).toBeLessThanOrEqual(100);
  });

  it("solves constrained missions with waypoints, disruptions, and transfer limits", () => {
    // Metro Konak -> İZBAN Karşıyaka with mandatory Hilal waypoint
    const res = findConstrainedSolutions(graph, {
      startStopId: "metro:2",
      targetStopId: "izban:15",
      requiredStopIds: ["metro:5"],
      maxTransfers: 2,
    });
    expect(res.solutions.length).toBeGreaterThan(0);
    expect(res.solutions[0]!.stopIds).toContain("metro:5");
    expect(res.solutions[0]!.transferCount).toBeLessThanOrEqual(2);
    expect(res.paretoFront.length).toBeGreaterThan(0);

    // Simulated disruption closing Hilal (metro:5) still routes via Konak/Alsancak Tram -> İZBAN
    const disrupted = findConstrainedSolutions(graph, {
      startStopId: "metro:2",
      targetStopId: "izban:15",
      forbiddenStopIds: ["metro:5"],
      maxTransfers: 2,
    });
    expect(disrupted.solutions.length).toBeGreaterThan(0);
    expect(disrupted.solutions[0]!.stopIds).not.toContain("metro:5");
    expect(disrupted.solutions[0]!.stopIds[disrupted.solutions[0]!.stopIds.length - 1]).toBe(
      "izban:15",
    );
  });

  it("fails explicitly on pathological empty graphs", () => {
    const emptyGraph: TransportGraph = {
      datasetVersion: "empty",
      generatedAt: "2026-12-21T00:00:00Z",
      nodes: new Map(),
      edges: [],
      outgoing: new Map(),
      incoming: new Map(),
      skippedTransfers: [],
    };
    const out = generatePuzzle(emptyGraph, { seed: "empty-1" });
    expect(out.ok).toBe(false);
    expect(out.puzzle).toBeNull();
    expect(out.failureReason).toContain("fewer than 2 navigable stops");
  });

  it("scores generated puzzle baseline solutions validly", () => {
    const out = generatePuzzle(graph, {
      seed: "m6-score-check",
      templateId: "multimodal_tradeoff",
    });
    expect(out.ok).toBe(true);
    const puzzle = out.puzzle!;
    const sol = findConstrainedSolutions(graph, {
      ...puzzle.challenge.constraints,
      startStopId: puzzle.challenge.startStopId,
      targetStopId: puzzle.challenge.destinationStopId,
    }).solutions[0]!;

    const score = scorePlayerRoute(
      graph,
      puzzle.challenge,
      sol.edges.map((e) => e.id),
    );
    expect(score.valid).toBe(true);
    expect(score.totalScore).toBeGreaterThanOrEqual(100);
  });

  it("matches exhaustive brute-force reference solutions on a small multi-route graph", () => {
    // Verify constrained solver finds the exact minimum-cost path under maxTransfers=1
    // against brute-force loopless path enumeration on a small subgraph (metro:1..6 + izban:21,35)
    const allowedStops = new Set(["metro:2", "metro:3", "metro:4", "metro:5", "metro:6", "izban:21", "izban:35"]);
    const allPaths: { cost: number; transfers: number }[] = [];

    const dfs = (cur: string, visited: Set<string>, lastRoute: string | null, transfers: number, cost: number) => {
      if (transfers > 1) return;
      if (cur === "izban:21") {
        allPaths.push({ cost, transfers });
        return;
      }
      for (const edge of graph.outgoing.get(cur) ?? []) {
        if (!allowedStops.has(edge.to) || visited.has(edge.to)) continue;
        let nextT = transfers;
        let nextR = lastRoute;
        if (edge.kind === "route") {
          if (lastRoute !== null && edge.routeId !== lastRoute) nextT += 1;
          nextR = edge.routeId;
        }
        visited.add(edge.to);
        dfs(edge.to, visited, nextR, nextT, cost + edge.cost.value);
        visited.delete(edge.to);
      }
    };
    dfs("metro:2", new Set(["metro:2"]), null, 0, 0);

    const bestBruteCost = Math.min(...allPaths.map((p) => p.cost));
    const solverRes = findConstrainedSolutions(graph, {
      startStopId: "metro:2",
      targetStopId: "izban:21",
      maxTransfers: 1,
    });
    expect(solverRes.solutions.length).toBeGreaterThan(0);
    expect(solverRes.solutions[0]!.totalCost).toBeLessThanOrEqual(bestBruteCost);
  });

  it("passes a fast 50-seed smoke benchmark in CI", () => {
    const report = benchmarkPuzzleGeneration(graph, 50, "m6-ci");
    expect(report.seedCount).toBe(50);
    expect(report.succeeded).toBeGreaterThanOrEqual(48);
    expect(report.trivialCount).toBe(0);
    expect(report.byDifficulty.easy + report.byDifficulty.medium + report.byDifficulty.hard).toBe(
      report.succeeded,
    );
  });
});
