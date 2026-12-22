import { describe, expect, it } from "vitest";
import {
  checkChallengeSolvability,
  generateSeededChallenge,
  scorePlayerRoute,
} from "../src/challenges/index.js";
import { buildTransportGraph } from "../src/graph/index.js";
import { findShortestPath } from "../src/routing/index.js";
import type { TransitSnapshot } from "../src/transit-schema/index.js";

function createChallengeTestSnapshot(): TransitSnapshot {
  return {
    schemaVersion: "1.0.0",
    datasetVersion: "2026.12.21-challenges",
    generatedAt: "2026-12-21T09:15:00Z",
    city: "izmir",
    provenance: [
      {
        sourceId: "src:test",
        url: "https://example.org/test",
        publisher: "Test",
        licenseId: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        fetchedAt: "2026-12-21T08:00:00Z",
        upstreamLastModified: null,
        sha256: "test",
      },
    ],
    stops: [
      { id: "m:1", sourceId: "1", mode: "metro", name: "M1", lat: 38.4, lon: 27.1, isActive: true, origin: "official", provenanceId: "src:test" },
      { id: "m:2", sourceId: "2", mode: "metro", name: "M2", lat: 38.41, lon: 27.12, isActive: true, origin: "official", provenanceId: "src:test" },
      { id: "m:3", sourceId: "3", mode: "metro", name: "M3", lat: 38.42, lon: 27.14, isActive: true, origin: "official", provenanceId: "src:test" },
      { id: "t:1", sourceId: "1", mode: "tram", name: "T1", lat: 38.41, lon: 27.121, isActive: true, origin: "official", provenanceId: "src:test" },
      { id: "t:2", sourceId: "2", mode: "tram", name: "T2", lat: 38.43, lon: 27.15, isActive: true, origin: "official", provenanceId: "src:test" },
      { id: "iso:1", sourceId: "9", mode: "ferry", name: "Isolated", lat: 38.45, lon: 27.17, isActive: true, origin: "official", provenanceId: "src:test" },
    ],
    routes: [
      { id: "metro:M1", sourceId: "M1", mode: "metro", shortName: "M1", longName: "Metro 1", operator: "Metro", origin: "official", provenanceId: "src:test" },
      { id: "tram:T1", sourceId: "T1", mode: "tram", shortName: "T1", longName: "Tram 1", operator: "Tram", origin: "official", provenanceId: "src:test" },
    ],
    calendars: [],
    patterns: [
      {
        id: "metro:M1:0",
        routeId: "metro:M1",
        directionId: 0,
        headsign: "M3",
        serviceIds: [],
        stops: [
          { stopId: "m:1", sequence: 0, distanceFromPrevMeters: null, distanceOrigin: "none", travelTimeFromPrevSec: null, travelTimeOrigin: "none" },
          { stopId: "m:2", sequence: 1, distanceFromPrevMeters: 1000, distanceOrigin: "official", travelTimeFromPrevSec: 120, travelTimeOrigin: "official" },
          { stopId: "m:3", sequence: 2, distanceFromPrevMeters: 1000, distanceOrigin: "official", travelTimeFromPrevSec: 120, travelTimeOrigin: "official" },
        ],
        geometryOrigin: "none",
        origin: "official",
        provenanceId: "src:test",
      },
      {
        id: "tram:T1:0",
        routeId: "tram:T1",
        directionId: 0,
        headsign: "T2",
        serviceIds: [],
        stops: [
          { stopId: "t:1", sequence: 0, distanceFromPrevMeters: null, distanceOrigin: "none", travelTimeFromPrevSec: null, travelTimeOrigin: "none" },
          { stopId: "t:2", sequence: 1, distanceFromPrevMeters: 1200, distanceOrigin: "official", travelTimeFromPrevSec: 180, travelTimeOrigin: "official" },
        ],
        geometryOrigin: "none",
        origin: "official",
        provenanceId: "src:test",
      },
    ],
    trips: [],
    frequencies: [],
    transfers: [
      {
        id: "tr:m2-t1",
        fromStopId: "m:2",
        toStopId: "t:1",
        transferType: "curated_walk",
        walkDistanceMeters: 100,
        walkTimeSec: 60,
        bidirectional: true,
        verificationStatus: "field_verified",
        source: "manual_curation",
        confidence: "high",
        origin: "manual_curated",
      },
    ],
    quarantine: [],
    dataQuality: [],
  };
}

describe("generateSeededChallenge & checkChallengeSolvability", () => {
  it("generates repeatable, solvable challenges for the same seed", () => {
    const graph = buildTransportGraph(createChallengeTestSnapshot());

    const c1 = generateSeededChallenge(graph, { seed: "2026-12-21", mode: "daily", minEdges: 2 });
    const c2 = generateSeededChallenge(graph, { seed: "2026-12-21", mode: "daily", minEdges: 2 });

    expect(c1).not.toBeNull();
    expect(c1).toEqual(c2);
    expect(c1?.startStopId).not.toBe("iso:1");
    expect(c1?.destinationStopId).not.toBe("iso:1");
    expect(c1?.baseline.edgeCount).toBeGreaterThanOrEqual(2);

    const solvability = checkChallengeSolvability(graph, c1!);
    expect(solvability.solvable).toBe(true);
    expect(solvability.baselinePath?.reachable).toBe(true);
  });

  it("rejects unsolvable challenges in checkChallengeSolvability", () => {
    const graph = buildTransportGraph(createChallengeTestSnapshot());
    const base = generateSeededChallenge(graph, { seed: "2026-12-21", minEdges: 2 })!;

    const disconnected = checkChallengeSolvability(graph, {
      ...base,
      destinationStopId: "iso:1",
    });
    expect(disconnected.solvable).toBe(false);

    const impossibleTransfers = checkChallengeSolvability(graph, {
      ...base,
      startStopId: "m:1",
      destinationStopId: "t:2",
      constraints: { maxTransfers: 0 },
    });
    expect(impossibleTransfers.solvable).toBe(false);
    expect(impossibleTransfers.reason).toContain("MAX_TRANSFERS_EXCEEDED");
  });
});

describe("scorePlayerRoute", () => {
  it("awards full score for optimal baseline route and matches breakdown sum", () => {
    const graph = buildTransportGraph(createChallengeTestSnapshot());
    const challenge = generateSeededChallenge(graph, { seed: "2026-12-21", minEdges: 2 })!;
    const baseline = findShortestPath(graph, challenge.startStopId, challenge.destinationStopId);

    const result = scorePlayerRoute(
      graph,
      challenge,
      baseline.edges.map((e) => e.id),
    );

    expect(result.valid).toBe(true);
    // 100 + 30 time + 20 transfers + 20 planning (no undo; scoring 2.0.0, D-021).
    expect(result.totalScore).toBe(170);
    const sum = result.breakdown.reduce((acc, item) => acc + item.points, 0);
    expect(sum).toBe(result.totalScore);
  });

  it("returns 0 score on hard constraint failure with explanation", () => {
    const graph = buildTransportGraph(createChallengeTestSnapshot());
    const challenge = generateSeededChallenge(graph, { seed: "2026-12-21", minEdges: 2 })!;

    const result = scorePlayerRoute(graph, challenge, []);
    expect(result.valid).toBe(false);
    expect(result.totalScore).toBe(0);
    expect(result.breakdown[0]?.code).toBe("HARD_CONSTRAINT_FAILED");
  });

  it("applies cycle penalty when a valid route revisits a stop", () => {
    const graph = buildTransportGraph(createChallengeTestSnapshot());
    const challenge = generateSeededChallenge(graph, { seed: "2026-12-21", minEdges: 2 })!;
    const customChallenge = {
      ...challenge,
      startStopId: "m:1",
      destinationStopId: "m:3",
      baseline: { totalCost: 240, edgeCount: 2, transferCount: 0 },
    };

    const result = scorePlayerRoute(graph, customChallenge, [
      "route:metro:M1:0:0",
      "transfer:tr:m2-t1:fwd",
      "transfer:tr:m2-t1:rev",
      "route:metro:M1:0:1",
    ]);

    expect(result.valid).toBe(true);
    expect(result.validation.hasCycle).toBe(true);
    expect(result.breakdown.some((b) => b.code === "CYCLE_PENALTY" && b.points === -15)).toBe(true);
    const sum = result.breakdown.reduce((acc, item) => acc + item.points, 0);
    expect(sum).toBe(result.totalScore);
  });
});
