import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import { buildTramvaySnapshotSlice, type TramvayGtfsFiles } from "../src/adapters/tramvay/index.js";
import {
  validateTransitSnapshot,
  type SourceProvenance,
  type TransitSnapshot,
} from "../src/transit-schema/index.js";

const FIXTURE_DIR = resolve(process.cwd(), "tests/fixtures/tramvay");

function loadTramvayGtfsFixture(): TramvayGtfsFiles {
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
  sourceId: "tramvay-gtfs-2026-07-16",
  url: "https://www.tramizmir.com/gtfs/rail-tramizmir-gtfs.zip",
  publisher: "İzmir Tramvay",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: "2026-10-26T12:09:01.000Z",
  sha256: "tramvay-fixture-sha256",
};

const OPENAPI_PROVENANCE: SourceProvenance = {
  sourceId: "tramvay-openapi",
  url: "https://openapi.izmir.bel.tr/api/tramvay/hatlar",
  publisher: "İzmir Büyükşehir Belediyesi",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: null,
  sha256: "tramvay-openapi-sha256",
};

describe("Tramvay GTFS + OpenAPI adapter", () => {
  it("reconstructs 53 stops, 5 routes, 3 calendars, 8 asymmetric directed patterns, and >=24:00:00 trips", () => {
    const result = buildTramvaySnapshotSlice({
      gtfs: loadTramvayGtfsFixture(),
      gtfsProvenance: GTFS_PROVENANCE,
    });

    expect(result.stops).toHaveLength(53);
    expect(result.routes).toHaveLength(5);
    expect(result.calendars).toHaveLength(3);
    expect(result.patterns).toHaveLength(8);
    expect(result.trips).toHaveLength(16);
    expect(result.transfers).toEqual([]);
    expect(result.quarantine).toEqual([]);

    // Verify asymmetric directed patterns are preserved without collapsing
    const patternSummary = result.patterns.map((p) => ({
      routeId: p.routeId,
      dir: p.directionId,
      stops: p.stops.length,
    }));
    expect(patternSummary).toContainEqual({ routeId: "tram:KONAK", dir: 0, stops: 17 });
    expect(patternSummary).toContainEqual({ routeId: "tram:KONAK", dir: 1, stops: 18 });
    expect(patternSummary).toContainEqual({ routeId: "tram:KARSIYAKA", dir: 0, stops: 13 });
    expect(patternSummary).toContainEqual({ routeId: "tram:KARSIYAKA", dir: 1, stops: 13 });
    expect(patternSummary).toContainEqual({ routeId: "tram:CIGLI_IC", dir: 0, stops: 13 });
    expect(patternSummary).toContainEqual({ routeId: "tram:CIGLI_DIS", dir: 0, stops: 14 });
    expect(patternSummary).toContainEqual({ routeId: "tram:TURUNCU", dir: 0, stops: 3 });
    expect(patternSummary).toContainEqual({ routeId: "tram:TURUNCU", dir: 1, stops: 3 });

    // Verify >=24:00:00 post-midnight timestamps preserved
    const hasPostMidnight = result.trips.some((t) =>
      t.stopTimes.some((st) => st.arrivalTime >= "24:00:00" || st.departureTime >= "24:00:00"),
    );
    expect(hasPostMidnight).toBe(true);

    // Verify official per-segment travel times & missing geometry
    const konakDir0 = result.patterns.find((p) => p.routeId === "tram:KONAK" && p.directionId === 0)!;
    expect(konakDir0.stops[1]!.travelTimeFromPrevSec).toBeGreaterThan(0);
    expect(konakDir0.stops[1]!.travelTimeOrigin).toBe("official");
    expect(konakDir0.geometryOrigin).toBe("none");
    expect(result.report.missingSources).toContain("shapes.txt");
    expect(result.report.missingSources).toContain("transfers.txt");

    // Full snapshot validation passes with 0 errors
    const snapshot: TransitSnapshot = {
      schemaVersion: "1.0.0",
      datasetVersion: "izmir-tramvay-fixture-1",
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

  it("produces byte-identical deterministic output for identical inputs", () => {
    const gtfs = loadTramvayGtfsFixture();
    const run1 = buildTramvaySnapshotSlice({ gtfs, gtfsProvenance: GTFS_PROVENANCE });
    const run2 = buildTramvaySnapshotSlice({ gtfs, gtfsProvenance: GTFS_PROVENANCE });
    expect(JSON.stringify(run1)).toBe(JSON.stringify(run2));
  });

  it("cross-checks OpenAPI stations, distances (inferred), frequencies (official), and reports mismatches", () => {
    const result = buildTramvaySnapshotSlice({
      gtfs: loadTramvayGtfsFixture(),
      gtfsProvenance: GTFS_PROVENANCE,
      openApi: {
        provenance: OPENAPI_PROVENANCE,
        stationsByHat: {
          7: [
            { IstasyonId: 38, Adi: "Ataşehir", Enlem: 38.481, Boylam: 27.068 },
            { IstasyonId: 37, Adi: "Çevre Yolu", Enlem: 38.478, Boylam: 27.069 },
            { IstasyonId: 36, Adi: "Mavişehir", Enlem: 38.475, Boylam: 27.067 },
          ],
          99: [{ IstasyonId: 999, Adi: "Ghost Tram Stop", Enlem: 38.4, Boylam: 27.1 }],
        },
        frequenciesByHat: {
          7: [{ Sira: 1, BaslangicSaati: "06:00:00", BitisSaati: "07:00:00", Aralik: 15, TarifeId: 1, SeferId: 7 }],
        },
        distancesByLine: {
          karsiyaka: [
            { ISTASYON_ID: 1, ISTASYON_ADI: "ALAYBEY", ISTASYON_SIRASI: 0, MESAFE: 0 },
            { ISTASYON_ID: 2, ISTASYON_ADI: "KARŞIYAKA İSKELE", ISTASYON_SIRASI: 1, MESAFE: 990 },
            { ISTASYON_ID: 99, ISTASYON_ADI: "UNKNOWN TRAM STOP", ISTASYON_SIRASI: 2, MESAFE: 500 },
          ],
        },
      },
    });

    const kskDir0 = result.patterns.find((p) => p.routeId === "tram:KARSIYAKA" && p.directionId === 0)!;
    expect(kskDir0.stops[1]!.distanceFromPrevMeters).toBe(990);
    expect(kskDir0.stops[1]!.distanceOrigin).toBe("inferred");

    expect(result.frequencies).toHaveLength(1);
    expect(result.frequencies[0]!.headwaySec).toBe(900);
    expect(result.frequencies[0]!.origin).toBe("official");

    expect(result.report.unmatchedIds.some((u) => u.id === "999" && u.entityType === "stop")).toBe(true);
    expect(result.report.unmatchedIds.some((u) => u.id === "HatId:99" && u.entityType === "pattern")).toBe(true);
    expect(result.quarantine.some((q) => q.code === "UNMATCHED_DISTANCE_STATION")).toBe(true);
  });

  it("quarantines malformed stops, orphan stop_times, invalid times, and bad calendar_dates without silent drops", () => {
    const gtfs = loadTramvayGtfsFixture();
    gtfs.stops += "\n999,OutOfBounds,41.0082,28.9784,0\n1,DuplicateHalkapinar,38.433952,27.171507,0\n";
    gtfs.calendarDates += "\nUNKNOWN_SVC,20261029,2\n";
    gtfs.trips += "\nKONAK,WEEKDAY,BAD_DIR_TRIP,Fahrettin Altay,9,1\n";
    gtfs.stopTimes += "\nORPHAN_TRIP,06:00:00,06:00:00,1,1\n";

    const result = buildTramvaySnapshotSlice({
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
