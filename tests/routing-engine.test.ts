import { describe, expect, it } from "vitest";
import { buildTransportGraph } from "../src/graph/index.js";
import {
  countTransfers,
  findReachableStops,
  findShortestPath,
  validatePlayerRoute,
} from "../src/routing/index.js";
import type { TransitSnapshot } from "../src/transit-schema/index.js";

function createRoutingTestSnapshot(): TransitSnapshot {
  return {
    schemaVersion: "1.0.0",
    datasetVersion: "2026.12.21-routing",
    generatedAt: "2026-12-21T09:00:00Z",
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
      { id: "b:1", sourceId: "1", mode: "bus", name: "B1", lat: 38.44, lon: 27.16, isActive: true, origin: "official", provenanceId: "src:test" },
      { id: "iso:1", sourceId: "9", mode: "ferry", name: "Iso", lat: 38.45, lon: 27.17, isActive: true, origin: "official", provenanceId: "src:test" },
    ],
    routes: [
      { id: "metro:A", sourceId: "A", mode: "metro", shortName: "MA", longName: "Metro A", operator: "Metro", origin: "official", provenanceId: "src:test" },
      { id: "metro:B", sourceId: "B", mode: "metro", shortName: "MB", longName: "Metro B", operator: "Metro", origin: "official", provenanceId: "src:test" },
      { id: "tram:T1", sourceId: "T1", mode: "tram", shortName: "T1", longName: "Tram 1", operator: "Tram", origin: "official", provenanceId: "src:test" },
      { id: "bus:10", sourceId: "10", mode: "bus", shortName: "10", longName: "Bus 10", operator: "ESHOT", origin: "official", provenanceId: "src:test" },
    ],
    calendars: [],
    patterns: [
      {
        id: "metro:A:0",
        routeId: "metro:A",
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
        // Equal-cost parallel route from m:1 -> m:2 for tie-break test
        id: "metro:B:0",
        routeId: "metro:B",
        directionId: 0,
        headsign: "M2",
        serviceIds: [],
        stops: [
          { stopId: "m:1", sequence: 0, distanceFromPrevMeters: null, distanceOrigin: "none", travelTimeFromPrevSec: null, travelTimeOrigin: "none" },
          { stopId: "m:2", sequence: 1, distanceFromPrevMeters: 1000, distanceOrigin: "official", travelTimeFromPrevSec: 120, travelTimeOrigin: "official" },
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
          { stopId: "t:2", sequence: 1, distanceFromPrevMeters: 1500, distanceOrigin: "official", travelTimeFromPrevSec: 180, travelTimeOrigin: "official" },
        ],
        geometryOrigin: "none",
        origin: "official",
        provenanceId: "src:test",
      },
      {
        id: "bus:10:0",
        routeId: "bus:10",
        directionId: 0,
        headsign: "B1",
        serviceIds: [],
        stops: [
          { stopId: "t:2", sequence: 0, distanceFromPrevMeters: null, distanceOrigin: "none", travelTimeFromPrevSec: null, travelTimeOrigin: "none" },
          { stopId: "b:1", sequence: 1, distanceFromPrevMeters: 800, distanceOrigin: "official", travelTimeFromPrevSec: 90, travelTimeOrigin: "official" },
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
      {
        id: "tr:m3-b1-unverified",
        fromStopId: "m:3",
        toStopId: "b:1",
        transferType: "curated_walk",
        walkDistanceMeters: 500,
        walkTimeSec: 300,
        bidirectional: false,
        verificationStatus: "unverified_manual",
        source: "manual_curation",
        confidence: "low",
        origin: "manual_curated",
      },
    ],
    quarantine: [],
    dataQuality: [],
  };
}

describe("findReachableStops & findShortestPath", () => {
  it("computes reachability respecting directionality and disconnected nodes", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot());
    const fromM1 = findReachableStops(graph, "m:1");
    expect(Array.from(fromM1).sort()).toEqual(["b:1", "m:1", "m:2", "m:3", "t:1", "t:2"]);
    expect(fromM1.has("iso:1")).toBe(false);

    // One-way: cannot reach m:1 from m:3
    const fromM3 = findReachableStops(graph, "m:3");
    expect(Array.from(fromM3)).toEqual(["m:3"]);
  });

  it("finds deterministic shortest path across modes with lexical tie-breaking", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot());
    const result = findShortestPath(graph, "m:1", "t:2");

    expect(result.reachable).toBe(true);
    expect(result.stopIds).toEqual(["m:1", "m:2", "t:1", "t:2"]);
    // Ties between route:metro:A:0:0 and route:metro:B:0:0 -> picks lexical winner route:metro:A:0:0
    expect(result.edges.map((e) => e.id)).toEqual([
      "route:metro:A:0:0",
      "transfer:tr:m2-t1:fwd",
      "route:tram:T1:0:0",
    ]);
    expect(result.totalCost).toBe(120 + 60 + 180);
    expect(result.transferCount).toBe(1);
  });

  it("handles start === target and unreachable targets", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot());

    const same = findShortestPath(graph, "m:1", "m:1");
    expect(same.reachable).toBe(true);
    expect(same.totalCost).toBe(0);
    expect(same.edges).toEqual([]);

    const disconnected = findShortestPath(graph, "m:1", "iso:1");
    expect(disconnected.reachable).toBe(false);
    expect(disconnected.totalCost).toBe(Infinity);
  });
});

describe("validatePlayerRoute & countTransfers", () => {
  it("validates a valid multimodal route and counts transfers without double-counting", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot());
    const res = validatePlayerRoute(
      graph,
      ["route:metro:A:0:0", "transfer:tr:m2-t1:fwd", "route:tram:T1:0:0"],
      { startStopId: "m:1", targetStopId: "t:2", maxTransfers: 1 },
    );

    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
    expect(res.transferCount).toBe(1);
    expect(res.totalCost).toBe(360);
    expect(res.usedModes).toEqual(["metro", "tram"]);
    expect(res.hasCycle).toBe(false);
  });

  it("counts 0 transfers for same-route continuation", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot());
    const edges = ["route:metro:A:0:0", "route:metro:A:0:1"].map(
      (id) => graph.edges.find((e) => e.id === id)!,
    );
    expect(countTransfers(edges)).toBe(0);
  });

  it("rejects disconnected routes, disallowed modes, forbidden stops, missing waypoints, and maxTransfers", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot());

    const disconnected = validatePlayerRoute(
      graph,
      ["route:metro:A:0:0", "route:tram:T1:0:0"],
      { startStopId: "m:1", targetStopId: "t:2" },
    );
    expect(disconnected.valid).toBe(false);
    expect(disconnected.errors.some((e) => e.code === "DISCONNECTED_ROUTE")).toBe(true);

    const constrained = validatePlayerRoute(
      graph,
      ["route:metro:A:0:0", "transfer:tr:m2-t1:fwd", "route:tram:T1:0:0", "route:bus:10:0:0"],
      {
        startStopId: "m:1",
        targetStopId: "b:1",
        allowedModes: ["metro", "tram"],
        forbiddenStopIds: ["t:1"],
        requiredStopIds: ["m:3"],
        maxTransfers: 1,
      },
    );
    expect(constrained.valid).toBe(false);
    const codes = constrained.errors.map((e) => e.code);
    expect(codes).toContain("DISALLOWED_MODE");
    expect(codes).toContain("FORBIDDEN_STOP_VISITED");
    expect(codes).toContain("MISSING_REQUIRED_STOP");
    expect(codes).toContain("MAX_TRANSFERS_EXCEEDED");
  });

  it("rejects unverified transfers unless explicitly allowed and detects cycles", () => {
    const graph = buildTransportGraph(createRoutingTestSnapshot(), {
      includeUnverifiedTransfers: true,
    });

    const rejected = validatePlayerRoute(
      graph,
      ["route:metro:A:0:0", "route:metro:A:0:1", "transfer:tr:m3-b1-unverified:fwd"],
      { startStopId: "m:1", targetStopId: "b:1" },
    );
    expect(rejected.valid).toBe(false);
    expect(rejected.errors.some((e) => e.code === "UNVERIFIED_TRANSFER_REJECTED")).toBe(true);

    const allowed = validatePlayerRoute(
      graph,
      ["route:metro:A:0:0", "route:metro:A:0:1", "transfer:tr:m3-b1-unverified:fwd"],
      { startStopId: "m:1", targetStopId: "b:1", allowUnverifiedTransfers: true },
    );
    expect(allowed.valid).toBe(true);

    const cyclic = validatePlayerRoute(
      graph,
      ["route:metro:A:0:0", "transfer:tr:m2-t1:fwd", "transfer:tr:m2-t1:rev"],
      { startStopId: "m:1", targetStopId: "m:2" },
    );
    expect(cyclic.valid).toBe(true);
    expect(cyclic.hasCycle).toBe(true);
  });
});
