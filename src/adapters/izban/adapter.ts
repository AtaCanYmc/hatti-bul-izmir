import {
  isValidGtfsTime,
  validateCoordinate,
  type AdapterDataQualityReport,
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
} from "../../transit-schema/index.js";
import { parseGtfsTimeToSeconds } from "../shared/gtfs-csv.js";

export interface IzbanApiStation {
  IstasyonId: number;
  IstasyonAdi: string;
  IstasyonSirasi: number;
  Boylam: number | string;
  Enlem: number | string;
}

export interface IzbanApiDistance {
  ISTASYON_ID: number | string;
  ISTASYON_ADI: string;
  /** Known upstream CSV typo ("ISTAYON_SIRASI") */
  ISTAYON_SIRASI?: number | string;
  /** Fallback in case upstream corrects the column name */
  ISTASYON_SIRASI?: number | string;
  MESAFE: number | string;
}

export interface IzbanApiScheduleRow {
  HareketIstasyonId: number;
  HareketIstasyonAdi: string;
  VarisIstasyonId: number;
  VarisIstasyonAdi: string;
  HareketSaati: string;
  VarisSaati: string;
}

export interface IzbanAdapterInput {
  stations: IzbanApiStation[];
  distances: IzbanApiDistance[];
  /** Directed adjacent-station schedules keyed by "<fromStationId>-><toStationId>" */
  schedulesByPair?: Record<string, IzbanApiScheduleRow[]>;
  stationsProvenance: SourceProvenance;
  distancesProvenance?: SourceProvenance;
  schedulesProvenance?: SourceProvenance;
}

export interface IzbanAdapterResult {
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

function parseCoordinateValue(raw: number | string): number {
  if (typeof raw === "number") {
    return raw;
  }
  const cleaned = raw.trim().replace(",", ".");
  if (!cleaned || !/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(cleaned)) {
    return Number.NaN;
  }
  return Number(cleaned);
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return Math.round((sorted[mid - 1]! + sorted[mid]!) / 2);
}

export function buildIzbanSnapshotSlice(input: IzbanAdapterInput): IzbanAdapterResult {
  const stationsSourceId = input.stationsProvenance.sourceId;
  const distancesSourceId = input.distancesProvenance?.sourceId ?? stationsSourceId;
  const schedulesSourceId = input.schedulesProvenance?.sourceId ?? stationsSourceId;

  const provenanceMap = new Map<string, SourceProvenance>();
  provenanceMap.set(input.stationsProvenance.sourceId, input.stationsProvenance);
  if (input.distancesProvenance) {
    provenanceMap.set(input.distancesProvenance.sourceId, input.distancesProvenance);
  }
  if (input.schedulesProvenance) {
    provenanceMap.set(input.schedulesProvenance.sourceId, input.schedulesProvenance);
  }
  const provenance = Array.from(provenanceMap.values()).sort((a, b) => a.sourceId.localeCompare(b.sourceId));

  const quarantine: QuarantinedRecord[] = [];
  const unmatchedIds: AdapterDataQualityReport["unmatchedIds"] = [];
  const missingSources = ["gtfs_fresh_feed", "shapes", "calendars", "trips", "transfers"];
  const assumptions = [
    "Canonical station ordering is derived from izban-duraklar-arasi-mesafe.csv ISTAYON_SIRASI (0=Selçuk .. 40=Aliağa) because izban/istasyonlar IstasyonSirasi contains negative values (-1, -2).",
    "Forward direction (Selçuk -> Aliağa, dir0) inter-station distances are tagged distanceOrigin='official'; reverse direction (Aliağa -> Selçuk, dir1) physical track distances are tagged distanceOrigin='inferred'.",
  ];
  const limitations = [
    "Official İZBAN GTFS feed is stale (2023-03-21) and excluded; OpenAPI endpoints are used as primary source.",
    "OpenAPI does not provide GTFS service calendars, linked multi-stop trips, headway tables, route shapes, or transfers; none are invented.",
    "İZBAN operates overlapping corridor services (Aliağa-Menemen, Menemen-Cumaovası/Tepeköy, Tepeköy-Selçuk) with different daily departure counts; adjacent-pair schedules reflect verified direct segment durations only.",
  ];

  // 1. Validate & normalize stations
  const stops: TransitStop[] = [];
  const stopByRawId = new Map<string, TransitStop>();
  let quarantinedStops = 0;

  for (const row of input.stations) {
    const rawId = Number.isInteger(row.IstasyonId) ? String(row.IstasyonId) : "";
    const name = (row.IstasyonAdi ?? "").trim();
    const lat = parseCoordinateValue(row.Enlem);
    const lon = parseCoordinateValue(row.Boylam);

    if (!rawId || !name) {
      quarantinedStops++;
      quarantine.push({
        sourceId: stationsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "MISSING_REQUIRED_FIELD",
        reason: "İZBAN station missing IstasyonId or IstasyonAdi",
      });
      continue;
    }
    if (stopByRawId.has(rawId)) {
      quarantinedStops++;
      quarantine.push({
        sourceId: stationsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "DUPLICATE_STOP_ID",
        reason: `Duplicate İZBAN IstasyonId: ${rawId}`,
      });
      continue;
    }
    if (!validateCoordinate(lat, lon)) {
      quarantinedStops++;
      quarantine.push({
        sourceId: stationsSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "INVALID_COORDINATE",
        reason: `İZBAN station ${rawId} (${name}) has invalid coordinate (${String(row.Enlem)}, ${String(row.Boylam)})`,
      });
      continue;
    }

    const stop: TransitStop = {
      id: `izban:${rawId}`,
      sourceId: rawId,
      mode: "rail",
      name,
      lat,
      lon,
      isActive: true,
      origin: "official",
      provenanceId: stationsSourceId,
    };
    stops.push(stop);
    stopByRawId.set(rawId, stop);
  }

  // 2. Validate distances & establish canonical ordering via ISTAYON_SIRASI
  interface OrderedStation {
    rawId: string;
    stop: TransitStop;
    seq: number;
    distanceFromPrevAscending: number;
  }
  const orderedStations: OrderedStation[] = [];
  const seenDistIds = new Set<string>();
  const seenSeqs = new Set<number>();

  for (const row of input.distances) {
    const rawId = String(row.ISTASYON_ID ?? "").trim();
    const rawSeq = row.ISTAYON_SIRASI ?? row.ISTASYON_SIRASI;
    const seq = Number(rawSeq);
    const mesafe = Number(row.MESAFE);

    if (!rawId || seenDistIds.has(rawId)) {
      quarantine.push({
        sourceId: distancesSourceId,
        entityType: "distance",
        rawRecord: row,
        code: !rawId ? "MISSING_REQUIRED_FIELD" : "DUPLICATE_DISTANCE_ID",
        reason: `Missing or duplicate ISTASYON_ID "${rawId}" in İZBAN distances CSV`,
      });
      continue;
    }
    if (!Number.isInteger(seq) || seq < 0 || seenSeqs.has(seq)) {
      quarantine.push({
        sourceId: distancesSourceId,
        entityType: "distance",
        rawRecord: row,
        code: "INVALID_SEQUENCE",
        reason: `Invalid or duplicate ISTAYON_SIRASI "${String(rawSeq)}" for station "${rawId}"`,
      });
      continue;
    }
    if (!Number.isFinite(mesafe) || mesafe < 0) {
      quarantine.push({
        sourceId: distancesSourceId,
        entityType: "distance",
        rawRecord: row,
        code: "INVALID_DISTANCE_VALUE",
        reason: `Invalid MESAFE "${String(row.MESAFE)}" for station "${rawId}"`,
      });
      continue;
    }

    const matchedStop = stopByRawId.get(rawId);
    if (!matchedStop) {
      unmatchedIds.push({
        source: distancesSourceId,
        entityType: "distance",
        id: rawId,
        reason: `Distance CSV station "${row.ISTASYON_ADI}" (${rawId}) not found in izban/istasyonlar`,
      });
      quarantine.push({
        sourceId: distancesSourceId,
        entityType: "distance",
        rawRecord: row,
        code: "UNMATCHED_DISTANCE_STATION",
        reason: `Distance CSV ISTASYON_ID "${rawId}" has no matching valid station`,
      });
      continue;
    }

    seenDistIds.add(rawId);
    seenSeqs.add(seq);
    orderedStations.push({
      rawId,
      stop: matchedStop,
      seq,
      distanceFromPrevAscending: mesafe,
    });
  }

  // Report any valid station missing from distances CSV
  for (const stop of stops) {
    if (!seenDistIds.has(stop.sourceId)) {
      unmatchedIds.push({
        source: stationsSourceId,
        entityType: "stop",
        id: stop.sourceId,
        reason: `İZBAN station "${stop.name}" (${stop.sourceId}) missing from izban-duraklar-arasi-mesafe.csv`,
      });
    }
  }

  orderedStations.sort((a, b) => a.seq - b.seq);

  // 3. Helper to compute verified directed adjacent travel time (no symmetry assumption)
  const computeDirectedTravelTime = (fromRawId: string, toRawId: string): number | null => {
    const key = `${fromRawId}->${toRawId}`;
    const rows = input.schedulesByPair?.[key];
    if (!rows || rows.length === 0) {
      return null;
    }

    const durations: number[] = [];
    for (const row of rows) {
      const har = (row.HareketSaati ?? "").trim();
      const varis = (row.VarisSaati ?? "").trim();
      const harSec = parseGtfsTimeToSeconds(har);
      const varSec = parseGtfsTimeToSeconds(varis);
      if (!isValidGtfsTime(har) || !isValidGtfsTime(varis) || harSec === null || varSec === null) {
        quarantine.push({
          sourceId: schedulesSourceId,
          entityType: "trip",
          rawRecord: row,
          code: "INVALID_SCHEDULE_TIME",
          reason: `Invalid İZBAN schedule time (${har} -> ${varis}) for pair ${key}`,
        });
        continue;
      }

      let delta = varSec - harSec;
      // Handle midnight wrap-around (e.g. 23:55:00 -> 00:02:00)
      if (delta < 0 && harSec >= 22 * 3600 && varSec <= 2 * 3600) {
        delta = varSec + 86400 - harSec;
      }
      if (delta <= 0) {
        quarantine.push({
          sourceId: schedulesSourceId,
          entityType: "trip",
          rawRecord: row,
          code: "INVALID_SCHEDULE_DURATION",
          reason: `Non-positive duration (${delta}s) for İZBAN pair ${key} (${har} -> ${varis})`,
        });
        continue;
      }
      durations.push(delta);
    }

    return durations.length > 0 ? median(durations) : null;
  };

  // 4. Build canonical route & 2 directed patterns
  const routes: TransitRoute[] = [
    {
      id: "izban:B1",
      sourceId: "B1",
      mode: "rail",
      shortName: "İZBAN",
      longName: "Selçuk - Aliağa Banliyö Hattı",
      operator: "İZBAN A.Ş.",
      origin: "official",
      provenanceId: stationsSourceId,
    },
  ];

  const patterns: RoutePattern[] = [];
  if (orderedStations.length >= 2) {
    // Direction 0: Ascending ISTAYON_SIRASI (Selçuk -> Aliağa)
    const dir0Stops: PatternStop[] = orderedStations.map((item, idx) => {
      if (idx === 0) {
        return {
          stopId: item.stop.id,
          sequence: 0,
          distanceFromPrevMeters: 0,
          distanceOrigin: "official",
          travelTimeFromPrevSec: 0,
          travelTimeOrigin: "official",
        };
      }
      const prev = orderedStations[idx - 1]!;
      const travelSec = computeDirectedTravelTime(prev.rawId, item.rawId);
      return {
        stopId: item.stop.id,
        sequence: idx,
        distanceFromPrevMeters: item.distanceFromPrevAscending,
        distanceOrigin: "official",
        travelTimeFromPrevSec: travelSec,
        travelTimeOrigin: travelSec !== null ? "official" : "none",
      };
    });

    patterns.push({
      id: "izban:B1:dir0",
      routeId: "izban:B1",
      directionId: 0,
      headsign: orderedStations[orderedStations.length - 1]!.stop.name,
      serviceIds: [],
      stops: dir0Stops,
      geometryOrigin: "none",
      origin: "official",
      provenanceId: stationsSourceId,
    });

    // Direction 1: Descending ISTAYON_SIRASI (Aliağa -> Selçuk)
    const reversed = [...orderedStations].reverse();
    const dir1Stops: PatternStop[] = reversed.map((item, idx) => {
      if (idx === 0) {
        return {
          stopId: item.stop.id,
          sequence: 0,
          distanceFromPrevMeters: 0,
          distanceOrigin: "inferred",
          travelTimeFromPrevSec: 0,
          travelTimeOrigin: "official",
        };
      }
      const prev = reversed[idx - 1]!;
      // Physical distance between prev (higher seq) and item (lower seq) is prev.distanceFromPrevAscending
      const distMeters = prev.distanceFromPrevAscending;
      const travelSec = computeDirectedTravelTime(prev.rawId, item.rawId);
      return {
        stopId: item.stop.id,
        sequence: idx,
        distanceFromPrevMeters: distMeters,
        distanceOrigin: "inferred",
        travelTimeFromPrevSec: travelSec,
        travelTimeOrigin: travelSec !== null ? "official" : "none",
      };
    });

    patterns.push({
      id: "izban:B1:dir1",
      routeId: "izban:B1",
      directionId: 1,
      headsign: reversed[reversed.length - 1]!.stop.name,
      serviceIds: [],
      stops: dir1Stops,
      geometryOrigin: "none",
      origin: "official",
      provenanceId: stationsSourceId,
    });
  }

  stops.sort((a, b) => a.id.localeCompare(b.id));
  unmatchedIds.sort((a, b) => a.entityType.localeCompare(b.entityType) || a.id.localeCompare(b.id));

  const report: AdapterDataQualityReport = {
    adapter: "izban-openapi-adapter",
    mode: "rail",
    counts: {
      stops: { total: input.stations.length, valid: stops.length, quarantined: quarantinedStops },
      routes: { total: routes.length, valid: routes.length, quarantined: 0 },
      calendars: { total: 0, valid: 0, quarantined: 0 },
      patterns: { total: patterns.length, valid: patterns.length, quarantined: 0 },
      trips: { total: 0, valid: 0, quarantined: 0 },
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
    calendars: [],
    patterns,
    trips: [],
    frequencies: [],
    transfers: [],
    quarantine,
    report,
  };
}
