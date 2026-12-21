import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { buildEshotSnapshotSlice, type EshotGtfsFiles } from "../src/adapters/eshot/index.js";
import {
  buildIzbanSnapshotSlice,
  type IzbanApiDistance,
  type IzbanApiScheduleRow,
  type IzbanApiStation,
} from "../src/adapters/izban/index.js";
import { buildMetroSnapshotSlice, type MetroGtfsFiles } from "../src/adapters/metro/index.js";
import { buildTramvaySnapshotSlice, type TramvayGtfsFiles } from "../src/adapters/tramvay/index.js";
import {
  buildVapurSnapshotSlice,
  type VapurApiDay,
  type VapurApiPier,
  type VapurPairDaySchedule,
} from "../src/adapters/vapur/index.js";
import { combineSnapshotSlices } from "../src/snapshot/index.js";
import {
  applyCuratedTransfers,
  expandDirectedTransfers,
  isValidIsoDateOrTimestamp,
  type CuratedTransferEntry,
  type CuratedTransferRegistry,
} from "../src/transfers/index.js";
import type { SourceProvenance, TransitSnapshot } from "../src/transit-schema/index.js";

function loadGtfs(subDir: string): MetroGtfsFiles & TramvayGtfsFiles {
  const dir = resolve(process.cwd(), "tests/fixtures", subDir);
  return {
    agency: readFileSync(resolve(dir, "agency.txt"), "utf8"),
    stops: readFileSync(resolve(dir, "stops.txt"), "utf8"),
    routes: readFileSync(resolve(dir, "routes.txt"), "utf8"),
    trips: readFileSync(resolve(dir, "trips.txt"), "utf8"),
    stopTimes: readFileSync(resolve(dir, "stop_times.txt"), "utf8"),
    calendar: readFileSync(resolve(dir, "calendar.txt"), "utf8"),
    calendarDates: readFileSync(resolve(dir, "calendar_dates.txt"), "utf8"),
    feedInfo: readFileSync(resolve(dir, "feed_info.txt"), "utf8"),
  };
}

function loadEshotGtfs(): EshotGtfsFiles {
  const dir = resolve(process.cwd(), "tests/fixtures/eshot");
  return {
    agency: readFileSync(resolve(dir, "agency.txt"), "utf8"),
    stops: readFileSync(resolve(dir, "stops.txt"), "utf8"),
    routes: readFileSync(resolve(dir, "routes.txt"), "utf8"),
    trips: readFileSync(resolve(dir, "trips.txt"), "utf8"),
    stopTimes: readFileSync(resolve(dir, "stop_times.txt"), "utf8"),
    calendar: readFileSync(resolve(dir, "calendar.txt"), "utf8"),
    shapes: readFileSync(resolve(dir, "shapes.txt"), "utf8"),
  };
}

const BASE_PROV: SourceProvenance = {
  sourceId: "base",
  url: "https://acikveri.bizizmir.com/",
  publisher: "İzmir Büyükşehir Belediyesi",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: null,
  sha256: "test-sha256",
};

function buildFiveModeFixtureSnapshot(): TransitSnapshot {
  const izbanDir = resolve(process.cwd(), "tests/fixtures/izban");
  const vapurDir = resolve(process.cwd(), "tests/fixtures/vapur");

  const metro = buildMetroSnapshotSlice({
    gtfs: loadGtfs("metro"),
    gtfsProvenance: { ...BASE_PROV, sourceId: "metro-gtfs" },
  });
  const tramvay = buildTramvaySnapshotSlice({
    gtfs: loadGtfs("tramvay"),
    gtfsProvenance: { ...BASE_PROV, sourceId: "tramvay-gtfs" },
  });
  const izban = buildIzbanSnapshotSlice({
    stations: JSON.parse(readFileSync(resolve(izbanDir, "stations.json"), "utf8")) as IzbanApiStation[],
    distances: JSON.parse(readFileSync(resolve(izbanDir, "distances.json"), "utf8")) as IzbanApiDistance[],
    schedulesByPair: JSON.parse(readFileSync(resolve(izbanDir, "schedules-sample.json"), "utf8")) as Record<
      string,
      IzbanApiScheduleRow[]
    >,
    stationsProvenance: { ...BASE_PROV, sourceId: "izban-openapi" },
  });
  const vapur = buildVapurSnapshotSlice({
    piers: JSON.parse(readFileSync(resolve(vapurDir, "piers.json"), "utf8")) as VapurApiPier[],
    operatingDays: JSON.parse(readFileSync(resolve(vapurDir, "days.json"), "utf8")) as VapurApiDay[],
    schedules: JSON.parse(readFileSync(resolve(vapurDir, "schedules-sample.json"), "utf8")) as VapurPairDaySchedule[],
    piersProvenance: { ...BASE_PROV, sourceId: "vapur-openapi" },
  });
  const eshot = buildEshotSnapshotSlice({
    gtfs: loadEshotGtfs(),
    gtfsProvenance: { ...BASE_PROV, sourceId: "eshot-gtfs" },
  });

  return combineSnapshotSlices(
    { datasetVersion: "izmir-5mode-fixture", generatedAt: "2026-12-20T00:00:00.000Z" },
    [metro, tramvay, izban, vapur, eshot],
  ).snapshot;
}

function loadRealRegistry(): CuratedTransferRegistry {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), "data/transfers/izmir-transfers.json"), "utf8"),
  ) as CuratedTransferRegistry;
}

describe("Curated Transfer Registry", () => {
  const baseSnapshot = buildFiveModeFixtureSnapshot();

  it("validates all curated candidates against the 5-mode snapshot, promotes verified hubs, and excludes unverified (fail-closed)", () => {
    const registry = loadRealRegistry();
    expect(registry.entries).toHaveLength(15);

    const res = applyCuratedTransfers(baseSnapshot, registry);
    expect(res.validation.valid).toBe(true);
    expect(res.validation.errors).toEqual([]);
    expect(res.issues).toEqual([]);
    expect(res.quarantine).toEqual([]);
    expect(res.promotedTransfers).toHaveLength(12);
    expect(res.snapshot.transfers).toHaveLength(12);
    expect(res.excludedUnverified).toHaveLength(3);
  });

  it("promotes official_verified and field_verified entries with provenance and expands directed/bidirectional edges", () => {
    const registry: CuratedTransferRegistry = {
      ...loadRealRegistry(),
      entries: [
        {
          id: "tr:halkapinar:metro-6:izban-21",
          hub: "Halkapınar",
          fromStopId: "metro:6",
          toStopId: "izban:21",
          transferType: "cross_platform",
          bidirectional: true,
          walkDistanceMeters: null,
          walkTimeSec: null,
          verificationStatus: "official_verified",
          source: "openapi",
          confidence: "high",
          origin: "official",
          evidence: {
            evidenceType: "official_source",
            references: ["https://www.izmirmetro.com.tr/"],
            verifiedAt: "2026-12-20",
            notes: "Official Metro/İZBAN transfer",
          },
        },
        {
          id: "tr:konak:metro-2:tram-7:fwd",
          hub: "Konak",
          fromStopId: "metro:2",
          toStopId: "tram:7",
          transferType: "curated_walk",
          bidirectional: false,
          walkDistanceMeters: 180,
          walkTimeSec: 150,
          verificationStatus: "field_verified",
          source: "manual_curation",
          confidence: "medium",
          origin: "manual_curated",
          evidence: {
            evidenceType: "field_survey",
            references: ["field-survey-2026-12-20"],
            verifiedAt: "2026-12-20T01:00:00Z",
            notes: "Field-verified Konak exit to tram",
          },
        },
        {
          id: "tr:konak:tram-7:metro-2:rev",
          hub: "Konak",
          fromStopId: "tram:7",
          toStopId: "metro:2",
          transferType: "curated_walk",
          bidirectional: false,
          walkDistanceMeters: 195,
          walkTimeSec: 165,
          verificationStatus: "field_verified",
          source: "manual_curation",
          confidence: "medium",
          origin: "manual_curated",
          evidence: {
            evidenceType: "field_survey",
            references: ["field-survey-2026-12-20"],
            verifiedAt: "2026-12-20",
            notes: "Independent reverse direction",
          },
        },
      ],
    };

    const res = applyCuratedTransfers(baseSnapshot, registry);
    expect(res.validation.valid).toBe(true);
    expect(res.issues).toEqual([]);
    expect(res.promotedTransfers).toHaveLength(3);
    expect(res.snapshot.transfers).toHaveLength(3);
    expect(res.snapshot.transfers.every((t) => t.provenanceId === registry.provenance.sourceId)).toBe(true);
    expect(res.snapshot.provenance.some((p) => p.sourceId === registry.provenance.sourceId)).toBe(true);

    // Bidirectional expands to 2 directed edges; two independent directed entries emit 1 each -> 4 total
    const edges = expandDirectedTransfers(res.snapshot.transfers);
    expect(edges).toHaveLength(4);
    expect(edges.map((e) => `${e.fromStopId}->${e.toStopId}`)).toEqual([
      "izban:21->metro:6",
      "metro:2->tram:7",
      "metro:6->izban:21",
      "tram:7->metro:2",
    ]);

    // Determinism regardless of input order
    const reversed = applyCuratedTransfers(baseSnapshot, {
      ...registry,
      entries: [...registry.entries].reverse(),
    });
    expect(JSON.stringify(res.snapshot)).toBe(JSON.stringify(reversed.snapshot));
  });

  it("rejects directed-pair conflicts after expanding bidirectional entries", () => {
    const baseEntry: CuratedTransferEntry = {
      id: "tr:a",
      hub: "Halkapınar",
      fromStopId: "metro:6",
      toStopId: "izban:21",
      transferType: "cross_platform",
      bidirectional: true,
      walkDistanceMeters: null,
      walkTimeSec: null,
      verificationStatus: "field_verified",
      source: "manual_curation",
      confidence: "high",
      origin: "manual_curated",
      evidence: {
        evidenceType: "field_survey",
        references: ["survey-1"],
        verifiedAt: "2026-12-20",
        notes: "Bidirectional",
      },
    };
    const conflictingReverse: CuratedTransferEntry = {
      ...baseEntry,
      id: "tr:b",
      fromStopId: "izban:21",
      toStopId: "metro:6",
      bidirectional: false,
    };

    const res = applyCuratedTransfers(baseSnapshot, {
      ...loadRealRegistry(),
      entries: [baseEntry, conflictingReverse],
    });

    expect(res.promotedTransfers).toHaveLength(1);
    expect(res.issues.some((i) => i.code === "CONFLICTING_DIRECTED_TRANSFER")).toBe(true);
    expect(res.quarantine.some((q) => q.code === "CONFLICTING_DIRECTED_TRANSFER")).toBe(true);
  });

  it("enforces evidence, ISO date, confidence consistency, dangling stops, self-transfers, and provenance fail-closed", () => {
    expect(isValidIsoDateOrTimestamp("2024-02-29")).toBe(true);
    expect(isValidIsoDateOrTimestamp("2025-02-29")).toBe(false);
    expect(isValidIsoDateOrTimestamp("2026-12-20T01:02:03Z")).toBe(true);
    expect(isValidIsoDateOrTimestamp("not-a-date")).toBe(false);

    const badEntries: CuratedTransferEntry[] = [
      // official_verified with manual_curation & missing refs & low confidence
      {
        id: "tr:bad-official",
        hub: "Halkapınar",
        fromStopId: "metro:6",
        toStopId: "izban:21",
        transferType: "cross_platform",
        bidirectional: true,
        walkDistanceMeters: null,
        walkTimeSec: null,
        verificationStatus: "official_verified",
        source: "manual_curation",
        confidence: "low",
        origin: "manual_curated",
        evidence: { evidenceType: "field_survey", references: [], verifiedAt: "2025-02-29", notes: "" },
      },
      // unverified_manual claiming high confidence
      {
        id: "tr:bad-unverified-conf",
        hub: "Konak",
        fromStopId: "metro:2",
        toStopId: "tram:7",
        transferType: "curated_walk",
        bidirectional: true,
        walkDistanceMeters: null,
        walkTimeSec: null,
        verificationStatus: "unverified_manual",
        source: "manual_curation",
        confidence: "high",
        origin: "manual_curated",
        evidence: { evidenceType: "none", references: [], verifiedAt: null, notes: "" },
      },
      // dangling stop + self-transfer
      {
        id: "tr:dangling-self",
        hub: "Ghost",
        fromStopId: "metro:99999",
        toStopId: "metro:99999",
        transferType: "curated_walk",
        bidirectional: false,
        walkDistanceMeters: -5,
        walkTimeSec: null,
        verificationStatus: "unverified_manual",
        source: "manual_curation",
        confidence: "low",
        origin: "manual_curated",
        evidence: { evidenceType: "none", references: [], verifiedAt: null, notes: "" },
      },
    ];

    const res = applyCuratedTransfers(baseSnapshot, {
      ...loadRealRegistry(),
      entries: badEntries,
    });
    expect(res.promotedTransfers).toEqual([]);
    expect(res.snapshot.transfers).toEqual([]);
    expect(res.quarantine).toHaveLength(3);

    const codes = res.issues.map((i) => i.code);
    expect(codes).toContain("INVALID_TRANSFER_VERIFICATION_CLAIM");
    expect(codes).toContain("MISSING_OFFICIAL_EVIDENCE");
    expect(codes).toContain("INVALID_VERIFIED_AT");
    expect(codes).toContain("INCONSISTENT_CONFIDENCE_VERIFICATION");
    expect(codes).toContain("DANGLING_STOP_REF");
    expect(codes).toContain("SELF_TRANSFER");
    expect(codes).toContain("INVALID_WALK_METRIC");

    // Missing registry provenance fails closed
    const noProvRes = applyCuratedTransfers(baseSnapshot, {
      ...loadRealRegistry(),
      provenance: { ...loadRealRegistry().provenance, sourceId: "" },
    });
    expect(noProvRes.promotedTransfers).toEqual([]);
    expect(noProvRes.issues[0]?.code).toBe("INVALID_REGISTRY_PROVENANCE");
  });
});
