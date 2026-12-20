import { describe, it, expect } from "vitest";
import {
  isValidGtfsTime,
  partitionRecordsWithQuarantine,
  validateCoordinate,
  validateTransitSnapshot,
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
});
