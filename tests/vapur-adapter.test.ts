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
  type SourceProvenance,
  type TransitSnapshot,
} from "../src/transit-schema/index.js";

const VAPUR_DIR = resolve(process.cwd(), "tests/fixtures/vapur");

function loadVapurFixtures() {
  return {
    piers: JSON.parse(readFileSync(resolve(VAPUR_DIR, "piers.json"), "utf8")) as VapurApiPier[],
    operatingDays: JSON.parse(readFileSync(resolve(VAPUR_DIR, "days.json"), "utf8")) as VapurApiDay[],
    schedules: JSON.parse(readFileSync(resolve(VAPUR_DIR, "schedules-sample.json"), "utf8")) as VapurPairDaySchedule[],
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

const VAPUR_PROV: SourceProvenance = {
  sourceId: "vapur-openapi",
  url: "https://openapi.izmir.bel.tr/api/izdeniz/iskeleler",
  publisher: "İZDENİZ A.Ş.",
  licenseId: "Izmir-Metropolitan-Municipality-License",
  licenseUrl: "http://acikveri.bizizmir.com/tr/license",
  fetchedAt: "2026-12-20T00:00:00.000Z",
  upstreamLastModified: null,
  sha256: "vapur-fixture-sha256",
};

describe("Vapur (İZDENİZ) OpenAPI adapter", () => {
  it("filters active piers only, preserves directed non-symmetric durations, and invents no GTFS entities", () => {
    const { piers, operatingDays, schedules } = loadVapurFixtures();
    const res = buildVapurSnapshotSlice({
      piers,
      operatingDays,
      schedules,
      piersProvenance: VAPUR_PROV,
    });

    // 11 active piers kept; 3 inactive (8 Bayraklı, 9 Foça, 10 Yassıcaada) excluded
    expect(res.stops).toHaveLength(11);
    expect(res.stops.find((s) => s.id === "vapur:8")).toBeUndefined();
    expect(res.stops.find((s) => s.id === "vapur:3")?.metadata?.isCarFerry).toBe(true);
    expect(res.stops.find((s) => s.id === "vapur:1")?.metadata?.isCarFerry).toBe(false);

    // 3 directed routes & patterns (1->2, 2->1, 3->7); NO invented 7->3 reverse!
    expect(res.routes).toHaveLength(3);
    expect(res.patterns).toHaveLength(3);
    expect(res.patterns.find((p) => p.routeId === "vapur:7-3")).toBeUndefined();

    // Non-symmetric durations preserved independently: 1->2 = 900s (15m), 2->1 = 1020s (17m)
    const p12 = res.patterns.find((p) => p.routeId === "vapur:1-2")!;
    const p21 = res.patterns.find((p) => p.routeId === "vapur:2-1")!;
    expect(p12.stops[1]!.travelTimeFromPrevSec).toBe(900);
    expect(p12.stops[1]!.travelTimeOrigin).toBe("official");
    expect(p21.stops[1]!.travelTimeFromPrevSec).toBe(1020);
    expect(p21.stops[1]!.travelTimeOrigin).toBe("official");

    expect(res.calendars).toEqual([]);
    expect(res.trips).toEqual([]);
    expect(res.frequencies).toEqual([]);
    expect(res.transfers).toEqual([]);
    expect(res.quarantine).toEqual([]);

    const snap: TransitSnapshot = {
      schemaVersion: "1.0.0",
      datasetVersion: "vapur-fixture-1",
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

  it("quarantines inactive pier refs, unknown piers, invalid operating days, and malformed sailings", () => {
    const { piers, operatingDays, schedules } = loadVapurFixtures();
    const badPiers: VapurApiPier[] = [
      ...piers,
      { IskeleId: 999, Adi: "Istanbul", Enlem: 41.0, Boylam: 28.9, AktifMi: true, ArabaliVapurIskelesiMi: false },
    ];
    const badSchedules: VapurPairDaySchedule[] = [
      ...schedules,
      { fromPierId: "1", toPierId: "8", dayId: 1, routes: [] }, // inactive pier 8
      { fromPierId: "1", toPierId: "777", dayId: 1, routes: [] }, // unknown pier 777
      { fromPierId: "1", toPierId: "2", dayId: 9, routes: [] }, // invalid dayId 9
      {
        fromPierId: "1",
        toPierId: "2",
        dayId: 1,
        routes: [
          {
            hatAdi: "Bad",
            iskeleler: ["1", "2"],
            seferSatirlari: [
              { seferSaatleri: [{ KalkisSaati: "bad", VarisSaati: null }, { KalkisSaati: null, VarisSaati: "08:00:00" }], IptalMi: false, IptalAciklama: "", Aciklama: "" },
              { seferSaatleri: [{ KalkisSaati: "09:00:00", VarisSaati: null }, { KalkisSaati: null, VarisSaati: "09:15:00" }], IptalMi: true, IptalAciklama: "Lodos", Aciklama: "" },
            ],
          },
        ],
      },
    ];

    const res = buildVapurSnapshotSlice({
      piers: badPiers,
      operatingDays,
      schedules: badSchedules,
      piersProvenance: VAPUR_PROV,
    });

    const codes = res.quarantine.map((q) => q.code);
    expect(codes).toContain("INVALID_COORDINATE");
    expect(codes).toContain("INACTIVE_PIER_REF");
    expect(codes).toContain("DANGLING_PIER_REF");
    expect(codes).toContain("INVALID_OPERATING_DAY");
    expect(codes).toContain("INVALID_SAILING_TIME");
  });

  it("handles weekday-only routes with empty Saturday/Sunday responses without error or inferring weekend service", () => {
    const { piers, operatingDays } = loadVapurFixtures();
    const weekdayOnlySchedules: VapurPairDaySchedule[] = [
      {
        fromPierId: "2",
        toPierId: "1019",
        dayId: 1, // Monday: active
        routes: [
          {
            hatAdi: "Tüm hatların ve güzergahlarının birleştirilmiş hali",
            iskeleler: ["2", "1019"],
            seferSatirlari: [
              {
                seferSaatleri: [
                  { KalkisSaati: "07:45:00", VarisSaati: null },
                  { KalkisSaati: null, VarisSaati: "08:05:00" },
                ],
                IptalMi: false,
                IptalAciklama: "",
                Aciklama: "",
              },
            ],
          },
        ],
      },
      { fromPierId: "2", toPierId: "1019", dayId: 6, routes: [] }, // Saturday: HTTP 200 empty
      { fromPierId: "2", toPierId: "1019", dayId: 7, routes: [] }, // Sunday: HTTP 200 empty
    ];

    const res = buildVapurSnapshotSlice({
      piers,
      operatingDays,
      schedules: weekdayOnlySchedules,
      piersProvenance: VAPUR_PROV,
    });

    expect(res.patterns).toHaveLength(1);
    expect(res.patterns[0]!.routeId).toBe("vapur:2-1019");
    expect(res.patterns[0]!.stops[1]!.travelTimeFromPrevSec).toBe(1200);
    expect(res.quarantine).toEqual([]);
    // Observed operating days must include only [1], NOT [6, 7]
    expect(
      res.report.assumptions.some((a) => a.includes("Observed operating days in supplied Vapur schedules: [1]")),
    ).toBe(true);

    // Explicit operatingDayAvailability on pattern: Mon=available, Sat/Sun=no_service, Tue=unknown
    const pat = res.patterns[0]!;
    expect(getPatternDayStatus(pat, "2026-12-21")).toBe("available"); // Mon
    expect(getPatternDayStatus(pat, "2026-12-19")).toBe("no_service"); // Sat
    expect(getPatternDayStatus(pat, "2026-12-20")).toBe("no_service"); // Sun
    expect(getPatternDayStatus(pat, "2026-12-22")).toBe("unknown"); // Tue unprobed
  });

  it("represents weekend-only, all-days, and fetch_error patterns explicitly without conflating states", () => {
    const { piers, operatingDays } = loadVapurFixtures();
    const makeSailing = (from: string, to: string, dayId: number): VapurPairDaySchedule => ({
      fromPierId: from,
      toPierId: to,
      dayId,
      routes: [
        {
          hatAdi: "Test",
          iskeleler: [from, to],
          seferSatirlari: [
            {
              seferSaatleri: [
                { KalkisSaati: "10:00:00", VarisSaati: null },
                { KalkisSaati: null, VarisSaati: "10:15:00" },
              ],
              IptalMi: false,
              IptalAciklama: "",
              Aciklama: "",
            },
          ],
        },
      ],
    });

    const schedules: VapurPairDaySchedule[] = [
      // Weekend-only (1->11 Urla): Mon no_service, Sat/Sun available
      { fromPierId: "1", toPierId: "11", dayId: 1, routes: [] },
      makeSailing("1", "11", 6),
      makeSailing("1", "11", 7),
      // All-days (1->2 Konak->Karşıyaka): days 1..7 available
      ...[1, 2, 3, 4, 5, 6, 7].map((d) => makeSailing("1", "2", d)),
      // Fetch error on Sunday for 1->3 (Konak->Bostanlı): Mon available, Sun fetch_error
      makeSailing("1", "3", 1),
      { fromPierId: "1", toPierId: "3", dayId: 7, routes: [], fetchError: "HTTP 429 Too Many Requests" },
    ];

    const res = buildVapurSnapshotSlice({
      piers,
      operatingDays,
      schedules,
      piersProvenance: VAPUR_PROV,
    });

    const weekendPat = res.patterns.find((p) => p.routeId === "vapur:1-11")!;
    expect(getPatternDayStatus(weekendPat, "2026-12-21")).toBe("no_service"); // Mon
    expect(getPatternDayStatus(weekendPat, "2026-12-19")).toBe("available"); // Sat
    expect(getPatternDayStatus(weekendPat, "2026-12-20")).toBe("available"); // Sun

    const allDaysPat = res.patterns.find((p) => p.routeId === "vapur:1-2")!;
    for (const date of ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-19", "2026-12-20"]) {
      expect(getPatternDayStatus(allDaysPat, date)).toBe("available");
    }

    const fetchErrPat = res.patterns.find((p) => p.routeId === "vapur:1-3")!;
    expect(getPatternDayStatus(fetchErrPat, "2026-12-21")).toBe("available"); // Mon
    expect(getPatternDayStatus(fetchErrPat, "2026-12-20")).toBe("fetch_error"); // Sun
    expect(getPatternDayStatus(fetchErrPat, "2026-12-19")).toBe("unknown"); // Sat unprobed
    expect(res.quarantine.some((q) => q.code === "SCHEDULE_FETCH_ERROR")).toBe(true);
  });

  it("integrates cleanly with Metro, Tramvay, and İZBAN via combineSnapshotSlices", () => {
    const izbanDir = resolve(process.cwd(), "tests/fixtures/izban");
    const metro = buildMetroSnapshotSlice({
      gtfs: loadGtfs("metro"),
      gtfsProvenance: { ...VAPUR_PROV, sourceId: "metro-gtfs" },
    });
    const tramvay = buildTramvaySnapshotSlice({
      gtfs: loadGtfs("tramvay"),
      gtfsProvenance: { ...VAPUR_PROV, sourceId: "tramvay-gtfs" },
    });
    const izban = buildIzbanSnapshotSlice({
      stations: JSON.parse(readFileSync(resolve(izbanDir, "stations.json"), "utf8")) as IzbanApiStation[],
      distances: JSON.parse(readFileSync(resolve(izbanDir, "distances.json"), "utf8")) as IzbanApiDistance[],
      schedulesByPair: JSON.parse(readFileSync(resolve(izbanDir, "schedules-sample.json"), "utf8")) as Record<
        string,
        IzbanApiScheduleRow[]
      >,
      stationsProvenance: { ...VAPUR_PROV, sourceId: "izban-openapi" },
    });
    const vapur = buildVapurSnapshotSlice({
      ...loadVapurFixtures(),
      piersProvenance: VAPUR_PROV,
    });

    const opts = { datasetVersion: "izmir-4mode-1", generatedAt: "2026-12-20T00:00:00.000Z" };
    const combined = combineSnapshotSlices(opts, [metro, tramvay, izban, vapur]);
    const reversed = combineSnapshotSlices(opts, [vapur, izban, tramvay, metro]);

    expect(combined.validation.valid).toBe(true);
    expect(combined.validation.errors).toEqual([]);
    expect(combined.collisions).toEqual([]);
    expect(combined.snapshot.stops).toHaveLength(129); // 24 + 53 + 41 + 11
    expect(combined.snapshot.transfers).toEqual([]);
    expect(JSON.stringify(combined.snapshot)).toBe(JSON.stringify(reversed.snapshot));
  });
});
