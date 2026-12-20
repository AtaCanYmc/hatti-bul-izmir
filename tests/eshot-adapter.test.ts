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
  getPatternDayStatus,
  validateTransitSnapshot,
  type ServiceCalendar,
  type SourceProvenance,
  type TransitSnapshot,
} from "../src/transit-schema/index.js";

const ESHOT_DIR = resolve(process.cwd(), "tests/fixtures/eshot");

function loadEshotFixture(): EshotGtfsFiles {
  return {
    agency: readFileSync(resolve(ESHOT_DIR, "agency.txt"), "utf8"),
    stops: readFileSync(resolve(ESHOT_DIR, "stops.txt"), "utf8"),
    routes: readFileSync(resolve(ESHOT_DIR, "routes.txt"), "utf8"),
    trips: readFileSync(resolve(ESHOT_DIR, "trips.txt"), "utf8"),
    stopTimes: readFileSync(resolve(ESHOT_DIR, "stop_times.txt"), "utf8"),
    calendar: readFileSync(resolve(ESHOT_DIR, "calendar.txt"), "utf8"),
    shapes: readFileSync(resolve(ESHOT_DIR, "shapes.txt"), "utf8"),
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

const ESHOT_PROV: SourceProvenance = {
  sourceId: "eshot-gtfs-2026-12-07",
  url: "https://www.eshot.gov.tr/gtfs/bus-eshot-gtfs.zip",
  publisher: "ESHOT",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: "2026-12-07T11:42:25.000Z",
  sha256: "eshot-fixture-sha256",
};

describe("ESHOT GTFS + OpenAPI adapter", () => {
  it("reconstructs routes, directed patterns, calendars, shapes, and passes snapshot validation", () => {
    const res = buildEshotSnapshotSlice({
      gtfs: loadEshotFixture(),
      gtfsProvenance: ESHOT_PROV,
    });

    expect(res.stops).toHaveLength(178);
    expect(res.routes).toHaveLength(3);
    expect(res.calendars).toHaveLength(3);
    expect(res.patterns).toHaveLength(6); // 3 routes x 2 directions
    expect(res.trips).toHaveLength(6);
    expect(res.transfers).toEqual([]);
    expect(res.quarantine).toEqual([]);

    // route_id !== route_short_name preserved cleanly (9022 -> shortName "691")
    const r691 = res.routes.find((r) => r.id === "eshot:9022");
    expect(r691?.shortName).toBe("691");

    // Shapes attached with geometryOrigin: "official"
    expect(res.patterns.every((p) => p.geometryOrigin === "official" && (p.geometry?.length ?? 0) >= 2)).toBe(true);

    // Date-aware calendar evaluation works on ESHOT patterns (3455: 20261207..20270207)
    const calMap = new Map<string, ServiceCalendar>(res.calendars.map((c) => [c.id, c]));
    expect(getPatternDayStatus(res.patterns[0]!, "2026-12-04", calMap)).toBe("no_service"); // Fri before start
    expect(getPatternDayStatus(res.patterns[0]!, "2026-12-07", calMap)).toBe("available"); // Mon exact start
    expect(getPatternDayStatus(res.patterns[0]!, "2027-02-05", calMap)).toBe("available"); // Fri inside range
    expect(getPatternDayStatus(res.patterns[0]!, "2026-12-12", calMap)).toBe("no_service"); // Sat (weekday-only service)
    expect(getPatternDayStatus(res.patterns[0]!, "2027-02-08", calMap)).toBe("no_service"); // Mon 1 day after 2027-02-07
    expect(getPatternDayStatus(res.patterns[0]!, "2027-02-15", calMap)).toBe("no_service"); // Mon after end
    expect(res.report.missingSources).toContain("calendar_dates.txt");

    // Memory-lean mode (includeTrips: false) skips TransitTrip materialization without altering patterns/travel times
    const lean = buildEshotSnapshotSlice({
      gtfs: loadEshotFixture(),
      gtfsProvenance: ESHOT_PROV,
      includeTrips: false,
    });
    expect(lean.trips).toEqual([]);
    expect(lean.report.counts.trips.valid).toBe(6);
    expect(JSON.stringify(lean.patterns)).toBe(JSON.stringify(res.patterns));
    expect(JSON.stringify(lean.stops)).toBe(JSON.stringify(res.stops));
    expect(JSON.stringify(lean.routes)).toBe(JSON.stringify(res.routes));
    expect(JSON.stringify(lean.calendars)).toBe(JSON.stringify(res.calendars));

    const snap: TransitSnapshot = {
      schemaVersion: "1.0.0",
      datasetVersion: "eshot-fixture-1",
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

  it("reports the 5 known GTFS-only stop ID mismatches and API-only routes explicitly without name aliasing", () => {
    const gtfs = loadEshotFixture();
    // Simulate OpenAPI stops containing all fixture stops EXCEPT the 5 known GTFS-only IDs
    const gtfsOnlyFive = new Set(["24717", "52629", "16877", "16848", "52633"]);
    const baseSlice = buildEshotSnapshotSlice({ gtfs, gtfsProvenance: ESHOT_PROV });
    const openApiStops = baseSlice.stops
      .filter((s) => !gtfsOnlyFive.has(s.sourceId))
      .map((s) => ({
        DURAK_ID: Number(s.sourceId),
        DURAK_ADI: s.name,
        ENLEM: s.lat,
        BOYLAM: s.lon,
        DURAKTAN_GECEN_HATLAR: "5",
      }));

    const res = buildEshotSnapshotSlice({
      gtfs,
      gtfsProvenance: ESHOT_PROV,
      openApi: {
        stops: openApiStops,
        routes: [
          { HAT_NO: 5, HAT_ADI: "NARLIDERE", GUZERGAH_ACIKLAMA: "", ACIKLAMA: "", HAT_BASLANGIC: "", HAT_BITIS: "" },
          { HAT_NO: 72, HAT_ADI: "İŞÇİEVLERİ", GUZERGAH_ACIKLAMA: "", ACIKLAMA: "", HAT_BASLANGIC: "", HAT_BITIS: "" },
          { HAT_NO: 691, HAT_ADI: "GAZİEMİR", GUZERGAH_ACIKLAMA: "", ACIKLAMA: "", HAT_BASLANGIC: "", HAT_BITIS: "" },
          { HAT_NO: 21, HAT_ADI: "HALİL RIFAT PAŞA", GUZERGAH_ACIKLAMA: "", ACIKLAMA: "", HAT_BASLANGIC: "", HAT_BITIS: "" },
        ],
      },
    });

    const unmatchedStopIds = res.report.unmatchedIds
      .filter((u) => u.entityType === "stop")
      .map((u) => u.id)
      .sort();
    expect(unmatchedStopIds).toEqual(["16848", "16877", "24717", "52629", "52633"]);
    expect(res.report.unmatchedIds.some((u) => u.entityType === "route" && u.id === "21")).toBe(true);
  });

  it("handles >=24:00:00 times and quarantines duplicate IDs, bad coords, bad shapes, and orphan stop_times", () => {
    const gtfs = loadEshotFixture();
    gtfs.stops += "\n999999,Istanbul,41.0082,28.9784\n24717,DupPark,39.0958,27.1337\n";
    gtfs.trips += "\n5,3455,POST_MIDNIGHT_TRIP,0,1,0,15\n5,3455,BAD_DIR,9,1,0,15\n";
    gtfs.stopTimes +=
      "\nPOST_MIDNIGHT_TRIP,24:05:00,24:05:10,24717,1,0\nPOST_MIDNIGHT_TRIP,24:09:00,24:09:10,52629,2,0\nORPHAN_TRIP,06:00:00,06:00:10,24717,1,0\n";
    gtfs.shapes += "\n15,41.0082,28.9784,999\n";

    const res = buildEshotSnapshotSlice({ gtfs, gtfsProvenance: ESHOT_PROV });

    const pmTrip = res.trips.find((t) => t.sourceId === "POST_MIDNIGHT_TRIP");
    expect(pmTrip?.stopTimes[0]!.arrivalTime).toBe("24:05:00");
    expect(pmTrip?.stopTimes[1]!.arrivalTime).toBe("24:09:00");

    const codes = res.quarantine.map((q) => q.code);
    expect(codes).toContain("INVALID_COORDINATE");
    expect(codes).toContain("DUPLICATE_STOP_ID");
    expect(codes).toContain("INVALID_DIRECTION_ID");
    expect(codes).toContain("ORPHAN_STOP_TIMES");
    expect(codes).toContain("INVALID_SHAPE_POINT");
  });

  it("is deterministic and integrates cleanly into a 5-mode snapshot via combineSnapshotSlices", () => {
    const gtfs = loadEshotFixture();
    const run1 = buildEshotSnapshotSlice({ gtfs, gtfsProvenance: ESHOT_PROV });
    const run2 = buildEshotSnapshotSlice({ gtfs, gtfsProvenance: ESHOT_PROV });
    expect(JSON.stringify(run1)).toBe(JSON.stringify(run2));

    const izbanDir = resolve(process.cwd(), "tests/fixtures/izban");
    const vapurDir = resolve(process.cwd(), "tests/fixtures/vapur");
    const metro = buildMetroSnapshotSlice({
      gtfs: loadGtfs("metro"),
      gtfsProvenance: { ...ESHOT_PROV, sourceId: "metro-gtfs" },
    });
    const tramvay = buildTramvaySnapshotSlice({
      gtfs: loadGtfs("tramvay"),
      gtfsProvenance: { ...ESHOT_PROV, sourceId: "tramvay-gtfs" },
    });
    const izban = buildIzbanSnapshotSlice({
      stations: JSON.parse(readFileSync(resolve(izbanDir, "stations.json"), "utf8")) as IzbanApiStation[],
      distances: JSON.parse(readFileSync(resolve(izbanDir, "distances.json"), "utf8")) as IzbanApiDistance[],
      schedulesByPair: JSON.parse(readFileSync(resolve(izbanDir, "schedules-sample.json"), "utf8")) as Record<
        string,
        IzbanApiScheduleRow[]
      >,
      stationsProvenance: { ...ESHOT_PROV, sourceId: "izban-openapi" },
    });
    const vapur = buildVapurSnapshotSlice({
      piers: JSON.parse(readFileSync(resolve(vapurDir, "piers.json"), "utf8")) as VapurApiPier[],
      operatingDays: JSON.parse(readFileSync(resolve(vapurDir, "days.json"), "utf8")) as VapurApiDay[],
      schedules: JSON.parse(readFileSync(resolve(vapurDir, "schedules-sample.json"), "utf8")) as VapurPairDaySchedule[],
      piersProvenance: { ...ESHOT_PROV, sourceId: "vapur-openapi" },
    });

    const combined = combineSnapshotSlices(
      { datasetVersion: "izmir-5mode-1", generatedAt: "2026-12-20T00:00:00.000Z" },
      [metro, tramvay, izban, vapur, run1],
    );
    expect(combined.validation.valid).toBe(true);
    expect(combined.validation.errors).toEqual([]);
    expect(combined.collisions).toEqual([]);
    expect(combined.snapshot.transfers).toEqual([]);
    expect(combined.snapshot.stops).toHaveLength(307); // 24 + 53 + 41 + 11 + 178
  });
});
