import { describe, expect, it } from "vitest";
import { buildTransportGraph, validateTransportGraph } from "../src/graph/index.js";
import type { TransitSnapshot } from "../src/transit-schema/index.js";

function createBaseSnapshot(): TransitSnapshot {
  return {
    schemaVersion: "1.0.0",
    datasetVersion: "2026.12.21-test",
    generatedAt: "2026-12-21T06:00:00Z",
    city: "izmir",
    provenance: [
      {
        sourceId: "src:metro",
        url: "https://example.org/metro.zip",
        publisher: "İzmir Metro A.Ş.",
        licenseId: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        fetchedAt: "2026-12-21T05:00:00Z",
        upstreamLastModified: null,
        sha256: "abc123",
      },
      {
        sourceId: "src:tram",
        url: "https://example.org/tram.zip",
        publisher: "Tram İzmir",
        licenseId: "CC-BY-4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        fetchedAt: "2026-12-21T05:00:00Z",
        upstreamLastModified: null,
        sha256: "def456",
      },
    ],
    stops: [
      {
        id: "metro:1",
        sourceId: "1",
        mode: "metro",
        name: "Fahrettin Altay",
        lat: 38.396,
        lon: 27.069,
        isActive: true,
        origin: "official",
        provenanceId: "src:metro",
      },
      {
        id: "metro:2",
        sourceId: "2",
        mode: "metro",
        name: "Konak",
        lat: 38.418,
        lon: 27.128,
        isActive: true,
        origin: "official",
        provenanceId: "src:metro",
      },
      {
        id: "metro:3",
        sourceId: "3",
        mode: "metro",
        name: "Halkapınar",
        lat: 38.433,
        lon: 27.168,
        isActive: true,
        origin: "official",
        provenanceId: "src:metro",
      },
      {
        id: "tram:10",
        sourceId: "10",
        mode: "tram",
        name: "Konak İskele",
        lat: 38.419,
        lon: 27.127,
        isActive: true,
        origin: "official",
        provenanceId: "src:tram",
      },
      {
        id: "tram:11",
        sourceId: "11",
        mode: "tram",
        name: "Alsancak Gar",
        lat: 38.439,
        lon: 27.147,
        isActive: true,
        origin: "official",
        provenanceId: "src:tram",
      },
      {
        id: "metro:99",
        sourceId: "99",
        mode: "metro",
        name: "Isolated Station",
        lat: 38.45,
        lon: 27.2,
        isActive: true,
        origin: "official",
        provenanceId: "src:metro",
      },
    ],
    routes: [
      {
        id: "metro:M1",
        sourceId: "M1",
        mode: "metro",
        shortName: "M1",
        longName: "Fahrettin Altay - Evka 3",
        operator: "İzmir Metro A.Ş.",
        origin: "official",
        provenanceId: "src:metro",
      },
      {
        id: "tram:T2",
        sourceId: "T2",
        mode: "tram",
        shortName: "T2",
        longName: "Konak Tramvayı",
        operator: "Tram İzmir",
        origin: "official",
        provenanceId: "src:tram",
      },
    ],
    calendars: [],
    patterns: [
      {
        id: "metro:M1:0",
        routeId: "metro:M1",
        directionId: 0,
        headsign: "Halkapınar",
        serviceIds: [],
        stops: [
          {
            stopId: "metro:1",
            sequence: 0,
            distanceFromPrevMeters: null,
            distanceOrigin: "none",
            travelTimeFromPrevSec: null,
            travelTimeOrigin: "none",
          },
          {
            stopId: "metro:2",
            sequence: 1,
            distanceFromPrevMeters: 6200,
            distanceOrigin: "official",
            travelTimeFromPrevSec: 420,
            travelTimeOrigin: "official",
          },
          {
            stopId: "metro:3",
            sequence: 2,
            distanceFromPrevMeters: 4100,
            distanceOrigin: "official",
            travelTimeFromPrevSec: null,
            travelTimeOrigin: "none",
          },
        ],
        geometryOrigin: "none",
        origin: "official",
        provenanceId: "src:metro",
      },
      {
        id: "tram:T2:0",
        routeId: "tram:T2",
        directionId: 0,
        headsign: "Alsancak Gar",
        serviceIds: [],
        stops: [
          {
            stopId: "tram:10",
            sequence: 0,
            distanceFromPrevMeters: null,
            distanceOrigin: "none",
            travelTimeFromPrevSec: null,
            travelTimeOrigin: "none",
          },
          {
            stopId: "tram:11",
            sequence: 1,
            distanceFromPrevMeters: 2800,
            distanceOrigin: "official",
            travelTimeFromPrevSec: 300,
            travelTimeOrigin: "estimated",
          },
        ],
        geometryOrigin: "none",
        origin: "official",
        provenanceId: "src:tram",
      },
    ],
    trips: [],
    frequencies: [],
    transfers: [
      {
        id: "tr:konak-metro-tram",
        fromStopId: "metro:2",
        toStopId: "tram:10",
        transferType: "curated_walk",
        walkDistanceMeters: 180,
        walkTimeSec: 180,
        bidirectional: true,
        verificationStatus: "field_verified",
        source: "manual_curation",
        confidence: "high",
        origin: "manual_curated",
      },
      {
        id: "tr:unverified-test",
        fromStopId: "metro:3",
        toStopId: "tram:11",
        transferType: "curated_walk",
        walkDistanceMeters: 400,
        walkTimeSec: 360,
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

describe("buildTransportGraph", () => {
  it("builds directed route edges without inferring reverse edges", () => {
    const graph = buildTransportGraph(createBaseSnapshot());

    expect(graph.nodes.size).toBe(6);

    const fromMetro1 = graph.outgoing.get("metro:1") ?? [];
    expect(fromMetro1).toHaveLength(1);
    expect(fromMetro1[0]?.to).toBe("metro:2");
    expect(fromMetro1[0]?.kind).toBe("route");

    // Reverse direction must not be inferred
    const fromMetro2ToMetro1 = (graph.outgoing.get("metro:2") ?? []).filter(
      (e) => e.to === "metro:1",
    );
    expect(fromMetro2ToMetro1).toHaveLength(0);
  });

  it("preserves explicit cost basis and estimation flags", () => {
    const graph = buildTransportGraph(createBaseSnapshot());

    const edgeOfficial = graph.edges.find((e) => e.id === "route:metro:M1:0:0");
    expect(edgeOfficial?.cost).toEqual({
      value: 420,
      unit: "seconds",
      basis: "source_timetable",
      isEstimated: false,
    });

    const edgeFallback = graph.edges.find((e) => e.id === "route:metro:M1:0:1");
    expect(edgeFallback?.cost).toEqual({
      value: 1,
      unit: "game_points",
      basis: "game_balance",
      isEstimated: true,
    });

    const edgeEstimated = graph.edges.find((e) => e.id === "route:tram:T2:0:0");
    expect(edgeEstimated?.cost).toEqual({
      value: 300,
      unit: "seconds",
      basis: "observed_estimate",
      isEstimated: true,
    });
  });

  it("handles bidirectional verified transfers and excludes unverified_manual by default", () => {
    const snapshot = createBaseSnapshot();
    const graph = buildTransportGraph(snapshot);

    const transferEdges = graph.edges.filter((e) => e.kind === "transfer");
    expect(transferEdges.map((e) => e.id)).toEqual([
      "transfer:tr:konak-metro-tram:fwd",
      "transfer:tr:konak-metro-tram:rev",
    ]);
    expect(graph.skippedTransfers).toHaveLength(1);
    expect(graph.skippedTransfers[0]?.transferId).toBe("tr:unverified-test");

    const withUnverified = buildTransportGraph(snapshot, { includeUnverifiedTransfers: true });
    const allTransferEdges = withUnverified.edges.filter((e) => e.kind === "transfer");
    expect(allTransferEdges.map((e) => e.id)).toEqual([
      "transfer:tr:konak-metro-tram:fwd",
      "transfer:tr:konak-metro-tram:rev",
      "transfer:tr:unverified-test:fwd",
    ]);
  });

  it("supports multiple route edges between the same stop pair", () => {
    const snapshot = createBaseSnapshot();
    snapshot.patterns.push({
      id: "metro:M1:express",
      routeId: "metro:M1",
      directionId: 0,
      headsign: "Halkapınar Express",
      serviceIds: [],
      stops: [
        {
          stopId: "metro:1",
          sequence: 0,
          distanceFromPrevMeters: null,
          distanceOrigin: "none",
          travelTimeFromPrevSec: null,
          travelTimeOrigin: "none",
        },
        {
          stopId: "metro:2",
          sequence: 1,
          distanceFromPrevMeters: 6200,
          distanceOrigin: "official",
          travelTimeFromPrevSec: 360,
          travelTimeOrigin: "official",
        },
      ],
      geometryOrigin: "none",
      origin: "official",
      provenanceId: "src:metro",
    });

    const graph = buildTransportGraph(snapshot);
    const edges = (graph.outgoing.get("metro:1") ?? []).filter((e) => e.to === "metro:2");
    expect(edges).toHaveLength(2);
    expect(edges.map((e) => e.id)).toEqual(["route:metro:M1:0:0", "route:metro:M1:express:0"]);
  });

  it("produces deterministic output regardless of input order", () => {
    const a = createBaseSnapshot();
    const b = createBaseSnapshot();
    b.stops.reverse();
    b.patterns.reverse();
    b.transfers.reverse();

    const graphA = buildTransportGraph(a);
    const graphB = buildTransportGraph(b);

    expect(graphA.edges).toEqual(graphB.edges);
    expect(validateTransportGraph(graphA)).toEqual(validateTransportGraph(graphB));
  });
});

describe("validateTransportGraph", () => {
  it("reports isolated stops, source/sink stops, mode counts, and connected components", () => {
    const graph = buildTransportGraph(createBaseSnapshot());
    const report = validateTransportGraph(graph);

    expect(report.valid).toBe(true);
    expect(report.errors).toHaveLength(0);
    expect(report.nodeCount).toBe(6);
    expect(report.routeEdgeCount).toBe(3);
    expect(report.transferEdgeCount).toBe(2);
    expect(report.modeCounts.metro).toEqual({ nodes: 4, routeEdges: 2 });
    expect(report.modeCounts.tram).toEqual({ nodes: 2, routeEdges: 1 });
    expect(report.isolatedStopIds).toEqual(["metro:99"]);
    expect(report.sourceOnlyStopIds).toEqual(["metro:1"]);
    expect(report.sinkOnlyStopIds).toEqual(["metro:3", "tram:11"]);
    expect(report.weaklyConnectedComponents.count).toBe(2);
    expect(report.weaklyConnectedComponents.largestSize).toBe(5);
    expect(report.warnings.map((w) => w.code)).toEqual([
      "ISOLATED_STOPS_PRESENT",
      "MULTIPLE_CONNECTED_COMPONENTS",
    ]);
  });

  it("flags structural graph errors such as self-edges and dangling nodes", () => {
    const graph = buildTransportGraph(createBaseSnapshot());
    const brokenGraph = {
      ...graph,
      edges: [
        ...graph.edges,
        {
          id: "route:broken:self",
          kind: "route" as const,
          from: "metro:1",
          to: "metro:1",
          routeId: "metro:M1",
          patternId: "metro:M1:0",
          mode: "metro" as const,
          directionId: 0 as const,
          sequenceIndex: 0,
          distanceMeters: null,
          travelTimeSec: null,
          cost: { value: -5, unit: "seconds" as const, basis: "unknown" as const, isEstimated: true },
        },
        {
          id: "route:broken:dangling",
          kind: "route" as const,
          from: "metro:1",
          to: "metro:missing",
          routeId: "metro:M1",
          patternId: "metro:M1:0",
          mode: "metro" as const,
          directionId: 0 as const,
          sequenceIndex: 1,
          distanceMeters: null,
          travelTimeSec: null,
          cost: { value: 1, unit: "game_points" as const, basis: "game_balance" as const, isEstimated: true },
        },
      ],
    };

    const report = validateTransportGraph(brokenGraph);
    expect(report.valid).toBe(false);
    expect(report.errors.map((e) => e.code)).toEqual([
      "SELF_EDGE",
      "INVALID_EDGE_COST",
      "DANGLING_TO_NODE",
    ]);
  });
});
