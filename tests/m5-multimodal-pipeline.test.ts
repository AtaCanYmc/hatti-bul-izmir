import { describe, expect, it } from "vitest";
import { verifyDatasetBundle } from "../src/bundle/index.js";
import {
  checkChallengeSolvability,
  generateSeededChallenge,
  scorePlayerRoute,
} from "../src/challenges/index.js";
import { buildTransportGraph, validateTransportGraph } from "../src/graph/index.js";
import { buildIzmirMultiModalBundle } from "../src/pipeline/index.js";
import { findShortestPath } from "../src/routing/index.js";

describe("M5 multi-modal İzmir dataset pipeline", () => {
  it("builds and verifies a 5-mode İzmir bundle with provenance and zero errors", () => {
    const bundle = buildIzmirMultiModalBundle();

    expect(bundle.manifest.activeModes).toEqual(["bus", "ferry", "metro", "rail", "tram"]);
    expect(bundle.manifest.sources).toHaveLength(5);
    expect(bundle.manifest.snapshotValid).toBe(true);
    expect(bundle.manifest.graphValid).toBe(true);
    expect(bundle.manifest.counts.stops).toBeGreaterThan(200);
    expect(bundle.manifest.counts.routeEdges).toBeGreaterThan(300);

    const verification = verifyDatasetBundle(bundle);
    expect(verification.valid).toBe(true);
    expect(verification.errors).toEqual([]);
  });

  it("is deterministic across repeated builds", () => {
    const a = buildIzmirMultiModalBundle();
    const b = buildIzmirMultiModalBundle();
    expect(a.manifest.snapshotSha256).toBe(b.manifest.snapshotSha256);
    expect(a.manifest).toEqual(b.manifest);
  });

  it("generates solvable challenges and scores optimal baseline routes across seeds", () => {
    const bundle = buildIzmirMultiModalBundle();
    const graph = buildTransportGraph(bundle.snapshot);
    const report = validateTransportGraph(graph);
    expect(report.valid).toBe(true);

    for (const seed of ["m5-daily-1", "m5-daily-2", "m5-daily-3"]) {
      const challenge = generateSeededChallenge(graph, { seed, mode: "daily", minEdges: 2 });
      expect(challenge).not.toBeNull();
      const solvability = checkChallengeSolvability(graph, challenge!);
      expect(solvability.solvable).toBe(true);

      const baseline = findShortestPath(graph, challenge!.startStopId, challenge!.destinationStopId);
      const score = scorePlayerRoute(
        graph,
        challenge!,
        baseline.edges.map((e) => e.id),
      );
      expect(score.valid).toBe(true);
      expect(score.totalScore).toBe(150);
    }
  });

  it("meets performance budget for graph build and 20 shortest-path queries (< 150ms)", () => {
    const bundle = buildIzmirMultiModalBundle();
    const t0 = performance.now();
    const graph = buildTransportGraph(bundle.snapshot);
    const nodeIds = Array.from(graph.nodes.keys());
    for (let i = 0; i < 20; i++) {
      const start = nodeIds[i % nodeIds.length]!;
      const target = nodeIds[(i * 13 + 7) % nodeIds.length]!;
      findShortestPath(graph, start, target);
    }
    const elapsedMs = performance.now() - t0;
    expect(elapsedMs).toBeLessThan(150);
  });
});
