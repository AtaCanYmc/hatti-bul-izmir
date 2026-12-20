import {
  isValidGtfsDate,
  isValidGtfsTime,
  validateCoordinate,
  type AdapterDataQualityReport,
  type CalendarException,
  type PatternStop,
  type QuarantinedRecord,
  type RoutePattern,
  type ServiceCalendar,
  type ServiceFrequency,
  type SourceProvenance,
  type TransitRoute,
  type TransitStop,
  type TransitTransfer,
  type TransitTrip,
  type TripStopTime,
} from "../../transit-schema/index.js";
import { parseGtfsCsv, parseGtfsCsvLine, parseGtfsTimeToSeconds } from "../shared/gtfs-csv.js";

export interface EshotGtfsFiles {
  agency: string;
  stops: string;
  routes: string;
  trips: string;
  stopTimes: string;
  calendar: string;
  calendarDates?: string;
  shapes?: string;
  transfers?: string;
  feedInfo?: string;
}

export interface EshotOpenApiStop {
  DURAK_ID: number;
  DURAK_ADI: string;
  ENLEM: number;
  BOYLAM: number;
  DURAKTAN_GECEN_HATLAR: string;
}

export interface EshotOpenApiRoute {
  HAT_NO: number;
  HAT_ADI: string;
  GUZERGAH_ACIKLAMA: string;
  ACIKLAMA: string;
  HAT_BASLANGIC: string;
  HAT_BITIS: string;
}

export interface EshotOpenApiCrossCheck {
  stops?: EshotOpenApiStop[];
  routes?: EshotOpenApiRoute[];
  provenance?: SourceProvenance;
}

export interface EshotAdapterInput {
  gtfs: EshotGtfsFiles;
  gtfsProvenance: SourceProvenance;
  openApi?: EshotOpenApiCrossCheck;
  /** Materialize full TransitTrip[] (default true). Set false for pattern-only memory-lean builds. */
  includeTrips?: boolean;
}

export interface EshotAdapterResult {
  provenance: SourceProvenance[];
  stops: TransitStop[];
  routes: TransitRoute[];
  calendars: ServiceCalendar[];
  patterns: RoutePattern[];
  trips: TransitTrip[];
  frequencies: ServiceFrequency[];
  transfers: TransitTransfer[];
  quarantine: QuarantinedRecord[];
  report: AdapterDataQualityReport;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

interface RawStopTimeTuple {
  stopId: string;
  rawSeq: number;
  arrivalTime: string;
  departureTime: string;
}

/**
 * Memory-efficient single-pass parser for large GTFS stop_times.txt (2.2M+ rows).
 */
function parseStopTimesGrouped(
  csv: string,
  sourceId: string,
  quarantine: QuarantinedRecord[],
): Map<string, RawStopTimeTuple[]> {
  const grouped = new Map<string, RawStopTimeTuple[]>();
  const normalized = csv.startsWith("\uFEFF") ? csv.slice(1) : csv;
  const lines = normalized.split(/\r?\n/);

  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.trim() !== "") {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) return grouped;

  const headers = parseGtfsCsvLine(lines[headerIdx]!, ",");
  const idxTrip = headers.indexOf("trip_id");
  const idxArr = headers.indexOf("arrival_time");
  const idxDep = headers.indexOf("departure_time");
  const idxStop = headers.indexOf("stop_id");
  const idxSeq = headers.indexOf("stop_sequence");

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.trim() === "") continue;
    const cols = line.includes('"') ? parseGtfsCsvLine(line, ",") : line.split(",");
    const tripId = (cols[idxTrip] ?? "").trim();
    if (!tripId) {
      quarantine.push({
        sourceId,
        entityType: "trip",
        rawRecord: { lineIndex: i, raw: line },
        code: "MISSING_TRIP_ID",
        reason: "ESHOT stop_times row missing trip_id",
      });
      continue;
    }
    const tuple: RawStopTimeTuple = {
      stopId: (cols[idxStop] ?? "").trim(),
      rawSeq: Number((cols[idxSeq] ?? "").trim()),
      arrivalTime: (cols[idxArr] ?? "").trim(),
      departureTime: (cols[idxDep] ?? "").trim(),
    };
    const list = grouped.get(tripId);
    if (list) {
      list.push(tuple);
    } else {
      grouped.set(tripId, [tuple]);
    }
  }
  return grouped;
}

/**
 * Memory-efficient single-pass parser for large GTFS shapes.txt (414k+ rows).
 */
function parseShapesGrouped(
  csv: string,
  sourceId: string,
  quarantine: QuarantinedRecord[],
): Map<string, [number, number][]> {
  const rawGrouped = new Map<string, { seq: number; lon: number; lat: number }[]>();
  const normalized = csv.startsWith("\uFEFF") ? csv.slice(1) : csv;
  const lines = normalized.split(/\r?\n/);

  let headerIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i]!.trim() !== "") {
      headerIdx = i;
      break;
    }
  }
  if (headerIdx === -1) return new Map();

  const headers = parseGtfsCsvLine(lines[headerIdx]!, ",");
  const idxId = headers.indexOf("shape_id");
  const idxLat = headers.indexOf("shape_pt_lat");
  const idxLon = headers.indexOf("shape_pt_lon");
  const idxSeq = headers.indexOf("shape_pt_sequence");

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line || line.trim() === "") continue;
    const cols = line.includes('"') ? parseGtfsCsvLine(line, ",") : line.split(",");
    const shapeId = (cols[idxId] ?? "").trim();
    const lat = Number((cols[idxLat] ?? "").trim());
    const lon = Number((cols[idxLon] ?? "").trim());
    const seq = Number((cols[idxSeq] ?? "").trim());

    if (!shapeId || !Number.isFinite(seq) || !validateCoordinate(lat, lon)) {
      quarantine.push({
        sourceId,
        entityType: "pattern",
        rawRecord: { shape_id: shapeId, lat: cols[idxLat], lon: cols[idxLon], seq: cols[idxSeq] },
        code: "INVALID_SHAPE_POINT",
        reason: `Invalid ESHOT shape point on shape_id "${shapeId}" (${cols[idxLat]}, ${cols[idxLon]})`,
      });
      continue;
    }
    const list = rawGrouped.get(shapeId);
    if (list) {
      list.push({ seq, lon, lat });
    } else {
      rawGrouped.set(shapeId, [{ seq, lon, lat }]);
    }
  }

  const shapes = new Map<string, [number, number][]>();
  for (const [shapeId, pts] of rawGrouped.entries()) {
    pts.sort((a, b) => a.seq - b.seq);
    shapes.set(
      shapeId,
      pts.map((p) => [p.lon, p.lat]),
    );
  }
  return shapes;
}

export function buildEshotSnapshotSlice(input: EshotAdapterInput): EshotAdapterResult {
  const gtfsSourceId = input.gtfsProvenance.sourceId;
  const openApiSourceId = input.openApi?.provenance?.sourceId ?? "eshot-openapi";
  const includeTrips = input.includeTrips ?? true;

  const provenance: SourceProvenance[] = [input.gtfsProvenance];
  if (input.openApi?.provenance) {
    provenance.push(input.openApi.provenance);
  }

  const quarantine: QuarantinedRecord[] = [];
  const unmatchedIds: AdapterDataQualityReport["unmatchedIds"] = [];
  const missingSources: string[] = [];
  const assumptions: string[] = [
    "ESHOT GTFS route_id can differ from route_short_name (e.g. route_id=9022 for HAT_NO=691); canonical TransitRoute.id preserves GTFS route_id as eshot:<route_id> while shortName preserves HAT_NO.",
    "OpenAPI stop cross-check matches strictly by exact ID (stop_id === DURAK_ID); no name-similarity aliases are created.",
  ];
  const limitations: string[] = [];

  if (!input.gtfs.transfers) {
    missingSources.push("transfers.txt");
    limitations.push("ESHOT GTFS does not include transfers.txt; zero transfers are inferred from proximity.");
  }
  if (!input.gtfs.shapes) {
    missingSources.push("shapes.txt");
    limitations.push("ESHOT shapes.txt not provided; pattern geometryOrigin is set to 'none'.");
  }
  if (!input.gtfs.calendarDates) {
    missingSources.push("calendar_dates.txt");
  }
  if (!input.gtfs.feedInfo) {
    missingSources.push("feed_info.txt");
  }

  // 1. Agency
  const agencyRows = parseGtfsCsv(input.gtfs.agency);
  const defaultOperator = agencyRows[0]?.agency_name || "Eshot";

  // 2. Stops
  const rawStops = parseGtfsCsv(input.gtfs.stops);
  const stops: TransitStop[] = [];
  const stopById = new Map<string, TransitStop>();
  let quarantinedStops = 0;

  for (const row of rawStops) {
    const rawId = row.stop_id ?? "";
    const name = (row.stop_name ?? "").trim();
    const lat = Number(row.stop_lat);
    const lon = Number(row.stop_lon);

    if (!rawId || !name) {
      quarantinedStops++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "MISSING_REQUIRED_FIELD",
        reason: "ESHOT GTFS stop missing stop_id or stop_name",
      });
      continue;
    }
    const id = `eshot:${rawId}`;
    if (stopById.has(id)) {
      quarantinedStops++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "DUPLICATE_STOP_ID",
        reason: `Duplicate ESHOT GTFS stop_id: ${rawId}`,
      });
      continue;
    }
    if (!validateCoordinate(lat, lon)) {
      quarantinedStops++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "INVALID_COORDINATE",
        reason: `ESHOT stop ${rawId} (${name}) coordinate (${row.stop_lat}, ${row.stop_lon}) outside Izmir bbox`,
      });
      continue;
    }

    const stop: TransitStop = {
      id,
      sourceId: rawId,
      mode: "bus",
      name,
      lat,
      lon,
      isActive: true,
      origin: "official",
      provenanceId: gtfsSourceId,
    };
    stops.push(stop);
    stopById.set(id, stop);
  }

  // Exact-ID OpenAPI stop cross-check (no name-based aliasing)
  if (input.openApi?.stops) {
    const apiStopIds = new Set(input.openApi.stops.map((s) => String(s.DURAK_ID)));
    const gtfsStopIds = new Set(stops.map((s) => s.sourceId));

    for (const stop of stops) {
      if (!apiStopIds.has(stop.sourceId)) {
        unmatchedIds.push({
          source: gtfsSourceId,
          entityType: "stop",
          id: stop.sourceId,
          reason: `GTFS ESHOT stop "${stop.name}" (${stop.sourceId}) not found in OpenAPI eshot-otobus-duraklari.csv`,
        });
      }
    }
    for (const apiSt of input.openApi.stops) {
      const sid = String(apiSt.DURAK_ID);
      if (!gtfsStopIds.has(sid)) {
        unmatchedIds.push({
          source: openApiSourceId,
          entityType: "stop",
          id: sid,
          reason: `OpenAPI ESHOT stop "${apiSt.DURAK_ADI}" (${sid}) not found in GTFS stops.txt`,
        });
      }
    }
  }

  // 3. Routes
  const rawRoutes = parseGtfsCsv(input.gtfs.routes);
  const routes: TransitRoute[] = [];
  const routeIds = new Set<string>();
  const routeShortNames = new Set<string>();
  let quarantinedRoutes = 0;

  for (const row of rawRoutes) {
    const rawId = row.route_id ?? "";
    const shortName = (row.route_short_name ?? "").trim();
    const longName = (row.route_long_name ?? "").trim();
    if (!rawId || (!shortName && !longName)) {
      quarantinedRoutes++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "route",
        rawRecord: row,
        code: "MISSING_REQUIRED_FIELD",
        reason: "ESHOT GTFS route missing route_id or name",
      });
      continue;
    }
    const id = `eshot:${rawId}`;
    if (routeIds.has(id)) {
      quarantinedRoutes++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "route",
        rawRecord: row,
        code: "DUPLICATE_ROUTE_ID",
        reason: `Duplicate ESHOT GTFS route_id: ${rawId}`,
      });
      continue;
    }
    routeIds.add(id);
    if (shortName) routeShortNames.add(shortName);

    routes.push({
      id,
      sourceId: rawId,
      mode: "bus",
      shortName: shortName || rawId,
      longName: longName || shortName || rawId,
      operator: defaultOperator,
      origin: "official",
      provenanceId: gtfsSourceId,
    });
  }

  // OpenAPI route cross-check by route_short_name === HAT_NO
  if (input.openApi?.routes) {
    const apiHatNos = new Set(input.openApi.routes.map((r) => String(r.HAT_NO)));
    for (const r of routes) {
      if (!apiHatNos.has(r.shortName)) {
        unmatchedIds.push({
          source: gtfsSourceId,
          entityType: "route",
          id: r.shortName,
          reason: `GTFS ESHOT route "${r.shortName}" (${r.sourceId}) not found in OpenAPI eshot-otobus-hatlari.csv`,
        });
      }
    }
    for (const apiR of input.openApi.routes) {
      const no = String(apiR.HAT_NO);
      if (!routeShortNames.has(no)) {
        unmatchedIds.push({
          source: openApiSourceId,
          entityType: "route",
          id: no,
          reason: `OpenAPI ESHOT route ${no} ("${apiR.HAT_ADI}") not found in GTFS routes.txt`,
        });
      }
    }
  }

  // 4. Calendars & Calendar Dates
  const rawCalendars = parseGtfsCsv(input.gtfs.calendar);
  const calendars: ServiceCalendar[] = [];
  const calendarById = new Map<string, ServiceCalendar>();
  let quarantinedCalendars = 0;

  for (const row of rawCalendars) {
    const rawId = row.service_id ?? "";
    const startDate = row.start_date ?? "";
    const endDate = row.end_date ?? "";
    if (!rawId || !isValidGtfsDate(startDate) || !isValidGtfsDate(endDate)) {
      quarantinedCalendars++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "calendar",
        rawRecord: row,
        code: "INVALID_CALENDAR_ROW",
        reason: `Invalid ESHOT calendar row for service_id "${rawId}"`,
      });
      continue;
    }
    const id = `eshot:${rawId}`;
    if (calendarById.has(id)) {
      quarantinedCalendars++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "calendar",
        rawRecord: row,
        code: "DUPLICATE_CALENDAR_ID",
        reason: `Duplicate ESHOT calendar service_id: ${rawId}`,
      });
      continue;
    }
    const cal: ServiceCalendar = {
      id,
      sourceId: rawId,
      days: {
        monday: row.monday === "1",
        tuesday: row.tuesday === "1",
        wednesday: row.wednesday === "1",
        thursday: row.thursday === "1",
        friday: row.friday === "1",
        saturday: row.saturday === "1",
        sunday: row.sunday === "1",
      },
      startDate,
      endDate,
      exceptions: [],
      origin: "official",
      provenanceId: gtfsSourceId,
    };
    calendars.push(cal);
    calendarById.set(id, cal);
  }

  if (input.gtfs.calendarDates) {
    const rawDates = parseGtfsCsv(input.gtfs.calendarDates);
    for (const row of rawDates) {
      const rawId = row.service_id ?? "";
      const date = row.date ?? "";
      const exType = row.exception_type ?? "";
      const cal = calendarById.get(`eshot:${rawId}`);
      if (!cal || !isValidGtfsDate(date) || (exType !== "1" && exType !== "2")) {
        quarantinedCalendars++;
        quarantine.push({
          sourceId: gtfsSourceId,
          entityType: "calendar",
          rawRecord: row,
          code: "INVALID_CALENDAR_EXCEPTION",
          reason: `Invalid or orphan ESHOT calendar_dates row for service_id "${rawId}"`,
        });
        continue;
      }
      const ex: CalendarException = { date, exceptionType: exType === "1" ? "added" : "removed" };
      cal.exceptions.push(ex);
    }
  }

  // 5. Shapes
  const shapesById = input.gtfs.shapes ? parseShapesGrouped(input.gtfs.shapes, gtfsSourceId, quarantine) : new Map();

  // 6. Stop Times & Trips -> Directed Patterns
  const stopTimesByTrip = parseStopTimesGrouped(input.gtfs.stopTimes, gtfsSourceId, quarantine);
  const rawTrips = parseGtfsCsv(input.gtfs.trips);
  const trips: TransitTrip[] = [];
  const seenTripIds = new Set<string>();
  let quarantinedTrips = 0;

  interface PatternAccumulator {
    sig: string;
    routeId: string;
    directionId: 0 | 1;
    headsign: string;
    shapeId: string;
    stopIds: string[];
    serviceIds: Set<string>;
    segmentDurations: number[][];
    tripsRef: TransitTrip[];
  }
  const patternBySig = new Map<string, PatternAccumulator>();

  for (const row of rawTrips) {
    const rawTripId = row.trip_id ?? "";
    const rawRouteId = row.route_id ?? "";
    const rawServiceId = row.service_id ?? "";
    const rawDir = row.direction_id ?? "";
    const routeId = `eshot:${rawRouteId}`;
    const serviceId = `eshot:${rawServiceId}`;
    const tripId = `eshot:${rawTripId}`;

    if (!rawTripId || seenTripIds.has(tripId)) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: !rawTripId ? "MISSING_TRIP_ID" : "DUPLICATE_TRIP_ID",
        reason: `Invalid or duplicate ESHOT trip_id "${rawTripId}"`,
      });
      continue;
    }
    if (!routeIds.has(routeId)) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: "DANGLING_ROUTE_REF",
        reason: `Trip "${rawTripId}" references unknown route_id "${rawRouteId}"`,
      });
      continue;
    }
    if (!calendarById.has(serviceId)) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: "DANGLING_CALENDAR_REF",
        reason: `Trip "${rawTripId}" references unknown service_id "${rawServiceId}"`,
      });
      continue;
    }
    if (rawDir !== "0" && rawDir !== "1") {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: "INVALID_DIRECTION_ID",
        reason: `Trip "${rawTripId}" has invalid direction_id "${rawDir}"`,
      });
      continue;
    }
    const directionId: 0 | 1 = rawDir === "0" ? 0 : 1;

    const tripRawStops = stopTimesByTrip.get(rawTripId);
    if (!tripRawStops || tripRawStops.length < 2) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: "TRIP_TOO_SHORT",
        reason: `Trip "${rawTripId}" has fewer than 2 stop_times`,
      });
      continue;
    }

    const parsedStops: {
      stopId: string;
      rawSeq: number;
      arrivalTime: string;
      departureTime: string;
      arrSec: number;
      depSec: number;
    }[] = [];
    let stopTimeErr: { code: string; reason: string } | null = null;

    for (const st of tripRawStops) {
      const stopId = `eshot:${st.stopId}`;
      const arrSec = parseGtfsTimeToSeconds(st.arrivalTime);
      const depSec = parseGtfsTimeToSeconds(st.departureTime);
      if (!stopById.has(stopId)) {
        stopTimeErr = { code: "DANGLING_STOP_REF", reason: `Trip "${rawTripId}" references unknown stop_id "${st.stopId}"` };
        break;
      }
      if (!Number.isInteger(st.rawSeq) || st.rawSeq < 0) {
        stopTimeErr = { code: "INVALID_STOP_SEQUENCE", reason: `Trip "${rawTripId}" has invalid stop_sequence` };
        break;
      }
      if (!isValidGtfsTime(st.arrivalTime) || !isValidGtfsTime(st.departureTime) || arrSec === null || depSec === null) {
        stopTimeErr = { code: "INVALID_GTFS_TIME", reason: `Trip "${rawTripId}" has invalid time (${st.arrivalTime}/${st.departureTime})` };
        break;
      }
      parsedStops.push({
        stopId,
        rawSeq: st.rawSeq,
        arrivalTime: st.arrivalTime,
        departureTime: st.departureTime,
        arrSec,
        depSec,
      });
    }

    if (stopTimeErr) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: stopTimeErr.code,
        reason: stopTimeErr.reason,
      });
      continue;
    }

    parsedStops.sort((a, b) => a.rawSeq - b.rawSeq);
    let nonMonotonic = false;
    for (let k = 1; k < parsedStops.length; k++) {
      if (parsedStops[k]!.rawSeq <= parsedStops[k - 1]!.rawSeq) {
        nonMonotonic = true;
        break;
      }
    }
    if (nonMonotonic) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: "NON_MONOTONIC_SEQUENCE",
        reason: `Trip "${rawTripId}" contains duplicate or non-monotonic stop_sequence`,
      });
      continue;
    }

    const stopIds = parsedStops.map((s) => s.stopId);
    const sig = `${routeId}|dir${directionId}|${stopIds.join(",")}`;
    let acc = patternBySig.get(sig);
    if (!acc) {
      acc = {
        sig,
        routeId,
        directionId,
        headsign: (row.trip_headsign ?? "").trim() || stopById.get(stopIds[stopIds.length - 1]!)!.name,
        shapeId: (row.shape_id ?? "").trim(),
        stopIds,
        serviceIds: new Set<string>(),
        segmentDurations: Array.from({ length: stopIds.length }, () => []),
        tripsRef: [],
      };
      patternBySig.set(sig, acc);
    }
    acc.serviceIds.add(serviceId);
    if (!acc.shapeId && row.shape_id) {
      acc.shapeId = row.shape_id.trim();
    }

    acc.segmentDurations[0]!.push(0);
    for (let k = 1; k < parsedStops.length; k++) {
      const delta = parsedStops[k]!.arrSec - parsedStops[k - 1]!.depSec;
      if (delta >= 0) {
        acc.segmentDurations[k]!.push(delta);
      }
    }

    seenTripIds.add(tripId);
    if (includeTrips) {
      const tripStopTimes: TripStopTime[] = parsedStops.map((s, idx) => ({
        stopId: s.stopId,
        sequence: idx,
        arrivalTime: s.arrivalTime,
        departureTime: s.departureTime,
      }));
      const tripObj: TransitTrip = {
        id: tripId,
        sourceId: rawTripId,
        routeId,
        patternId: "",
        serviceId,
        directionId,
        headsign: (row.trip_headsign ?? "").trim() || acc.headsign,
        ...(row.wheelchair_accessible === "1" ? { wheelchairAccessible: true } : {}),
        ...(row.bikes_allowed === "1" ? { bikesAllowed: true } : {}),
        stopTimes: tripStopTimes,
        origin: "official",
        provenanceId: gtfsSourceId,
      };
      acc.tripsRef.push(tripObj);
      trips.push(tripObj);
    }
  }

  // Flag orphan stop_times
  const validRawTripIds = new Set(rawTrips.map((t) => t.trip_id ?? ""));
  for (const [orphanTripId, orphanRows] of stopTimesByTrip.entries()) {
    if (!validRawTripIds.has(orphanTripId)) {
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: { trip_id: orphanTripId, rowCount: orphanRows.length },
        code: "ORPHAN_STOP_TIMES",
        reason: `ESHOT stop_times references unknown trip_id "${orphanTripId}" (${orphanRows.length} rows)`,
      });
    }
  }

  // Deterministic pattern ordering & shape attachment
  const sortedAccs = Array.from(patternBySig.values()).sort((a, b) => a.sig.localeCompare(b.sig));
  const patterns: RoutePattern[] = [];

  for (let i = 0; i < sortedAccs.length; i++) {
    const acc = sortedAccs[i]!;
    const patternId = `${acc.routeId}:dir${acc.directionId}:p${i}`;
    for (const t of acc.tripsRef) {
      t.patternId = patternId;
    }

    const patternStops: PatternStop[] = acc.stopIds.map((stopId, idx) => {
      const durations = acc.segmentDurations[idx]!;
      const travelTimeFromPrevSec = idx === 0 ? 0 : durations.length > 0 ? median(durations) : null;
      return {
        stopId,
        sequence: idx,
        distanceFromPrevMeters: null,
        distanceOrigin: "none",
        travelTimeFromPrevSec,
        travelTimeOrigin: travelTimeFromPrevSec !== null ? "official" : "none",
      };
    });

    const shapeGeom = acc.shapeId ? shapesById.get(acc.shapeId) : undefined;
    patterns.push({
      id: patternId,
      routeId: acc.routeId,
      directionId: acc.directionId,
      headsign: acc.headsign,
      serviceIds: Array.from(acc.serviceIds).sort(),
      stops: patternStops,
      ...(shapeGeom && shapeGeom.length >= 2
        ? { geometry: shapeGeom, geometryOrigin: "official" as const }
        : { geometryOrigin: "none" as const }),
      origin: "official",
      provenanceId: gtfsSourceId,
    });
  }

  stops.sort((a, b) => a.id.localeCompare(b.id));
  routes.sort((a, b) => a.id.localeCompare(b.id));
  calendars.sort((a, b) => a.id.localeCompare(b.id));
  trips.sort((a, b) => a.id.localeCompare(b.id));
  unmatchedIds.sort((a, b) => a.entityType.localeCompare(b.entityType) || a.id.localeCompare(b.id));

  const report: AdapterDataQualityReport = {
    adapter: "eshot-gtfs-adapter",
    mode: "bus",
    counts: {
      stops: { total: rawStops.length, valid: stops.length, quarantined: quarantinedStops },
      routes: { total: rawRoutes.length, valid: routes.length, quarantined: quarantinedRoutes },
      calendars: { total: rawCalendars.length, valid: calendars.length, quarantined: quarantinedCalendars },
      patterns: { total: patterns.length, valid: patterns.length, quarantined: 0 },
      trips: { total: rawTrips.length, valid: seenTripIds.size, quarantined: quarantinedTrips },
      frequencies: { total: 0, valid: 0, quarantined: 0 },
    },
    unmatchedIds,
    missingSources,
    assumptions,
    limitations,
  };

  return {
    provenance,
    stops,
    routes,
    calendars,
    patterns,
    trips,
    frequencies: [],
    transfers: [],
    quarantine,
    report,
  };
}
