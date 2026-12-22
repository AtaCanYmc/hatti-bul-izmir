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
  // 4a. Travel times for pairs the schedule sample does not cover (D-019). The source has official
  // distances for every adjacent pair but timed rows for only a few, so the rest are estimated from
  // distance with a line fitted on the timed pairs (seconds = perStop + perMeter * meters). Without
  // the estimate those pairs fell back to a 1-point game cost and long İZBAN rides looked like seconds.
  const timedPoints: { meters: number; seconds: number }[] = [];
  for (let i = 1; i < orderedStations.length; i++) {
    const a = orderedStations[i - 1]!;
    const b = orderedStations[i]!;
    for (const [from, to] of [
      [a, b],
      [b, a],
    ] as const) {
      const sec = computeDirectedTravelTime(from.rawId, to.rawId);
      if (sec !== null && b.distanceFromPrevAscending > 0) timedPoints.push({ meters: b.distanceFromPrevAscending, seconds: sec });
    }
  }
  const fit = fitTravelTime(timedPoints);
  if (fit) {
    assumptions.push(
      `Adjacent pairs without schedule rows get an estimated travel time of ${Math.round(fit.perStop)} s + ${(fit.perMeter * 1000).toFixed(1)} s/km, fitted on ${timedPoints.length} timed directed pairs (travelTimeOrigin='estimated').`,
    );
  }
  const travelTime = (fromRawId: string, toRawId: string, meters: number): Pick<PatternStop, "travelTimeFromPrevSec" | "travelTimeOrigin"> => {
    const official = computeDirectedTravelTime(fromRawId, toRawId);
    if (official !== null) return { travelTimeFromPrevSec: official, travelTimeOrigin: "official" };
    if (fit && meters > 0) {
      return { travelTimeFromPrevSec: Math.round(fit.perStop + fit.perMeter * meters), travelTimeOrigin: "estimated" };
    }
    return { travelTimeFromPrevSec: null, travelTimeOrigin: "none" };
  };

  // 4b. Alsancak is a terminal branch off Halkapınar, not a station between Hilal and Halkapınar (D-019).
  // The distance list is a single sequence and cannot express a branch, so this is a manual correction:
  // the main line links Hilal and Halkapınar directly (distance estimated from coordinates) and
  // Alsancak is reached only from Halkapınar, over the source's Alsancak–Halkapınar distance.
  interface Leg {
    station: OrderedStation;
    meters: number;
    distanceOrigin: PatternStop["distanceOrigin"];
  }
  const branchAt = orderedStations.findIndex((o) => o.rawId === ALSANCAK_BRANCH.branchRawId);
  const before = orderedStations[branchAt - 1];
  const junction = orderedStations[branchAt + 1];
  const hasBranch =
    branchAt > 0 && before?.rawId === ALSANCAK_BRANCH.beforeRawId && junction?.rawId === ALSANCAK_BRANCH.junctionRawId;
  if (hasBranch) {
    assumptions.push(
      `Manual correction: ${orderedStations[branchAt]!.stop.name} is modelled as a branch off ${junction!.stop.name}; ${before!.stop.name}–${junction!.stop.name} is linked directly with a coordinate-estimated distance.`,
    );
  }
  const mainLine: Leg[] = [];
  for (let i = 0; i < orderedStations.length; i++) {
    const station = orderedStations[i]!;
    if (hasBranch && i === branchAt) continue;
    if (hasBranch && i === branchAt + 1) {
      mainLine.push({ station, meters: Math.round(haversineMeters(before!.stop, station.stop) * 1.15), distanceOrigin: "estimated" });
    } else {
      mainLine.push({ station, meters: i === 0 ? 0 : station.distanceFromPrevAscending, distanceOrigin: "official" });
    }
  }

  const patternStops = (legs: Leg[], reverse: boolean): PatternStop[] => {
    const ordered = reverse ? [...legs].reverse() : legs;
    return ordered.map((leg, idx) => {
      if (idx === 0) {
        return {
          stopId: leg.station.stop.id,
          sequence: 0,
          distanceFromPrevMeters: 0,
          distanceOrigin: reverse ? "inferred" : leg.distanceOrigin,
          travelTimeFromPrevSec: 0,
          travelTimeOrigin: "official",
        };
      }
      const prev = ordered[idx - 1]!;
      // Physical distance of a pair is stored on its later (higher-sequence) station.
      const meters = reverse ? prev.meters : leg.meters;
      const origin = reverse ? (prev.distanceOrigin === "official" ? "inferred" : prev.distanceOrigin) : leg.distanceOrigin;
      return {
        stopId: leg.station.stop.id,
        sequence: idx,
        distanceFromPrevMeters: meters,
        distanceOrigin: origin,
        ...travelTime(prev.station.rawId, leg.station.rawId, meters),
      };
    });
  };

  const pushPattern = (id: string, directionId: 0 | 1, stopsForPattern: PatternStop[], headsign: string) =>
    patterns.push({
      id,
      routeId: "izban:B1",
      directionId,
      headsign,
      serviceIds: [],
      stops: stopsForPattern,
      geometryOrigin: "none",
      origin: "official",
      provenanceId: stationsSourceId,
    });

  if (mainLine.length >= 2) {
    // Direction 0: ascending ISTAYON_SIRASI (Selçuk -> Aliağa); direction 1: descending.
    pushPattern("izban:B1:dir0", 0, patternStops(mainLine, false), mainLine[mainLine.length - 1]!.station.stop.name);
    pushPattern("izban:B1:dir1", 1, patternStops(mainLine, true), mainLine[0]!.station.stop.name);
  }
  if (hasBranch) {
    const alsancak = orderedStations[branchAt]!;
    // The source's Alsancak→Halkapınar distance is stored on Halkapınar (the next station in sequence).
    const spur: Leg[] = [
      { station: junction!, meters: 0, distanceOrigin: "official" },
      { station: alsancak, meters: junction!.distanceFromPrevAscending, distanceOrigin: "official" },
    ];
    pushPattern("izban:B1:alsancak:dir0", 0, patternStops(spur, false), alsancak.stop.name);
    pushPattern("izban:B1:alsancak:dir1", 1, patternStops(spur, true), junction!.stop.name);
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

/** Raw station IDs of the Alsancak branch correction (D-019): Hilal (35), Alsancak (34), Halkapınar (21). */
const ALSANCAK_BRANCH = { beforeRawId: "35", branchRawId: "34", junctionRawId: "21" } as const;

/** Least-squares line seconds = perStop + perMeter * meters; null when there is too little data or it is not physical. */
function fitTravelTime(points: readonly { meters: number; seconds: number }[]): { perStop: number; perMeter: number } | null {
  if (points.length < 2) return null;
  const n = points.length;
  const mx = points.reduce((s, p) => s + p.meters, 0) / n;
  const my = points.reduce((s, p) => s + p.seconds, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.meters - mx) ** 2;
    sxy += (p.meters - mx) * (p.seconds - my);
  }
  if (sxx === 0) return null;
  const perMeter = sxy / sxx;
  const perStop = my - perMeter * mx;
  if (perMeter <= 0 || perStop < 0) return null;
  return { perStop, perMeter };
}

function haversineMeters(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * r * Math.asin(Math.sqrt(h));
}
