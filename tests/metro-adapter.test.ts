import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { buildMetroSnapshotSlice, type MetroGtfsFiles } from "../src/adapters/metro/index.js";
import {
  validateTransitSnapshot,
  type SourceProvenance,
  type TransitSnapshot,
} from "../src/transit-schema/index.js";

const FIXTURE_DIR = resolve(process.cwd(), "tests/fixtures/metro");

function loadMetroGtfsFixture(): MetroGtfsFiles {
  return {
    agency: readFileSync(resolve(FIXTURE_DIR, "agency.txt"), "utf8"),
    stops: readFileSync(resolve(FIXTURE_DIR, "stops.txt"), "utf8"),
    routes: readFileSync(resolve(FIXTURE_DIR, "routes.txt"), "utf8"),
    trips: readFileSync(resolve(FIXTURE_DIR, "trips.txt"), "utf8"),
    stopTimes: readFileSync(resolve(FIXTURE_DIR, "stop_times.txt"), "utf8"),
    calendar: readFileSync(resolve(FIXTURE_DIR, "calendar.txt"), "utf8"),
    calendarDates: readFileSync(resolve(FIXTURE_DIR, "calendar_dates.txt"), "utf8"),
    feedInfo: readFileSync(resolve(FIXTURE_DIR, "feed_info.txt"), "utf8"),
  };
}

const GTFS_PROVENANCE: SourceProvenance = {
  sourceId: "metro-gtfs-2026-07-09",
  url: "https://www.izmirmetro.com.tr/gtfs/rail-metro-gtfs.zip",
  publisher: "METRO İZMİR",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: "2026-10-26T12:04:33.000Z",
  sha256: "fixture-sha256",
};

const OPENAPI_PROVENANCE: SourceProvenance = {
  sourceId: "metro-openapi",
  url: "https://openapi.izmir.bel.tr/api/metro/istasyonlar",
  publisher: "İzmir Büyükşehir Belediyesi",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: null,
  sha256: "openapi-sha256",
};

describe("Metro GTFS + OpenAPI adapter", () => {
  it("reconstructs all 24 stops, 2 routes, 3 calendars, and 4 directed patterns from authentic Metro GTFS fixtures", () => {
    const result = buildMetroSnapshotSlice({
      gtfs: loadMetroGtfsFixture(),
      gtfsProvenance: GTFS_PROVENANCE,
    });

    expect(result.stops).toHaveLength(24);
    expect(result.routes).toHaveLength(2);
    expect(result.calendars).toHaveLength(3);
    expect(result.patterns).toHaveLength(4);
    expect(result.trips).toHaveLength(8);
    expect(result.transfers).toEqual([]);
    expect(result.quarantine).toEqual([]);

    // Verify directed patterns are NOT collapsed: two 24-stop full patterns + two 17-stop short-turns
    const patternSummary = result.patterns
      .map((p) => ({ routeId: p.routeId, dir: p.directionId, stops: p.stops.length }))
      .sort((a, b) => a.routeId.localeCompare(b.routeId) || b.stops - a.stops);
    expect(patternSummary).toEqual([
      { routeId: "metro:1", dir: 0, stops: 24 },
      { routeId: "metro:1", dir: 0, stops: 17 },
      { routeId: "metro:2", dir: 1, stops: 24 },
      { routeId: "metro:2", dir: 1, stops: 17 },
    ]);

    // Verify official travel times extracted directly from stop_times
    const fullDir0 = result.patterns.find((p) => p.routeId === "metro:1" && p.stops.length === 24)!;
    expect(fullDir0.stops[0]!.stopId).toBe("metro:12");
    expect(fullDir0.stops[1]!.stopId).toBe("metro:11");
    expect(fullDir0.stops[1]!.travelTimeFromPrevSec).toBe(120);
    expect(fullDir0.stops[1]!.travelTimeOrigin).toBe("official");

    // Verify missing optional files are explicitly reported
    expect(result.report.missingSources).toContain("shapes.txt");
    expect(result.report.missingSources).toContain("transfers.txt");

    // Full snapshot validation passes with 0 errors
    const snapshot: TransitSnapshot = {
      schemaVersion: "1.0.0",
      datasetVersion: "izmir-metro-fixture-1",
      generatedAt: "2026-12-20T00:00:00.000Z",
      city: "izmir",
      provenance: result.provenance,
      stops: result.stops,
      routes: result.routes,
      calendars: result.calendars,
      patterns: result.patterns,
      trips: result.trips,
      frequencies: result.frequencies,
      transfers: result.transfers,
      quarantine: result.quarantine,
      dataQuality: [result.report],
    };
    const validation = validateTransitSnapshot(snapshot);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
  });

  it("cross-checks OpenAPI distances (tagged inferred), frequencies (tagged official), and reports unmatched IDs", () => {
    const result = buildMetroSnapshotSlice({
      gtfs: loadMetroGtfsFixture(),
      gtfsProvenance: GTFS_PROVENANCE,
      openApi: {
        provenance: OPENAPI_PROVENANCE,
        stations: [
          { IstasyonId: 12, Adi: "Evka - 3", Enlem: 38.4656, Boylam: 27.2289, AktifMi: true, Sira: 1 },
          { IstasyonId: 999, Adi: "Ghost Station", Enlem: 38.4, Boylam: 27.1, AktifMi: true, Sira: 99 },
        ],
        distances: [
          { ISTASYON_ID: 1, ISTASYON_ADI: "KAYMAKAMLIK", ISTASYON_SIRASI: 1, MESAFE: 0 },
          { ISTASYON_ID: 2, ISTASYON_ADI: "100. YIL CUMHURİYET ŞEHİTLİK", ISTASYON_SIRASI: 2, MESAFE: 858 },
          { ISTASYON_ID: 99, ISTASYON_ADI: "UNKNOWN STATION", ISTASYON_SIRASI: 99, MESAFE: 500 },
        ],
        frequencies: [
          { SeferId: 1069, Aralik: 7.5, BaslangicSaati: "06:00:00", BitisSaati: "06:30:00", Sira: 1, TarifeId: 1 },
        ],
      },
    });

    // Matched distance between Kaymakamlık (24) and 100. Yıl (23) tagged as "inferred"
    const fullDir1 = result.patterns.find((p) => p.routeId === "metro:2" && p.stops.length === 24)!;
    expect(fullDir1.stops[1]!.stopId).toBe("metro:23");
    expect(fullDir1.stops[1]!.distanceFromPrevMeters).toBe(858);
    expect(fullDir1.stops[1]!.distanceOrigin).toBe("inferred");

    // Frequencies mapped to both 24-stop full patterns
    expect(result.frequencies).toHaveLength(2);
    expect(result.frequencies[0]!.headwaySec).toBe(450);
    expect(result.frequencies[0]!.origin).toBe("official");

    // Unmatched OpenAPI station 999 & unmatched distance row 99 explicitly reported
    expect(result.report.unmatchedIds.some((u) => u.id === "999" && u.entityType === "stop")).toBe(true);
    expect(result.report.unmatchedIds.some((u) => u.id === "99" && u.entityType === "distance")).toBe(true);
    expect(result.quarantine.some((q) => q.code === "UNMATCHED_DISTANCE_STATION")).toBe(true);
  });

  it("quarantines malformed stops, orphan stop_times, invalid times, and bad calendar_dates without silent drops", () => {
    const gtfs = loadMetroGtfsFixture();
    gtfs.stops += "\n999,,OutOfBounds,41.0082,28.9784,0\n12,,DuplicateEvka,38.4656,27.2289,0\n";
    gtfs.calendarDates += "\nUNKNOWN_SVC,20261029,2\n";
    gtfs.trips += "\n1,WEEKDAY,BAD_DIR_TRIP,Headsign,9,1\n";
    gtfs.stopTimes += "\nORPHAN_TRIP,06:00:00,06:00:00,12,1\n";

    const result = buildMetroSnapshotSlice({
      gtfs,
      gtfsProvenance: GTFS_PROVENANCE,
    });

    const codes = result.quarantine.map((q) => q.code);
    expect(codes).toContain("INVALID_COORDINATE");
    expect(codes).toContain("DUPLICATE_STOP_ID");
    expect(codes).toContain("INVALID_CALENDAR_EXCEPTION");
    expect(codes).toContain("INVALID_DIRECTION_ID");
    expect(codes).toContain("ORPHAN_STOP_TIMES");
    expect(result.report.counts.stops.quarantined).toBe(2);
    expect(result.report.counts.trips.quarantined).toBe(1);
  });
});
