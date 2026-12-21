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
    expect(bundle.manifest.sources).toHaveLength(6);
    expect(bundle.manifest.snapshotValid).toBe(true);
    expect(bundle.manifest.graphValid).toBe(true);
    expect(bundle.manifest.counts.stops).toBeGreaterThan(200);
    expect(bundle.manifest.counts.routeEdges).toBeGreaterThan(300);
    expect(bundle.manifest.counts.transferEdges).toBe(32);
    expect(bundle.manifest.counts.quarantined).toBe(0);
    expect(bundle.graphValidation.weaklyConnectedComponents.largestSize).toBe(295);

    const verification = verifyDatasetBundle(bundle);
    expect(verification.valid).toBe(true);
    expect(verification.errors).toEqual([]);
  });

  it("supports verified cross-mode routing across Metro, İZBAN, Tramvay, and Vapur", () => {
    const bundle = buildIzmirMultiModalBundle();
    const graph = buildTransportGraph(bundle.snapshot);

    // Metro (Konak) -> İZBAN (Karşıyaka) via Hilal/Halkapınar
    const metroToIzban = findShortestPath(graph, "metro:2", "izban:15");
    expect(metroToIzban.reachable).toBe(true);
    expect(metroToIzban.transferCount).toBeGreaterThanOrEqual(1);
    expect(metroToIzban.edges.some((e) => e.kind === "transfer")).toBe(true);

    // Metro (Fahrettin Altay) -> Tramvay (Bostanlı İskele) across Gulf via Vapur or rail
    const metroToBostanli = findShortestPath(graph, "metro:17", "tram:28");
    expect(metroToBostanli.reachable).toBe(true);
    expect(metroToBostanli.transferCount).toBeGreaterThanOrEqual(1);

    // ESHOT Bus (Konak) -> İZBAN (Karşıyaka) via Konak Metro + Hilal/Halkapınar
    const busToIzban = findShortestPath(graph, "eshot:15532", "izban:15");
    expect(busToIzban.reachable).toBe(true);
    expect(busToIzban.edges.some((e) => e.kind === "transfer")).toBe(true);

    // Mode restriction: Metro-only cannot reach İZBAN
    const metroOnlyBlocked = findShortestPath(graph, "metro:2", "izban:15", {
      allowedModes: ["metro"],
    });
    expect(metroOnlyBlocked.reachable).toBe(false);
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
