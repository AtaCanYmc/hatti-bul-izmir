import { describe, it, expect } from "vitest";
import {
  getPatternDayStatus,
  isValidGtfsTime,
  parseServiceDate,
  partitionRecordsWithQuarantine,
  validateCoordinate,
  validateTransitSnapshot,
  type RoutePattern,
  type ServiceCalendar,
  type TransitSnapshot,
} from "../src/transit-schema/index.js";

function createValidSnapshot(): TransitSnapshot {
  return {
    schemaVersion: "1.0.0",
    datasetVersion: "izmir-2026-12-20.1",
    generatedAt: "2026-12-20T00:00:00.000Z",
    city: "izmir",
    provenance: [
      {
        sourceId: "metro-gtfs",
        url: "https://www.izmirmetro.com.tr/gtfs/rail-metro-gtfs.zip",
        publisher: "METRO İZMİR",
        licenseId: "Izmir-Metropolitan-Municipality-License",
        licenseUrl: "http://acikveri.bizizmir.com/tr/license",
        fetchedAt: "2026-12-20T00:00:00.000Z",
        upstreamLastModified: "2026-10-26T12:04:33.000Z",
        sha256: "abc123",
      },
    ],
    stops: [
      {
        id: "metro:12",
        sourceId: "12",
        mode: "metro",
        name: "Evka - 3",
        lat: 38.4656,
        lon: 27.2289,
        isActive: true,
        origin: "official",
        provenanceId: "metro-gtfs",
      },
      {
        id: "metro:11",
        sourceId: "11",
        mode: "metro",
        name: "Ege Üniversitesi",
        lat: 38.46,
        lon: 27.2283,
        isActive: true,
        origin: "official",
        provenanceId: "metro-gtfs",
      },
    ],
    routes: [
      {
        id: "metro:1",
        sourceId: "1",
        mode: "metro",
        shortName: "M1",
        longName: "Evka 3 – Narlıdere Kaymakamlık",
        operator: "METRO İZMİR",
        agencyId: "MTR",
        color: "0038EF",
        textColor: "FFFFFF",
        origin: "official",
        provenanceId: "metro-gtfs",
      },
    ],
    calendars: [
      {
        id: "metro:WEEKDAY",
        sourceId: "WEEKDAY",
        days: {
          monday: true,
          tuesday: true,
          wednesday: true,
          thursday: true,
          friday: true,
          saturday: false,
          sunday: false,
        },
        startDate: "20260709",
        endDate: "20270709",
        exceptions: [{ date: "20261029", exceptionType: "removed" }],
        origin: "official",
        provenanceId: "metro-gtfs",
      },
    ],
    patterns: [
      {
        id: "metro:1:dir0:p0",
        routeId: "metro:1",
        directionId: 0,
        headsign: "Narlıdere Kaymakamlık",
        serviceIds: ["metro:WEEKDAY"],
        stops: [
          {
            stopId: "metro:12",
            sequence: 0,
            distanceFromPrevMeters: 0,
            distanceOrigin: "inferred",
            travelTimeFromPrevSec: 0,
            travelTimeOrigin: "official",
          },
          {
            stopId: "metro:11",
            sequence: 1,
            distanceFromPrevMeters: 879,
            distanceOrigin: "inferred",
            travelTimeFromPrevSec: 120,
            travelTimeOrigin: "official",
          },
        ],
        geometryOrigin: "none",
        origin: "official",
        provenanceId: "metro-gtfs",
      },
    ],
    trips: [
      {
        id: "metro:WEEKDAY_0_0001",
        sourceId: "WEEKDAY_0_0001",
        routeId: "metro:1",
        patternId: "metro:1:dir0:p0",
        serviceId: "metro:WEEKDAY",
        directionId: 0,
        headsign: "Narlıdere Kaymakamlık",
        wheelchairAccessible: true,
        stopTimes: [
          { stopId: "metro:12", sequence: 0, arrivalTime: "24:05:00", departureTime: "24:05:00" },
          { stopId: "metro:11", sequence: 1, arrivalTime: "24:07:00", departureTime: "24:07:00" },
        ],
        origin: "official",
        provenanceId: "metro-gtfs",
      },
    ],
    frequencies: [
      {
        patternId: "metro:1:dir0:p0",
        serviceId: "metro:WEEKDAY",
        calendarType: "weekday",
        startTime: "06:30:00",
        endTime: "09:00:00",
        headwaySec: 240,
        origin: "official",
        provenanceId: "metro-gtfs",
      },
    ],
    transfers: [
      {
        id: "tr:evka3-ege",
        fromStopId: "metro:12",
        toStopId: "metro:11",
        transferType: "curated_walk",
        walkDistanceMeters: 500,
        walkTimeSec: 360,
        bidirectional: true,
        verificationStatus: "unverified_manual",
        source: "manual_curation",
        confidence: "medium",
        origin: "manual_curated",
      },
    ],
    quarantine: [],
    dataQuality: [],
  };
}

describe("TransitSnapshot schema validator", () => {
  it("accepts a valid snapshot with calendars, post-midnight GTFS trips, and separated transfer metadata", () => {
    expect(isValidGtfsTime("24:05:00")).toBe(true);
    expect(isValidGtfsTime("bad")).toBe(false);

    const res = validateTransitSnapshot(createValidSnapshot());
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it("rejects duplicate IDs, missing provenance, and out-of-bbox coordinates", () => {
    const snap = createValidSnapshot();
    snap.stops.push({
      ...snap.stops[0]!,
      lat: 41.0082,
      lon: 28.9784,
      provenanceId: "unknown-source",
    });

    const res = validateTransitSnapshot(snap);
    expect(res.valid).toBe(false);
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("DUPLICATE_STOP_ID");
    expect(codes).toContain("MISSING_PROVENANCE_REF");
    expect(codes).toContain("INVALID_COORDINATE");
  });

  it("rejects non-monotonic sequences, short patterns, dangling refs, and origin mismatches", () => {
    const snap = createValidSnapshot();
    snap.patterns[0]!.routeId = "metro:MISSING";
    snap.patterns[0]!.serviceIds = ["metro:MISSING_CAL"];
    snap.patterns[0]!.stops = [
      {
        stopId: "metro:NOPE",
        sequence: 5,
        distanceFromPrevMeters: 100,
        distanceOrigin: "none",
        travelTimeFromPrevSec: null,
        travelTimeOrigin: "none",
      },
    ];

    const res = validateTransitSnapshot(snap);
    expect(res.valid).toBe(false);
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("DANGLING_ROUTE_REF");
    expect(codes).toContain("DANGLING_CALENDAR_REF");
    expect(codes).toContain("PATTERN_TOO_SHORT");
    expect(codes).toContain("DANGLING_STOP_REF");
    expect(codes).toContain("NON_MONOTONIC_SEQUENCE");
    expect(codes).toContain("ORIGIN_MISMATCH");
  });

  it("rejects self-transfers, proximity-inferred transfers, and manual transfers claiming official_verified", () => {
    const snap = createValidSnapshot();
    snap.transfers[0]!.toStopId = snap.transfers[0]!.fromStopId;
    snap.transfers[0]!.verificationStatus = "official_verified";
    (snap.transfers[0] as unknown as { origin: string }).origin = "inferred";

    const res = validateTransitSnapshot(snap);
    expect(res.valid).toBe(false);
    const codes = res.errors.map((e) => e.code);
    expect(codes).toContain("SELF_TRANSFER");
    expect(codes).toContain("PROXIMITY_OR_INVALID_TRANSFER_ORIGIN");
    expect(codes).toContain("INVALID_TRANSFER_VERIFICATION_CLAIM");
  });

  it("partitions malformed records into quarantine without silent drops", () => {
    const raw = [
      { id: "1", lat: 38.42, lon: 27.13 },
      { id: "2", lat: Number.NaN, lon: 27.13 },
      { id: "3", lat: 0, lon: 0 },
    ];

    const { valid, quarantine } = partitionRecordsWithQuarantine(raw, "metro-gtfs", "stop", (r) => {
      if (!validateCoordinate(r.lat, r.lon)) {
        return { ok: false, code: "INVALID_COORDINATE", reason: `Invalid coord (${r.lat}, ${r.lon})` };
      }
      return { ok: true, value: r };
    });

    expect(valid).toHaveLength(1);
    expect(quarantine).toHaveLength(2);
    expect(quarantine[0]!.code).toBe("INVALID_COORDINATE");
    expect(quarantine[0]!.sourceId).toBe("metro-gtfs");
    expect(quarantine[1]!.rawRecord).toEqual(raw[2]);
  });

  it("validates northern Bergama/Kınık coordinates and rejects out-of-province coordinates in all directions", () => {
    // Valid northern Bergama/Kınık İzmir Province stops
    expect(validateCoordinate(39.344003, 27.140249)).toBe(true);
    expect(validateCoordinate(39.317827, 27.140249)).toBe(true);
    // Out-of-province rejections (North, East, South, West, Origin, NaN)
    expect(validateCoordinate(39.55, 26.7)).toBe(false); // North (Balıkesir/Ayvalık)
    expect(validateCoordinate(41.0082, 28.9784)).toBe(false); // North-East (Istanbul)
    expect(validateCoordinate(38.68, 28.6)).toBe(false); // East (Manisa-east/Uşak)
    expect(validateCoordinate(37.5, 27.27)).toBe(false); // South (Aydın/Didim)
    expect(validateCoordinate(38.42, 25.9)).toBe(false); // West (Aegean Sea)
    expect(validateCoordinate(0, 0)).toBe(false);
    expect(validateCoordinate(Number.NaN, 27.13)).toBe(false);
  });

  it("strictly parses ISO service dates including leap years and rejects invalid dates", () => {
    expect(parseServiceDate("2024-02-29")).toEqual({ yyyymmdd: "20240229", dayOfWeek: 4 }); // leap year Thu
    expect(parseServiceDate("2000-02-29")).toEqual({ yyyymmdd: "20000229", dayOfWeek: 2 }); // century leap year Tue
    expect(parseServiceDate("2025-02-29")).toBeNull(); // non-leap year
    expect(parseServiceDate("1900-02-29")).toBeNull(); // non-leap century
    expect(parseServiceDate("2026-12-20")).toEqual({ yyyymmdd: "20261220", dayOfWeek: 7 }); // Sun
    expect(parseServiceDate("2026-12-21")).toEqual({ yyyymmdd: "20261221", dayOfWeek: 1 }); // Mon
    expect(parseServiceDate("20261220")).toBeNull();
    expect(parseServiceDate("2026-2-1")).toBeNull();
    expect(parseServiceDate("2026-13-01")).toBeNull();
  });

  it("evaluates date-aware GTFS calendars: boundaries, added/removed exceptions, missing calendars, and multi-service aggregation", () => {
    const weekdayCal: ServiceCalendar = {
      id: "metro:WEEKDAY",
      sourceId: "WEEKDAY",
      days: { monday: true, tuesday: true, wednesday: true, thursday: true, friday: true, saturday: false, sunday: false },
      startDate: "20260709", // Thu
      endDate: "20260731", // Fri
      exceptions: [
        { date: "20260715", exceptionType: "removed" }, // Wed inside range -> no_service
        { date: "20260802", exceptionType: "added" }, // Sun outside range -> available
        { date: "20260716", exceptionType: "added" }, // conflict test with removed below
        { date: "20260716", exceptionType: "removed" },
      ],
      origin: "official",
      provenanceId: "metro-gtfs",
    };
    const sundayCal: ServiceCalendar = {
      id: "metro:SUNDAY",
      sourceId: "SUNDAY",
      days: { monday: false, tuesday: false, wednesday: false, thursday: false, friday: false, saturday: false, sunday: true },
      startDate: "20260709",
      endDate: "20260731",
      exceptions: [],
      origin: "official",
      provenanceId: "metro-gtfs",
    };
    const cals = new Map<string, ServiceCalendar>([
      [weekdayCal.id, weekdayCal],
      [sundayCal.id, sundayCal],
    ]);

    const pat: RoutePattern = createValidSnapshot().patterns[0]!;

    // Boundaries (inclusive start/end, exclusive before/after)
    expect(getPatternDayStatus(pat, "2026-07-08", cals)).toBe("no_service"); // 1 day before start
    expect(getPatternDayStatus(pat, "2026-07-09", cals)).toBe("available"); // exact start (Thu)
    expect(getPatternDayStatus(pat, "2026-07-31", cals)).toBe("available"); // exact end (Fri)
    expect(getPatternDayStatus(pat, "2026-08-03", cals)).toBe("no_service"); // Mon after end

    // Exceptions
    expect(getPatternDayStatus(pat, "2026-07-15", cals)).toBe("no_service"); // removed
    expect(getPatternDayStatus(pat, "2026-08-02", cals)).toBe("available"); // added outside range + Sun
    expect(getPatternDayStatus(pat, "2026-07-16", cals)).toBe("no_service"); // removed wins conflict

    // Missing calendars map or missing calendar ID
    expect(getPatternDayStatus(pat, "2026-07-09")).toBe("unknown");
    const missingCalPat: RoutePattern = { ...pat, serviceIds: ["metro:MISSING"] };
    expect(getPatternDayStatus(missingCalPat, "2026-07-09", cals)).toBe("unknown");

    // Multi-service aggregation: available > unknown > no_service
    const multiPat: RoutePattern = { ...pat, serviceIds: ["metro:WEEKDAY", "metro:SUNDAY"] };
    expect(getPatternDayStatus(multiPat, "2026-07-12", cals)).toBe("available"); // Sun active via SUNDAY
    expect(getPatternDayStatus(multiPat, "2026-07-11", cals)).toBe("no_service"); // Sat neither active
    const partialUnknownPat: RoutePattern = { ...pat, serviceIds: ["metro:WEEKDAY", "metro:MISSING"] };
    expect(getPatternDayStatus(partialUnknownPat, "2026-07-11", cals)).toBe("unknown"); // Sat: no_service + unknown => unknown
    expect(getPatternDayStatus(partialUnknownPat, "2026-07-10", cals)).toBe("available"); // Fri: available + unknown => available

    // Invalid date returns unknown
    expect(getPatternDayStatus(pat, "2025-02-29", cals)).toBe("unknown");
  });

  it("validates operatingDayAvailability rules and evaluates explicit non-GTFS states", () => {
    const snap = createValidSnapshot();
    snap.patterns[0]!.operatingDayAvailability = {
      byDay: { 1: "available", 6: "no_service", 7: "fetch_error" },
      origin: "official",
      provenanceId: "metro-gtfs",
    };
    expect(validateTransitSnapshot(snap).valid).toBe(true);
    expect(getPatternDayStatus(snap.patterns[0]!, "2026-12-21")).toBe("available"); // Mon
    expect(getPatternDayStatus(snap.patterns[0]!, "2026-12-19")).toBe("no_service"); // Sat
    expect(getPatternDayStatus(snap.patterns[0]!, "2026-12-20")).toBe("fetch_error"); // Sun
    expect(getPatternDayStatus(snap.patterns[0]!, "2026-12-22")).toBe("unknown"); // Tue unprobed

    // Invalid operatingDayAvailability caught by validator
    snap.patterns[0]!.operatingDayAvailability = {
      byDay: {},
      origin: "official",
      provenanceId: "unknown-prov",
    };
    const badRes = validateTransitSnapshot(snap);
    expect(badRes.valid).toBe(false);
    expect(badRes.errors.map((e) => e.code)).toContain("EMPTY_DAY_AVAILABILITY");
    expect(badRes.errors.map((e) => e.code)).toContain("MISSING_PROVENANCE_REF");
  });
});
