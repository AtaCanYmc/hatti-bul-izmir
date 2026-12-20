import type {
  DayAvailabilityStatus,
  IsoDayOfWeek,
  QuarantinedRecord,
  RoutePattern,
  ServiceCalendar,
  ServiceDate,
  TransitSnapshot,
} from "./types.js";

export const IZMIR_BBOX = {
  minLon: 26.2,
  maxLon: 28.45,
  minLat: 37.8,
  maxLat: 39.45,
} as const;

const GTFS_TIME_RE = /^\d{2,3}:[0-5]\d:[0-5]\d$/;
const GTFS_DATE_RE = /^\d{8}$/;
const ISO_SERVICE_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const VALID_AVAILABILITY_STATUSES = new Set<DayAvailabilityStatus>([
  "available",
  "no_service",
  "fetch_error",
  "unknown",
]);
const DAY_OF_WEEK_KEYS: Record<IsoDayOfWeek, keyof ServiceCalendar["days"]> = {
  1: "monday",
  2: "tuesday",
  3: "wednesday",
  4: "thursday",
  5: "friday",
  6: "saturday",
  7: "sunday",
};

export interface SnapshotValidationIssue {
  code: string;
  path: string;
  message: string;
}

export interface SnapshotValidationResult {
  valid: boolean;
  errors: SnapshotValidationIssue[];
  warnings: SnapshotValidationIssue[];
}

export function validateCoordinate(lat: number, lon: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return false;
  }
  return (
    lat >= IZMIR_BBOX.minLat &&
    lat <= IZMIR_BBOX.maxLat &&
    lon >= IZMIR_BBOX.minLon &&
    lon <= IZMIR_BBOX.maxLon
  );
}

export function isValidGtfsTime(time: string): boolean {
  return GTFS_TIME_RE.test(time);
}

export function isValidGtfsDate(date: string): boolean {
  return GTFS_DATE_RE.test(date);
}

/**
 * Strictly parses an ISO local service date ("YYYY-MM-DD"), validating real Gregorian calendar dates
 * (including leap years) and computing UTC ISO day-of-week (1=Mon .. 7=Sun) without timezone drift.
 */
export function parseServiceDate(
  serviceDate: ServiceDate,
): { yyyymmdd: string; dayOfWeek: IsoDayOfWeek } | null {
  const match = ISO_SERVICE_DATE_RE.exec(serviceDate);
  if (!match) {
    return null;
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) {
    return null;
  }
  const utc = new Date(Date.UTC(y, m - 1, d));
  if (utc.getUTCFullYear() !== y || utc.getUTCMonth() !== m - 1 || utc.getUTCDate() !== d) {
    return null;
  }
  const utcDay = utc.getUTCDay();
  const dayOfWeek = (utcDay === 0 ? 7 : utcDay) as IsoDayOfWeek;
  return { yyyymmdd: `${match[1]}${match[2]}${match[3]}`, dayOfWeek };
}

/**
 * Evaluates date-aware pattern availability for a given ISO service date ("YYYY-MM-DD").
 * - Uses explicit non-GTFS `operatingDayAvailability` when present (separate from GTFS calendars).
 * - Otherwise evaluates GTFS `ServiceCalendar` weekday flags, inclusive start/end dates, and exceptions.
 * - Aggregates multiple `serviceIds`: available > unknown > no_service.
 * - Never treats "unknown" or "fetch_error" as "available", and never assumes daily operation.
 */
export function getPatternDayStatus(
  pattern: RoutePattern,
  serviceDate: ServiceDate,
  calendarsById?: ReadonlyMap<string, ServiceCalendar>,
): DayAvailabilityStatus {
  const parsed = parseServiceDate(serviceDate);
  if (!parsed) {
    return "unknown";
  }

  if (pattern.operatingDayAvailability) {
    return pattern.operatingDayAvailability.byDay[parsed.dayOfWeek] ?? "unknown";
  }

  if (pattern.serviceIds.length === 0) {
    return "unknown";
  }

  if (!calendarsById) {
    return "unknown";
  }

  let hasUnknown = false;
  const weekdayKey = DAY_OF_WEEK_KEYS[parsed.dayOfWeek];

  for (const serviceId of pattern.serviceIds) {
    const cal = calendarsById.get(serviceId);
    if (!cal) {
      hasUnknown = true;
      continue;
    }

    const matchingExceptions = cal.exceptions.filter((ex) => ex.date === parsed.yyyymmdd);
    if (matchingExceptions.length > 0) {
      if (matchingExceptions.some((ex) => ex.exceptionType === "removed")) {
        continue; // no_service for this calendar (conservative precedence)
      }
      if (matchingExceptions.some((ex) => ex.exceptionType === "added")) {
        return "available";
      }
    }

    const inRange = parsed.yyyymmdd >= cal.startDate && parsed.yyyymmdd <= cal.endDate;
    if (inRange && cal.days[weekdayKey]) {
      return "available";
    }
  }

  return hasUnknown ? "unknown" : "no_service";
}

/**
 * Partitions raw records into valid outputs and explicit quarantined records.
 * Guarantees no malformed record is silently discarded.
 */
export function partitionRecordsWithQuarantine<TRaw, TValid>(
  records: readonly TRaw[],
  sourceId: string,
  entityType: QuarantinedRecord["entityType"],
  validateFn: (
    record: TRaw,
    index: number,
  ) => { ok: true; value: TValid } | { ok: false; code: string; reason: string },
): { valid: TValid[]; quarantine: QuarantinedRecord[] } {
  const valid: TValid[] = [];
  const quarantine: QuarantinedRecord[] = [];

  for (let i = 0; i < records.length; i++) {
    const rawRecord = records[i] as TRaw;
    const outcome = validateFn(rawRecord, i);
    if (outcome.ok) {
      valid.push(outcome.value);
    } else {
      quarantine.push({
        sourceId,
        entityType,
        rawRecord,
        code: outcome.code,
        reason: outcome.reason,
      });
    }
  }

  return { valid, quarantine };
}

export function validateTransitSnapshot(snapshot: TransitSnapshot): SnapshotValidationResult {
  const errors: SnapshotValidationIssue[] = [];
  const warnings: SnapshotValidationIssue[] = [];

  if (snapshot.schemaVersion !== "1.0.0") {
    errors.push({
      code: "INVALID_SCHEMA_VERSION",
      path: "schemaVersion",
      message: `Unsupported schemaVersion: ${String(snapshot.schemaVersion)}`,
    });
  }

  if (snapshot.city !== "izmir") {
    errors.push({
      code: "INVALID_CITY",
      path: "city",
      message: `Expected city "izmir", received "${String(snapshot.city)}"`,
    });
  }

  const provenanceIds = new Set<string>();
  for (let i = 0; i < snapshot.provenance.length; i++) {
    const prov = snapshot.provenance[i]!;
    if (!prov.sourceId.trim()) {
      errors.push({
        code: "EMPTY_PROVENANCE_ID",
        path: `provenance[${i}].sourceId`,
        message: "Provenance sourceId must be non-empty",
      });
      continue;
    }
    if (provenanceIds.has(prov.sourceId)) {
      errors.push({
        code: "DUPLICATE_PROVENANCE_ID",
        path: `provenance[${i}].sourceId`,
        message: `Duplicate provenance sourceId: ${prov.sourceId}`,
      });
    }
    provenanceIds.add(prov.sourceId);
  }

  const stopIds = new Set<string>();
  for (let i = 0; i < snapshot.stops.length; i++) {
    const stop = snapshot.stops[i]!;
    if (stopIds.has(stop.id)) {
      errors.push({
        code: "DUPLICATE_STOP_ID",
        path: `stops[${i}].id`,
        message: `Duplicate stop ID: ${stop.id}`,
      });
    }
    stopIds.add(stop.id);

    if (!provenanceIds.has(stop.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `stops[${i}].provenanceId`,
        message: `Unknown provenanceId "${stop.provenanceId}" on stop "${stop.id}"`,
      });
    }

    if (!validateCoordinate(stop.lat, stop.lon)) {
      errors.push({
        code: "INVALID_COORDINATE",
        path: `stops[${i}]`,
        message: `Stop "${stop.id}" has coordinate (${stop.lat}, ${stop.lon}) outside Izmir bounding box`,
      });
    }
  }

  const routeIds = new Set<string>();
  for (let i = 0; i < snapshot.routes.length; i++) {
    const route = snapshot.routes[i]!;
    if (routeIds.has(route.id)) {
      errors.push({
        code: "DUPLICATE_ROUTE_ID",
        path: `routes[${i}].id`,
        message: `Duplicate route ID: ${route.id}`,
      });
    }
    routeIds.add(route.id);

    if (!provenanceIds.has(route.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `routes[${i}].provenanceId`,
        message: `Unknown provenanceId "${route.provenanceId}" on route "${route.id}"`,
      });
    }
  }

  const calendarIds = new Set<string>();
  for (let i = 0; i < snapshot.calendars.length; i++) {
    const cal = snapshot.calendars[i]!;
    if (calendarIds.has(cal.id)) {
      errors.push({
        code: "DUPLICATE_CALENDAR_ID",
        path: `calendars[${i}].id`,
        message: `Duplicate calendar ID: ${cal.id}`,
      });
    }
    calendarIds.add(cal.id);

    if (!provenanceIds.has(cal.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `calendars[${i}].provenanceId`,
        message: `Unknown provenanceId "${cal.provenanceId}" on calendar "${cal.id}"`,
      });
    }
    if (!isValidGtfsDate(cal.startDate) || !isValidGtfsDate(cal.endDate)) {
      errors.push({
        code: "INVALID_CALENDAR_DATE",
        path: `calendars[${i}]`,
        message: `Calendar "${cal.id}" has invalid startDate/endDate (${cal.startDate}..${cal.endDate})`,
      });
    }
    for (let e = 0; e < cal.exceptions.length; e++) {
      const ex = cal.exceptions[e]!;
      if (!isValidGtfsDate(ex.date)) {
        errors.push({
          code: "INVALID_CALENDAR_DATE",
          path: `calendars[${i}].exceptions[${e}].date`,
          message: `Invalid calendar exception date "${ex.date}" on calendar "${cal.id}"`,
        });
      }
    }
  }

  const patternIds = new Set<string>();
  for (let i = 0; i < snapshot.patterns.length; i++) {
    const pattern = snapshot.patterns[i]!;
    if (patternIds.has(pattern.id)) {
      errors.push({
        code: "DUPLICATE_PATTERN_ID",
        path: `patterns[${i}].id`,
        message: `Duplicate pattern ID: ${pattern.id}`,
      });
    }
    patternIds.add(pattern.id);

    if (!routeIds.has(pattern.routeId)) {
      errors.push({
        code: "DANGLING_ROUTE_REF",
        path: `patterns[${i}].routeId`,
        message: `Pattern "${pattern.id}" references unknown routeId "${pattern.routeId}"`,
      });
    }

    if (!provenanceIds.has(pattern.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `patterns[${i}].provenanceId`,
        message: `Unknown provenanceId "${pattern.provenanceId}" on pattern "${pattern.id}"`,
      });
    }

    for (let s = 0; s < pattern.serviceIds.length; s++) {
      const sid = pattern.serviceIds[s]!;
      if (!calendarIds.has(sid)) {
        errors.push({
          code: "DANGLING_CALENDAR_REF",
          path: `patterns[${i}].serviceIds[${s}]`,
          message: `Pattern "${pattern.id}" references unknown serviceId "${sid}"`,
        });
      }
    }

    if (pattern.stops.length < 2) {
      errors.push({
        code: "PATTERN_TOO_SHORT",
        path: `patterns[${i}].stops`,
        message: `Pattern "${pattern.id}" must contain at least 2 stops`,
      });
    }

    for (let j = 0; j < pattern.stops.length; j++) {
      const ps = pattern.stops[j]!;
      if (!stopIds.has(ps.stopId)) {
        errors.push({
          code: "DANGLING_STOP_REF",
          path: `patterns[${i}].stops[${j}].stopId`,
          message: `Pattern "${pattern.id}" references unknown stopId "${ps.stopId}"`,
        });
      }
      if (ps.sequence !== j) {
        errors.push({
          code: "NON_MONOTONIC_SEQUENCE",
          path: `patterns[${i}].stops[${j}].sequence`,
          message: `Expected sequence ${j}, received ${ps.sequence} on pattern "${pattern.id}"`,
        });
      }
      if (ps.distanceFromPrevMeters !== null) {
        if (!Number.isFinite(ps.distanceFromPrevMeters) || ps.distanceFromPrevMeters < 0) {
          errors.push({
            code: "INVALID_DISTANCE",
            path: `patterns[${i}].stops[${j}].distanceFromPrevMeters`,
            message: `Negative or non-finite distance on pattern "${pattern.id}"`,
          });
        }
        if (ps.distanceOrigin === "none") {
          errors.push({
            code: "ORIGIN_MISMATCH",
            path: `patterns[${i}].stops[${j}].distanceOrigin`,
            message: `Non-null distance requires distanceOrigin !== "none"`,
          });
        }
      }
      if (ps.travelTimeFromPrevSec !== null) {
        if (!Number.isFinite(ps.travelTimeFromPrevSec) || ps.travelTimeFromPrevSec < 0) {
          errors.push({
            code: "INVALID_TRAVEL_TIME",
            path: `patterns[${i}].stops[${j}].travelTimeFromPrevSec`,
            message: `Negative or non-finite travel time on pattern "${pattern.id}"`,
          });
        }
        if (ps.travelTimeOrigin === "none") {
          errors.push({
            code: "ORIGIN_MISMATCH",
            path: `patterns[${i}].stops[${j}].travelTimeOrigin`,
            message: `Non-null travel time requires travelTimeOrigin !== "none"`,
          });
        }
      }
    }

    if (pattern.geometry) {
      for (let g = 0; g < pattern.geometry.length; g++) {
        const pt = pattern.geometry[g]!;
        if (!validateCoordinate(pt[1], pt[0])) {
          errors.push({
            code: "INVALID_GEOMETRY_COORDINATE",
            path: `patterns[${i}].geometry[${g}]`,
            message: `Geometry point [${pt[0]}, ${pt[1]}] on pattern "${pattern.id}" is outside Izmir bbox`,
          });
        }
      }
    }

    if (pattern.operatingDayAvailability) {
      const avail = pattern.operatingDayAvailability;
      if (!provenanceIds.has(avail.provenanceId)) {
        errors.push({
          code: "MISSING_PROVENANCE_REF",
          path: `patterns[${i}].operatingDayAvailability.provenanceId`,
          message: `Unknown provenanceId "${avail.provenanceId}" on pattern "${pattern.id}" operatingDayAvailability`,
        });
      }
      const entries = Object.entries(avail.byDay);
      if (entries.length === 0) {
        errors.push({
          code: "EMPTY_DAY_AVAILABILITY",
          path: `patterns[${i}].operatingDayAvailability.byDay`,
          message: `operatingDayAvailability.byDay on pattern "${pattern.id}" must not be empty`,
        });
      }
      for (const [dayKey, status] of entries) {
        const dayNum = Number(dayKey);
        if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 7) {
          errors.push({
            code: "INVALID_OPERATING_DAY_KEY",
            path: `patterns[${i}].operatingDayAvailability.byDay.${dayKey}`,
            message: `Invalid ISO day key "${dayKey}" on pattern "${pattern.id}" (expected 1..7)`,
          });
        }
        if (!status || !VALID_AVAILABILITY_STATUSES.has(status)) {
          errors.push({
            code: "INVALID_DAY_AVAILABILITY_STATUS",
            path: `patterns[${i}].operatingDayAvailability.byDay.${dayKey}`,
            message: `Invalid day availability status "${String(status)}" on pattern "${pattern.id}"`,
          });
        }
      }
    }
  }

  const tripIds = new Set<string>();
  for (let i = 0; i < snapshot.trips.length; i++) {
    const trip = snapshot.trips[i]!;
    if (tripIds.has(trip.id)) {
      errors.push({
        code: "DUPLICATE_TRIP_ID",
        path: `trips[${i}].id`,
        message: `Duplicate trip ID: ${trip.id}`,
      });
    }
    tripIds.add(trip.id);

    if (!routeIds.has(trip.routeId)) {
      errors.push({
        code: "DANGLING_ROUTE_REF",
        path: `trips[${i}].routeId`,
        message: `Trip "${trip.id}" references unknown routeId "${trip.routeId}"`,
      });
    }
    if (!patternIds.has(trip.patternId)) {
      errors.push({
        code: "DANGLING_PATTERN_REF",
        path: `trips[${i}].patternId`,
        message: `Trip "${trip.id}" references unknown patternId "${trip.patternId}"`,
      });
    }
    if (!calendarIds.has(trip.serviceId)) {
      errors.push({
        code: "DANGLING_CALENDAR_REF",
        path: `trips[${i}].serviceId`,
        message: `Trip "${trip.id}" references unknown serviceId "${trip.serviceId}"`,
      });
    }
    if (!provenanceIds.has(trip.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `trips[${i}].provenanceId`,
        message: `Unknown provenanceId "${trip.provenanceId}" on trip "${trip.id}"`,
      });
    }
    if (trip.stopTimes.length < 2) {
      errors.push({
        code: "TRIP_TOO_SHORT",
        path: `trips[${i}].stopTimes`,
        message: `Trip "${trip.id}" must contain at least 2 stopTimes`,
      });
    }
    for (let j = 0; j < trip.stopTimes.length; j++) {
      const st = trip.stopTimes[j]!;
      if (!stopIds.has(st.stopId)) {
        errors.push({
          code: "DANGLING_STOP_REF",
          path: `trips[${i}].stopTimes[${j}].stopId`,
          message: `Trip "${trip.id}" references unknown stopId "${st.stopId}"`,
        });
      }
      if (st.sequence !== j) {
        errors.push({
          code: "NON_MONOTONIC_SEQUENCE",
          path: `trips[${i}].stopTimes[${j}].sequence`,
          message: `Expected sequence ${j}, received ${st.sequence} on trip "${trip.id}"`,
        });
      }
      if (!isValidGtfsTime(st.arrivalTime) || !isValidGtfsTime(st.departureTime)) {
        errors.push({
          code: "INVALID_GTFS_TIME",
          path: `trips[${i}].stopTimes[${j}]`,
          message: `Invalid GTFS time (${st.arrivalTime} / ${st.departureTime}) on trip "${trip.id}"`,
        });
      }
    }
  }

  for (let i = 0; i < snapshot.frequencies.length; i++) {
    const freq = snapshot.frequencies[i]!;
    if (!patternIds.has(freq.patternId)) {
      errors.push({
        code: "DANGLING_PATTERN_REF",
        path: `frequencies[${i}].patternId`,
        message: `Frequency references unknown patternId "${freq.patternId}"`,
      });
    }
    if (freq.serviceId && !calendarIds.has(freq.serviceId)) {
      errors.push({
        code: "DANGLING_CALENDAR_REF",
        path: `frequencies[${i}].serviceId`,
        message: `Frequency references unknown serviceId "${freq.serviceId}"`,
      });
    }
    if (!provenanceIds.has(freq.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `frequencies[${i}].provenanceId`,
        message: `Unknown provenanceId "${freq.provenanceId}" on frequency[${i}]`,
      });
    }
  }

  const transferIds = new Set<string>();
  for (let i = 0; i < snapshot.transfers.length; i++) {
    const tr = snapshot.transfers[i]!;
    if (transferIds.has(tr.id)) {
      errors.push({
        code: "DUPLICATE_TRANSFER_ID",
        path: `transfers[${i}].id`,
        message: `Duplicate transfer ID: ${tr.id}`,
      });
    }
    transferIds.add(tr.id);

    if (tr.fromStopId === tr.toStopId) {
      errors.push({
        code: "SELF_TRANSFER",
        path: `transfers[${i}]`,
        message: `Transfer "${tr.id}" cannot connect stop "${tr.fromStopId}" to itself`,
      });
    }
    if (!stopIds.has(tr.fromStopId)) {
      errors.push({
        code: "DANGLING_STOP_REF",
        path: `transfers[${i}].fromStopId`,
        message: `Transfer "${tr.id}" references unknown fromStopId "${tr.fromStopId}"`,
      });
    }
    if (!stopIds.has(tr.toStopId)) {
      errors.push({
        code: "DANGLING_STOP_REF",
        path: `transfers[${i}].toStopId`,
        message: `Transfer "${tr.id}" references unknown toStopId "${tr.toStopId}"`,
      });
    }
    if (tr.origin !== "official" && tr.origin !== "manual_curated") {
      errors.push({
        code: "PROXIMITY_OR_INVALID_TRANSFER_ORIGIN",
        path: `transfers[${i}].origin`,
        message: `Transfer "${tr.id}" origin must be "official" or "manual_curated"`,
      });
    }
    if (tr.source === "manual_curation" && tr.verificationStatus === "official_verified") {
      errors.push({
        code: "INVALID_TRANSFER_VERIFICATION_CLAIM",
        path: `transfers[${i}].verificationStatus`,
        message: `Manually curated transfer "${tr.id}" cannot claim "official_verified"`,
      });
    }
    if (tr.provenanceId !== undefined && !provenanceIds.has(tr.provenanceId)) {
      errors.push({
        code: "MISSING_PROVENANCE_REF",
        path: `transfers[${i}].provenanceId`,
        message: `Transfer "${tr.id}" references unknown provenanceId "${tr.provenanceId}"`,
      });
    }
  }

  if (snapshot.quarantine.length > 0) {
    warnings.push({
      code: "QUARANTINED_RECORDS_PRESENT",
      path: "quarantine",
      message: `${snapshot.quarantine.length} record(s) quarantined during snapshot build`,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
