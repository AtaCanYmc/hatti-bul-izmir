import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import {
  buildIzbanSnapshotSlice,
  type IzbanApiDistance,
  type IzbanApiScheduleRow,
  type IzbanApiStation,
} from "../src/adapters/izban/index.js";
import { buildMetroSnapshotSlice, type MetroGtfsFiles } from "../src/adapters/metro/index.js";
import { buildTramvaySnapshotSlice, type TramvayGtfsFiles } from "../src/adapters/tramvay/index.js";
import { combineSnapshotSlices } from "../src/snapshot/index.js";
import {
  validateTransitSnapshot,
  type SourceProvenance,
  type TransitSnapshot,
} from "../src/transit-schema/index.js";

const IZBAN_DIR = resolve(process.cwd(), "tests/fixtures/izban");

function loadIzbanFixtures() {
  return {
    stations: JSON.parse(readFileSync(resolve(IZBAN_DIR, "stations.json"), "utf8")) as IzbanApiStation[],
    distances: JSON.parse(readFileSync(resolve(IZBAN_DIR, "distances.json"), "utf8")) as IzbanApiDistance[],
    schedulesByPair: JSON.parse(readFileSync(resolve(IZBAN_DIR, "schedules-sample.json"), "utf8")) as Record<
      string,
      IzbanApiScheduleRow[]
    >,
  };
}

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

const IZBAN_PROV: SourceProvenance = {
  sourceId: "izban-openapi",
  url: "https://openapi.izmir.bel.tr/api/izban/istasyonlar",
  publisher: "İZBAN A.Ş.",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: null,
  sha256: "izban-fixture-sha256",
};

describe("İZBAN OpenAPI adapter", () => {
  it("orders 41 stations via ISTAYON_SIRASI, keeps directed travel times non-symmetric, and invents no GTFS fields", () => {
    const { stations, distances, schedulesByPair } = loadIzbanFixtures();
    // Remove reverse pair 50->48 to prove we do NOT assume symmetry
    const asymmetricSchedules = { ...schedulesByPair };
    delete asymmetricSchedules["50->48"];

    const res = buildIzbanSnapshotSlice({
      stations,
      distances,
      schedulesByPair: asymmetricSchedules,
      stationsProvenance: IZBAN_PROV,
    });

    expect(res.stops).toHaveLength(41);
    expect(res.routes).toHaveLength(1);
    expect(res.patterns).toHaveLength(2);
    expect(res.calendars).toEqual([]);
    expect(res.trips).toEqual([]);
    expect(res.frequencies).toEqual([]);
    expect(res.transfers).toEqual([]);
    expect(res.quarantine).toEqual([]);
    expect(res.report.unmatchedIds).toEqual([]);

    const dir0 = res.patterns.find((p) => p.directionId === 0)!;
    const dir1 = res.patterns.find((p) => p.directionId === 1)!;
    expect(dir0.stops[0]!.stopId).toBe("izban:48"); // Selçuk
    expect(dir0.stops[40]!.stopId).toBe("izban:1"); // Aliağa
    expect(dir1.stops[0]!.stopId).toBe("izban:1"); // Aliağa
    expect(dir1.stops[40]!.stopId).toBe("izban:48"); // Selçuk

    // Forward distance is official; reverse distance is inferred
    expect(dir0.stops[1]!.distanceFromPrevMeters).toBe(10700);
    expect(dir0.stops[1]!.distanceOrigin).toBe("official");
    expect(dir1.stops[40]!.distanceFromPrevMeters).toBe(10700);
    expect(dir1.stops[40]!.distanceOrigin).toBe("inferred");

    // Directed travel time: 48->50 present (official), 50->48 missing (null / none, NOT copied)
    expect(dir0.stops[1]!.travelTimeFromPrevSec).toBe(720);
    expect(dir0.stops[1]!.travelTimeOrigin).toBe("official");
    expect(dir1.stops[40]!.travelTimeFromPrevSec).toBeNull();
    expect(dir1.stops[40]!.travelTimeOrigin).toBe("none");

    const snap: TransitSnapshot = {
      schemaVersion: "1.0.0",
      datasetVersion: "izban-fixture-1",
      generatedAt: "2026-12-20T00:00:00.000Z",
      city: "izmir",
      provenance: res.provenance,
      stops: res.stops,
      routes: res.routes,
      calendars: res.calendars,
      patterns: res.patterns,
      trips: res.trips,
      frequencies: res.frequencies,
      transfers: res.transfers,
      quarantine: res.quarantine,
      dataQuality: [res.report],
    };
    const val = validateTransitSnapshot(snap);
    expect(val.valid).toBe(true);
    expect(val.errors).toEqual([]);
  });

  it("handles midnight wrap-around and quarantines malformed coordinates, sequences, distances, and schedules", () => {
    const { stations, distances } = loadIzbanFixtures();
    const mutatedStations: IzbanApiStation[] = [
      ...stations,
      { IstasyonId: 999, IstasyonAdi: "BadCoord", IstasyonSirasi: 99, Enlem: "not-a-num", Boylam: "27.1" },
      { IstasyonId: 998, IstasyonAdi: "Istanbul", IstasyonSirasi: 98, Enlem: 41.0082, Boylam: 28.9784 },
      { ...stations[0]! }, // duplicate
    ];
    const mutatedDistances: IzbanApiDistance[] = [
      ...distances,
      { ISTASYON_ID: 777, ISTASYON_ADI: "Ghost", ISTAYON_SIRASI: 99, MESAFE: 500 },
      { ISTASYON_ID: 776, ISTASYON_ADI: "NegDist", ISTAYON_SIRASI: 98, MESAFE: -10 },
    ];
    const schedulesByPair: Record<string, IzbanApiScheduleRow[]> = {
      "48->50": [
        {
          HareketIstasyonId: 48,
          HareketIstasyonAdi: "Selçuk",
          VarisIstasyonId: 50,
          VarisIstasyonAdi: "Belevi",
          HareketSaati: "23:55:00",
          VarisSaati: "00:02:00",
        },
        {
          HareketIstasyonId: 48,
          HareketIstasyonAdi: "Selçuk",
          VarisIstasyonId: 50,
          VarisIstasyonAdi: "Belevi",
          HareketSaati: "bad",
          VarisSaati: "00:02:00",
        },
      ],
    };

    const res = buildIzbanSnapshotSlice({
      stations: mutatedStations,
      distances: mutatedDistances,
      schedulesByPair,
      stationsProvenance: IZBAN_PROV,
    });

    const dir0 = res.patterns.find((p) => p.directionId === 0)!;
    expect(dir0.stops[1]!.travelTimeFromPrevSec).toBe(420); // 23:55 -> 00:02 = 7 min

    const codes = res.quarantine.map((q) => q.code);
    expect(codes).toContain("INVALID_COORDINATE");
    expect(codes).toContain("DUPLICATE_STOP_ID");
    expect(codes).toContain("UNMATCHED_DISTANCE_STATION");
    expect(codes).toContain("INVALID_DISTANCE_VALUE");
    expect(codes).toContain("INVALID_SCHEDULE_TIME");
    expect(res.report.counts.stops.quarantined).toBe(3);
  });

  it("integrates cleanly with Metro and Tramvay via combineSnapshotSlices without merging stations or adding transfers", () => {
    const metroSlice = buildMetroSnapshotSlice({
      gtfs: loadGtfs("metro"),
      gtfsProvenance: { ...IZBAN_PROV, sourceId: "metro-gtfs" },
    });
    const tramvaySlice = buildTramvaySnapshotSlice({
      gtfs: loadGtfs("tramvay"),
      gtfsProvenance: { ...IZBAN_PROV, sourceId: "tramvay-gtfs" },
    });
    const izbanSlice = buildIzbanSnapshotSlice({
      ...loadIzbanFixtures(),
      stationsProvenance: IZBAN_PROV,
    });

    const opts = { datasetVersion: "izmir-metro-tram-izban-1", generatedAt: "2026-12-20T00:00:00.000Z" };
    const { snapshot, validation, collisions } = combineSnapshotSlices(opts, [metroSlice, tramvaySlice, izbanSlice]);
    const reversed = combineSnapshotSlices(opts, [izbanSlice, tramvaySlice, metroSlice]);

    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(collisions).toEqual([]);
    expect(snapshot.stops).toHaveLength(118); // 24 + 53 + 41
    expect(snapshot.routes).toHaveLength(8); // 2 + 5 + 1
    expect(snapshot.patterns).toHaveLength(14); // 4 + 8 + 2
    expect(snapshot.transfers).toEqual([]);
    expect(JSON.stringify(snapshot)).toBe(JSON.stringify(reversed.snapshot));

    // Halkapınar kept distinct across all 3 modes
    const halkapinarStops = snapshot.stops.filter((s) => s.name === "Halkapınar");
    expect(halkapinarStops.map((s) => s.id).sort()).toEqual(["izban:21", "metro:6", "tram:1"]);
  });
});
