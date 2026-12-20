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
import {
  normalizeTurkishStationName,
  parseGtfsCsv,
  parseGtfsTimeToSeconds,
} from "../shared/gtfs-csv.js";

export interface TramvayGtfsFiles {
  agency: string;
  stops: string;
  routes: string;
  trips: string;
  stopTimes: string;
  calendar: string;
  calendarDates?: string;
  feedInfo?: string;
  shapes?: string;
  transfers?: string;
}

export interface TramvayOpenApiHat {
  HatId: number;
  Adi: string;
  Aciklama: string;
  HatBaslangic: string;
  HatBitis: string;
}

export interface TramvayOpenApiStation {
  IstasyonId: number;
  Adi: string;
  Enlem: number;
  Boylam: number;
}

export interface TramvayOpenApiFrequency {
  Sira: number;
  BaslangicSaati: string;
  BitisSaati: string;
  Aralik: number;
  TarifeId: number;
  SeferId: number;
}

export interface TramvayOpenApiDistance {
  ISTASYON_ID: number | string;
  ISTASYON_ADI: string;
  ISTASYON_SIRASI: number | string;
  MESAFE: number | string;
}

export type TramvayDistanceLineKey = "karsiyaka" | "konak-sag" | "konak-sol" | "cigili";

export interface TramvayOpenApiCrossCheck {
  hats?: TramvayOpenApiHat[];
  stationsByHat?: Record<number, TramvayOpenApiStation[]>;
  frequenciesByHat?: Record<number, TramvayOpenApiFrequency[]>;
  distancesByLine?: Partial<Record<TramvayDistanceLineKey, TramvayOpenApiDistance[]>>;
  provenance?: SourceProvenance;
}

export interface TramvayAdapterInput {
  gtfs: TramvayGtfsFiles;
  gtfsProvenance: SourceProvenance;
  openApi?: TramvayOpenApiCrossCheck;
}

export interface TramvayAdapterResult {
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

export function buildTramvaySnapshotSlice(input: TramvayAdapterInput): TramvayAdapterResult {
  const gtfsSourceId = input.gtfsProvenance.sourceId;
  const openApiSourceId = input.openApi?.provenance?.sourceId ?? "tramvay-openapi";
  const provenance: SourceProvenance[] = [input.gtfsProvenance];
  if (input.openApi?.provenance) {
    provenance.push(input.openApi.provenance);
  }

  const quarantine: QuarantinedRecord[] = [];
  const unmatchedIds: AdapterDataQualityReport["unmatchedIds"] = [];
  const missingSources: string[] = [];
  const assumptions: string[] = [];
  const limitations: string[] = [];

  if (!input.gtfs.shapes) {
    missingSources.push("shapes.txt");
    limitations.push("Tramvay GTFS does not include shapes.txt; pattern geometryOrigin is set to 'none'.");
  }
  if (!input.gtfs.transfers) {
    missingSources.push("transfers.txt");
    limitations.push("Tramvay GTFS does not include transfers.txt; zero transfers are inferred by proximity.");
  }

  // 1. Agency
  const agencyRows = parseGtfsCsv(input.gtfs.agency);
  const agencyNameById = new Map<string, string>();
  for (const row of agencyRows) {
    const id = row.agency_id ?? "";
    const name = row.agency_name ?? "İzmir Tramvay";
    if (id) {
      agencyNameById.set(id, name);
    }
  }
  const defaultOperator = agencyRows[0]?.agency_name || "İzmir Tramvay";

  // 2. Stops
  const rawStops = parseGtfsCsv(input.gtfs.stops);
  const stops: TransitStop[] = [];
  const stopById = new Map<string, TransitStop>();
  const stopByNormalizedName = new Map<string, TransitStop>();
  const seenStopIds = new Set<string>();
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
        reason: "Tramvay GTFS stop missing stop_id or stop_name",
      });
      continue;
    }
    const id = `tram:${rawId}`;
    if (seenStopIds.has(id)) {
      quarantinedStops++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "DUPLICATE_STOP_ID",
        reason: `Duplicate Tramvay GTFS stop_id: ${rawId}`,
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
        reason: `Stop ${rawId} coordinate (${row.stop_lat}, ${row.stop_lon}) outside Izmir bbox`,
      });
      continue;
    }

    seenStopIds.add(id);
    const stop: TransitStop = {
      id,
      sourceId: rawId,
      mode: "tram",
      name,
      lat,
      lon,
      isActive: true,
      origin: "official",
      provenanceId: gtfsSourceId,
    };
    stops.push(stop);
    stopById.set(id, stop);
    stopByNormalizedName.set(normalizeTurkishStationName(name), stop);
  }

  // Cross-check OpenAPI station IDs and names
  if (input.openApi?.stationsByHat) {
    const apiStationsById = new Map<string, TramvayOpenApiStation>();
    for (const list of Object.values(input.openApi.stationsByHat)) {
      for (const st of list) {
        apiStationsById.set(String(st.IstasyonId), st);
      }
    }

    const gtfsRawIds = new Set(stops.map((s) => s.sourceId));
    let formattingDiffCount = 0;

    for (const [sid, apiSt] of apiStationsById.entries()) {
      if (!gtfsRawIds.has(sid)) {
        unmatchedIds.push({
          source: openApiSourceId,
          entityType: "stop",
          id: sid,
          reason: `OpenAPI Tramvay station "${apiSt.Adi.trim()}" (${sid}) not found in GTFS stops.txt`,
        });
      }
    }
    for (const stop of stops) {
      const apiSt = apiStationsById.get(stop.sourceId);
      if (!apiSt) {
        unmatchedIds.push({
          source: gtfsSourceId,
          entityType: "stop",
          id: stop.sourceId,
          reason: `GTFS Tramvay stop "${stop.name}" (${stop.sourceId}) not found in OpenAPI tramvay/istasyonlar`,
        });
      } else if (apiSt.Adi.trim() !== stop.name) {
        formattingDiffCount++;
      }
    }
    if (formattingDiffCount > 0) {
      limitations.push(
        `${formattingDiffCount} Tramvay stop(s) have minor name formatting differences between GTFS and OpenAPI (e.g. "Köprü (Deniz)" vs "Köprü(Deniz)"); GTFS stop_name is preserved as canonical.`,
      );
    }
  }

  // 3. Routes
  const rawRoutes = parseGtfsCsv(input.gtfs.routes);
  const routes: TransitRoute[] = [];
  const routeIds = new Set<string>();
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
        reason: "Tramvay GTFS route missing route_id or name",
      });
      continue;
    }
    const id = `tram:${rawId}`;
    if (routeIds.has(id)) {
      quarantinedRoutes++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "route",
        rawRecord: row,
        code: "DUPLICATE_ROUTE_ID",
        reason: `Duplicate Tramvay GTFS route_id: ${rawId}`,
      });
      continue;
    }
    routeIds.add(id);
    const agencyId = row.agency_id || undefined;
    routes.push({
      id,
      sourceId: rawId,
      mode: "tram",
      shortName: shortName || rawId,
      longName: longName || shortName || rawId,
      operator: (agencyId && agencyNameById.get(agencyId)) || defaultOperator,
      ...(agencyId ? { agencyId } : {}),
      ...(row.route_color ? { color: row.route_color } : {}),
      ...(row.route_text_color ? { textColor: row.route_text_color } : {}),
      origin: "official",
      provenanceId: gtfsSourceId,
    });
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
        reason: `Invalid calendar row for service_id "${rawId}"`,
      });
      continue;
    }
    const id = `tram:${rawId}`;
    if (calendarById.has(id)) {
      quarantinedCalendars++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "calendar",
        rawRecord: row,
        code: "DUPLICATE_CALENDAR_ID",
        reason: `Duplicate calendar service_id: ${rawId}`,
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
      const cal = calendarById.get(`tram:${rawId}`);
      if (!cal || !isValidGtfsDate(date) || (exType !== "1" && exType !== "2")) {
        quarantinedCalendars++;
        quarantine.push({
          sourceId: gtfsSourceId,
          entityType: "calendar",
          rawRecord: row,
          code: "INVALID_CALENDAR_EXCEPTION",
          reason: `Invalid or orphan calendar_dates row for service_id "${rawId}"`,
        });
        continue;
      }
      const exception: CalendarException = {
        date,
        exceptionType: exType === "1" ? "added" : "removed",
      };
      cal.exceptions.push(exception);
    }
  }

  // 5. Optional OpenAPI Distance CSVs (matched by normalized Turkish name)
  const pairDistanceMeters = new Map<string, number>();
  if (input.openApi?.distancesByLine && Object.keys(input.openApi.distancesByLine).length > 0) {
    assumptions.push(
      "OpenAPI tramvay durak-mesafeleri CSVs use synthetic ISTASYON_IDs (1..19) incompatible with GTFS/OpenAPI IstasyonId; distances are matched by normalized Turkish station name and tagged distanceOrigin='inferred'.",
    );
    const lineKeys = Object.keys(input.openApi.distancesByLine).sort() as TramvayDistanceLineKey[];
    for (const lineKey of lineKeys) {
      const rows = input.openApi.distancesByLine[lineKey];
      if (!rows || rows.length === 0) continue;
      const ordered = [...rows].sort((a, b) => Number(a.ISTASYON_SIRASI) - Number(b.ISTASYON_SIRASI));
      let prevStopId: string | null = null;
      const isBidirectional = lineKey === "karsiyaka";

      for (const row of ordered) {
        const norm = normalizeTurkishStationName(String(row.ISTASYON_ADI ?? ""));
        const matchedStop = stopByNormalizedName.get(norm);
        const distMeters = Number(row.MESAFE);
        if (!matchedStop) {
          unmatchedIds.push({
            source: openApiSourceId,
            entityType: "distance",
            id: `${lineKey}:${String(row.ISTASYON_ID)}`,
            reason: `Distance CSV (${lineKey}) station "${row.ISTASYON_ADI}" could not be matched to any GTFS stop`,
          });
          quarantine.push({
            sourceId: openApiSourceId,
            entityType: "distance",
            rawRecord: { lineKey, ...row },
            code: "UNMATCHED_DISTANCE_STATION",
            reason: `Could not match distance row "${row.ISTASYON_ADI}" (${lineKey}) to GTFS stop`,
          });
          prevStopId = null;
          continue;
        }
        if (!Number.isFinite(distMeters) || distMeters < 0) {
          quarantine.push({
            sourceId: openApiSourceId,
            entityType: "distance",
            rawRecord: { lineKey, ...row },
            code: "INVALID_DISTANCE_VALUE",
            reason: `Invalid MESAFE "${row.MESAFE}" for "${row.ISTASYON_ADI}" (${lineKey})`,
          });
          prevStopId = matchedStop.id;
          continue;
        }
        if (prevStopId && distMeters > 0) {
          pairDistanceMeters.set(`${prevStopId}|${matchedStop.id}`, distMeters);
          if (isBidirectional) {
            pairDistanceMeters.set(`${matchedStop.id}|${prevStopId}`, distMeters);
          }
        }
        prevStopId = matchedStop.id;
      }
    }
  }

  // 6. Stop Times & Trips -> Directed Patterns
  const rawStopTimes = parseGtfsCsv(input.gtfs.stopTimes);
  const stopTimesByTrip = new Map<string, Record<string, string>[]>();
  for (const row of rawStopTimes) {
    const tripId = row.trip_id ?? "";
    if (!tripId) {
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: "MISSING_TRIP_ID",
        reason: "stop_times row missing trip_id",
      });
      continue;
    }
    const list = stopTimesByTrip.get(tripId);
    if (list) {
      list.push(row);
    } else {
      stopTimesByTrip.set(tripId, [row]);
    }
  }

  const rawTrips = parseGtfsCsv(input.gtfs.trips);
  const trips: TransitTrip[] = [];
  const seenTripIds = new Set<string>();
  let quarantinedTrips = 0;

  interface PatternAccumulator {
    sig: string;
    routeId: string;
    directionId: 0 | 1;
    headsign: string;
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
    const routeId = `tram:${rawRouteId}`;
    const serviceId = `tram:${rawServiceId}`;
    const tripId = `tram:${rawTripId}`;

    if (!rawTripId || seenTripIds.has(tripId)) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: !rawTripId ? "MISSING_TRIP_ID" : "DUPLICATE_TRIP_ID",
        reason: `Invalid or duplicate trip_id "${rawTripId}"`,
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

    const parsedStopTimes: {
      stopId: string;
      rawSeq: number;
      arrivalTime: string;
      departureTime: string;
      arrSec: number;
      depSec: number;
    }[] = [];
    let stopTimeError: { code: string; reason: string } | null = null;

    for (const stRow of tripRawStops) {
      const stopId = `tram:${stRow.stop_id ?? ""}`;
      const rawSeq = Number(stRow.stop_sequence);
      const arrivalTime = stRow.arrival_time ?? "";
      const departureTime = stRow.departure_time ?? "";
      const arrSec = parseGtfsTimeToSeconds(arrivalTime);
      const depSec = parseGtfsTimeToSeconds(departureTime);

      if (!stopById.has(stopId)) {
        stopTimeError = {
          code: "DANGLING_STOP_REF",
          reason: `Trip "${rawTripId}" references unknown stop_id "${stRow.stop_id}"`,
        };
        break;
      }
      if (!Number.isInteger(rawSeq) || rawSeq < 0) {
        stopTimeError = {
          code: "INVALID_STOP_SEQUENCE",
          reason: `Trip "${rawTripId}" has invalid stop_sequence "${stRow.stop_sequence}"`,
        };
        break;
      }
      if (!isValidGtfsTime(arrivalTime) || !isValidGtfsTime(departureTime) || arrSec === null || depSec === null) {
        stopTimeError = {
          code: "INVALID_GTFS_TIME",
          reason: `Trip "${rawTripId}" has invalid time (${arrivalTime}/${departureTime})`,
        };
        break;
      }
      parsedStopTimes.push({ stopId, rawSeq, arrivalTime, departureTime, arrSec, depSec });
    }

    if (stopTimeError) {
      quarantinedTrips++;
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: row,
        code: stopTimeError.code,
        reason: stopTimeError.reason,
      });
      continue;
    }

    parsedStopTimes.sort((a, b) => a.rawSeq - b.rawSeq);
    let nonMonotonic = false;
    for (let k = 1; k < parsedStopTimes.length; k++) {
      if (parsedStopTimes[k]!.rawSeq <= parsedStopTimes[k - 1]!.rawSeq) {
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

    const stopIds = parsedStopTimes.map((s) => s.stopId);
    const sig = `${routeId}|dir${directionId}|${stopIds.join(",")}`;
    let acc = patternBySig.get(sig);
    if (!acc) {
      acc = {
        sig,
        routeId,
        directionId,
        headsign: (row.trip_headsign ?? "").trim() || stopById.get(stopIds[stopIds.length - 1]!)!.name,
        stopIds,
        serviceIds: new Set<string>(),
        segmentDurations: Array.from({ length: stopIds.length }, () => []),
        tripsRef: [],
      };
      patternBySig.set(sig, acc);
    }
    acc.serviceIds.add(serviceId);

    acc.segmentDurations[0]!.push(0);
    for (let k = 1; k < parsedStopTimes.length; k++) {
      const delta = parsedStopTimes[k]!.arrSec - parsedStopTimes[k - 1]!.depSec;
      if (delta >= 0) {
        acc.segmentDurations[k]!.push(delta);
      }
    }

    const tripStopTimes: TripStopTime[] = parsedStopTimes.map((s, idx) => ({
      stopId: s.stopId,
      sequence: idx,
      arrivalTime: s.arrivalTime,
      departureTime: s.departureTime,
    }));

    seenTripIds.add(tripId);
    const tripObj: TransitTrip = {
      id: tripId,
      sourceId: rawTripId,
      routeId,
      patternId: "", // Assigned deterministically below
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

  // Flag orphan stop_times
  const validRawTripIds = new Set(rawTrips.map((t) => t.trip_id ?? ""));
  for (const [orphanTripId, orphanRows] of stopTimesByTrip.entries()) {
    if (!validRawTripIds.has(orphanTripId)) {
      quarantine.push({
        sourceId: gtfsSourceId,
        entityType: "trip",
        rawRecord: { trip_id: orphanTripId, rowCount: orphanRows.length },
        code: "ORPHAN_STOP_TIMES",
        reason: `stop_times references unknown trip_id "${orphanTripId}" (${orphanRows.length} rows)`,
      });
    }
  }

  // Deterministic pattern ordering & ID assignment
  const sortedAccs = Array.from(patternBySig.values()).sort((a, b) => a.sig.localeCompare(b.sig));
  const patterns: RoutePattern[] = [];
  const patternByStopSeq = new Map<string, RoutePattern>();

  for (let i = 0; i < sortedAccs.length; i++) {
    const acc = sortedAccs[i]!;
    const patternId = `${acc.routeId}:dir${acc.directionId}:p${i}`;
    for (const t of acc.tripsRef) {
      t.patternId = patternId;
    }

    const patternStops: PatternStop[] = acc.stopIds.map((stopId, idx) => {
      const durations = acc.segmentDurations[idx]!;
      const travelTimeFromPrevSec = idx === 0 ? 0 : durations.length > 0 ? median(durations) : null;
      let distanceFromPrevMeters: number | null = idx === 0 && pairDistanceMeters.size > 0 ? 0 : null;
      let distanceOrigin: PatternStop["distanceOrigin"] = idx === 0 && pairDistanceMeters.size > 0 ? "inferred" : "none";

      if (idx > 0) {
        const key = `${acc.stopIds[idx - 1]}|${stopId}`;
        const d = pairDistanceMeters.get(key);
        if (d !== undefined) {
          distanceFromPrevMeters = d;
          distanceOrigin = "inferred";
        }
      }

      return {
        stopId,
        sequence: idx,
        distanceFromPrevMeters,
        distanceOrigin,
        travelTimeFromPrevSec,
        travelTimeOrigin: travelTimeFromPrevSec !== null ? "official" : "none",
      };
    });

    const pattern: RoutePattern = {
      id: patternId,
      routeId: acc.routeId,
      directionId: acc.directionId,
      headsign: acc.headsign,
      serviceIds: Array.from(acc.serviceIds).sort(),
      stops: patternStops,
      geometryOrigin: "none",
      origin: "official",
      provenanceId: gtfsSourceId,
    };
    patterns.push(pattern);
    patternByStopSeq.set(acc.stopIds.join(","), pattern);
  }

  // 7. Cross-check OpenAPI HatId sequences & frequencies
  const frequencies: ServiceFrequency[] = [];
  let quarantinedFrequencies = 0;

  if (input.openApi?.stationsByHat) {
    const hatIds = Object.keys(input.openApi.stationsByHat)
      .map(Number)
      .sort((a, b) => a - b);

    for (const hatId of hatIds) {
      const apiList = input.openApi.stationsByHat[hatId] ?? [];
      const apiSeq = apiList.map((s) => `tram:${s.IstasyonId}`).join(",");
      const matchedPattern = patternByStopSeq.get(apiSeq);

      if (!matchedPattern) {
        unmatchedIds.push({
          source: openApiSourceId,
          entityType: "pattern",
          id: `HatId:${hatId}`,
          reason: `OpenAPI HatId ${hatId} stop sequence (${apiList.length} stops) does not exactly match any GTFS directed pattern`,
        });
        continue;
      }

      const hatFreqs = input.openApi.frequenciesByHat?.[hatId] ?? [];
      for (const row of hatFreqs) {
        const calType =
          row.TarifeId === 1 ? "weekday" : row.TarifeId === 2 ? "saturday" : row.TarifeId === 3 ? "sunday" : null;
        if (!calType || !Number.isFinite(row.Aralik) || row.Aralik <= 0) {
          quarantinedFrequencies++;
          quarantine.push({
            sourceId: openApiSourceId,
            entityType: "frequency",
            rawRecord: { hatId, ...row },
            code: "INVALID_FREQUENCY_ROW",
            reason: `Invalid Tramvay OpenAPI frequency row for HatId ${hatId} (TarifeId=${row.TarifeId}, Aralik=${row.Aralik})`,
          });
          continue;
        }
        const mappedServiceId = `tram:${calType.toUpperCase()}`;
        frequencies.push({
          patternId: matchedPattern.id,
          ...(calendarById.has(mappedServiceId) ? { serviceId: mappedServiceId } : {}),
          calendarType: calType,
          startTime: row.BaslangicSaati,
          endTime: row.BitisSaati,
          headwaySec: Math.round(row.Aralik * 60),
          origin: "official",
          provenanceId: openApiSourceId,
        });
      }
    }
  }

  // Deterministic sorting across all collections
  stops.sort((a, b) => a.id.localeCompare(b.id));
  routes.sort((a, b) => a.id.localeCompare(b.id));
  calendars.sort((a, b) => a.id.localeCompare(b.id));
  trips.sort((a, b) => a.id.localeCompare(b.id));
  frequencies.sort(
    (a, b) =>
      a.patternId.localeCompare(b.patternId) ||
      a.calendarType.localeCompare(b.calendarType) ||
      a.startTime.localeCompare(b.startTime),
  );
  unmatchedIds.sort((a, b) => a.entityType.localeCompare(b.entityType) || a.id.localeCompare(b.id));

  const totalInputFreqs = input.openApi?.frequenciesByHat
    ? Object.values(input.openApi.frequenciesByHat).reduce((acc, arr) => acc + arr.length, 0)
    : 0;

  const report: AdapterDataQualityReport = {
    adapter: "tramvay-gtfs-adapter",
    mode: "tram",
    counts: {
      stops: { total: rawStops.length, valid: stops.length, quarantined: quarantinedStops },
      routes: { total: rawRoutes.length, valid: routes.length, quarantined: quarantinedRoutes },
      calendars: { total: rawCalendars.length, valid: calendars.length, quarantined: quarantinedCalendars },
      patterns: { total: patterns.length, valid: patterns.length, quarantined: 0 },
      trips: { total: rawTrips.length, valid: trips.length, quarantined: quarantinedTrips },
      frequencies: {
        total: totalInputFreqs,
        valid: frequencies.length,
        quarantined: quarantinedFrequencies,
      },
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
    frequencies,
    transfers: [],
    quarantine,
    report,
  };
}
