import {
  isValidGtfsTime,
  validateCoordinate,
  type AdapterDataQualityReport,
  type DayAvailabilityStatus,
  type IsoDayOfWeek,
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

export interface VapurApiPier {
  IskeleId: number;
  Adi: string;
  Enlem: number;
  Boylam: number;
  AktifMi: boolean;
  ArabaliVapurIskelesiMi: boolean;
}

export interface VapurApiDay {
  GunId: number;
  Gun: string;
}

export interface VapurApiTimeSlot {
  KalkisSaati: string | null;
  VarisSaati: string | null;
}

export interface VapurApiSailingRow {
  seferSaatleri: VapurApiTimeSlot[];
  IptalMi: boolean;
  IptalAciklama: string;
  Aciklama: string;
}

export interface VapurApiRouteSchedule {
  hatAdi: string;
  iskeleler: string[];
  seferSatirlari: VapurApiSailingRow[];
}

export interface VapurPairDaySchedule {
  fromPierId: string;
  toPierId: string;
  dayId: number;
  routes: VapurApiRouteSchedule[];
  /** Explicit API failure message (e.g. HTTP 429/5xx) — kept distinct from empty HTTP 200 responses. */
  fetchError?: string;
}

export interface VapurAdapterInput {
  piers: VapurApiPier[];
  operatingDays: VapurApiDay[];
  schedules: VapurPairDaySchedule[];
  piersProvenance: SourceProvenance;
  daysProvenance?: SourceProvenance;
  schedulesProvenance?: SourceProvenance;
}

export interface VapurAdapterResult {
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

export function buildVapurSnapshotSlice(input: VapurAdapterInput): VapurAdapterResult {
  const piersSourceId = input.piersProvenance.sourceId;
  const daysSourceId = input.daysProvenance?.sourceId ?? piersSourceId;
  const schedulesSourceId = input.schedulesProvenance?.sourceId ?? piersSourceId;

  const provenanceMap = new Map<string, SourceProvenance>();
  provenanceMap.set(input.piersProvenance.sourceId, input.piersProvenance);
  if (input.daysProvenance) {
    provenanceMap.set(input.daysProvenance.sourceId, input.daysProvenance);
  }
  if (input.schedulesProvenance) {
    provenanceMap.set(input.schedulesProvenance.sourceId, input.schedulesProvenance);
  }
  const provenance = Array.from(provenanceMap.values()).sort((a, b) => a.sourceId.localeCompare(b.sourceId));

  const quarantine: QuarantinedRecord[] = [];
  const unmatchedIds: AdapterDataQualityReport["unmatchedIds"] = [];
  const missingSources = ["gtfs_valid_feed", "shapes", "calendars", "trips", "distances", "transfers"];
  const assumptions = [
    "Only active İZDENİZ piers (AktifMi === true) are included in stops; inactive piers are excluded and any schedule referencing them is quarantined.",
    "Ferry routes and patterns are modeled strictly as directed connections from vapur.getHareketSaatleri(a, b, dayId, 0); reverse journeys are never assumed symmetric.",
  ];
  const limitations = [
    "Official ship-izdeniz-gtfs.zip returns text/html (unusable); OpenAPI endpoints are used as primary source.",
    "OpenAPI does not provide GTFS service calendars, linked multi-stop trips, headway tables, maritime polylines, distances, or transfers; none are invented.",
    "Vapur operatingDayAvailability records observed weekly day-of-week availability only; it does not guarantee seasonal or year-round operation, and unprobed seasonal/weekend-only routes outside the probed pair set are not covered.",
  ];

  // 1. Validate & filter active piers
  const stops: TransitStop[] = [];
  const activePierByRawId = new Map<string, TransitStop>();
  const inactivePierIds = new Set<string>();
  const inactivePierNames: string[] = [];
  const seenPierIds = new Set<string>();
  let quarantinedPiers = 0;

  for (const row of input.piers) {
    const rawId = Number.isInteger(row.IskeleId) ? String(row.IskeleId) : "";
    const name = (row.Adi ?? "").trim();
    if (!rawId || !name) {
      quarantinedPiers++;
      quarantine.push({
        sourceId: piersSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "MISSING_REQUIRED_FIELD",
        reason: "Vapur pier missing IskeleId or Adi",
      });
      continue;
    }
    if (seenPierIds.has(rawId)) {
      quarantinedPiers++;
      quarantine.push({
        sourceId: piersSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "DUPLICATE_STOP_ID",
        reason: `Duplicate Vapur IskeleId: ${rawId}`,
      });
      continue;
    }
    seenPierIds.add(rawId);

    if (row.AktifMi !== true) {
      inactivePierIds.add(rawId);
      inactivePierNames.push(`${name} (${rawId})`);
      continue;
    }

    if (!validateCoordinate(row.Enlem, row.Boylam)) {
      quarantinedPiers++;
      quarantine.push({
        sourceId: piersSourceId,
        entityType: "stop",
        rawRecord: row,
        code: "INVALID_COORDINATE",
        reason: `Vapur pier ${rawId} (${name}) has invalid coordinate (${row.Enlem}, ${row.Boylam})`,
      });
      continue;
    }

    const stop: TransitStop = {
      id: `vapur:${rawId}`,
      sourceId: rawId,
      mode: "ferry",
      name,
      lat: row.Enlem,
      lon: row.Boylam,
      isActive: true,
      metadata: {
        isCarFerry: Boolean(row.ArabaliVapurIskelesiMi),
      },
      origin: "official",
      provenanceId: piersSourceId,
    };
    stops.push(stop);
    activePierByRawId.set(rawId, stop);
  }

  if (inactivePierNames.length > 0) {
    limitations.push(
      `Excluded ${inactivePierNames.length} inactive İZDENİZ pier(s) (AktifMi=false): ${inactivePierNames.sort().join(", ")}.`,
    );
  }

  // 2. Validate operating days (1..7)
  const validDayIds = new Set<number>();
  for (const d of input.operatingDays) {
    const dayId = d.GunId;
    const label = (d.Gun ?? "").trim();
    if (!Number.isInteger(dayId) || dayId < 1 || dayId > 7 || !label || validDayIds.has(dayId)) {
      quarantine.push({
        sourceId: daysSourceId,
        entityType: "calendar",
        rawRecord: d,
        code: "INVALID_OPERATING_DAY",
        reason: `Invalid or duplicate Vapur operating day (GunId=${String(dayId)}, Gun="${label}")`,
      });
      continue;
    }
    validDayIds.add(dayId);
  }

  // 3. Process directed pair-day schedules
  interface PatternAccumulator {
    sig: string;
    routeId: string;
    firstRawId: string;
    lastRawId: string;
    stopRawIds: string[];
    segmentDurations: number[][];
    operatingDaysSeen: Set<number>;
    validSailingCount: number;
  }
  const patternBySig = new Map<string, PatternAccumulator>();
  const corridorDayStatus = new Map<string, Partial<Record<IsoDayOfWeek, DayAvailabilityStatus>>>();
  const daysObserved = new Set<number>();
  let cancelledSailings = 0;

  const setCorridorDayStatus = (corridorKey: string, day: IsoDayOfWeek, status: DayAvailabilityStatus) => {
    let map = corridorDayStatus.get(corridorKey);
    if (!map) {
      map = {};
      corridorDayStatus.set(corridorKey, map);
    }
    const existing = map[day];
    if (existing === "available") return;
    if (status === "available" || !existing || (existing === "no_service" && status === "fetch_error")) {
      map[day] = status;
    }
  };

  for (const entry of input.schedules) {
    const fromId = String(entry.fromPierId ?? "").trim();
    const toId = String(entry.toPierId ?? "").trim();
    const dayId = entry.dayId;

    if (!validDayIds.has(dayId)) {
      quarantine.push({
        sourceId: schedulesSourceId,
        entityType: "calendar",
        rawRecord: { fromPierId: fromId, toPierId: toId, dayId },
        code: "INVALID_OPERATING_DAY",
        reason: `Vapur schedule references unknown/invalid operating dayId ${String(dayId)}`,
      });
      continue;
    }

    if (fromId === toId) {
      quarantine.push({
        sourceId: schedulesSourceId,
        entityType: "pattern",
        rawRecord: { fromPierId: fromId, toPierId: toId, dayId },
        code: "SELF_CONNECTION",
        reason: `Vapur schedule cannot connect pier ${fromId} to itself`,
      });
      continue;
    }

    const checkPier = (pid: string): "ok" | "inactive" | "missing" => {
      if (activePierByRawId.has(pid)) return "ok";
      if (inactivePierIds.has(pid)) return "inactive";
      return "missing";
    };

    const fromStatus = checkPier(fromId);
    const toStatus = checkPier(toId);
    if (fromStatus !== "ok" || toStatus !== "ok") {
      const badId = fromStatus !== "ok" ? fromId : toId;
      const status = fromStatus !== "ok" ? fromStatus : toStatus;
      const code = status === "inactive" ? "INACTIVE_PIER_REF" : "DANGLING_PIER_REF";
      const reason = `Vapur schedule (${fromId}->${toId}, day=${dayId}) references ${status} pier "${badId}"`;
      unmatchedIds.push({ source: schedulesSourceId, entityType: "stop", id: badId, reason });
      quarantine.push({
        sourceId: schedulesSourceId,
        entityType: "pattern",
        rawRecord: { fromPierId: fromId, toPierId: toId, dayId },
        code,
        reason,
      });
      continue;
    }

    const isoDay = dayId as IsoDayOfWeek;
    const corridorKey = `${fromId}->${toId}`;

    if (entry.fetchError) {
      setCorridorDayStatus(corridorKey, isoDay, "fetch_error");
      quarantine.push({
        sourceId: schedulesSourceId,
        entityType: "pattern",
        rawRecord: { fromPierId: fromId, toPierId: toId, dayId, fetchError: entry.fetchError },
        code: "SCHEDULE_FETCH_ERROR",
        reason: `Vapur schedule fetch failed for ${corridorKey} on day ${dayId}: ${entry.fetchError}`,
      });
      continue;
    }

    let validSailingsForEntry = 0;

    for (const routeSched of entry.routes) {
      const rawPiers = (routeSched.iskeleler ?? []).map((p) => String(p).trim());
      if (rawPiers.length < 2) {
        quarantine.push({
          sourceId: schedulesSourceId,
          entityType: "pattern",
          rawRecord: { fromPierId: fromId, toPierId: toId, dayId, iskeleler: rawPiers },
          code: "PATTERN_TOO_SHORT",
          reason: `Vapur route schedule has fewer than 2 piers`,
        });
        continue;
      }

      let badPier: { id: string; status: "inactive" | "missing" } | null = null;
      for (const pid of rawPiers) {
        const st = checkPier(pid);
        if (st !== "ok") {
          badPier = { id: pid, status: st };
          break;
        }
      }
      if (badPier) {
        const code = badPier.status === "inactive" ? "INACTIVE_PIER_REF" : "DANGLING_PIER_REF";
        const reason = `Vapur route iskeleler references ${badPier.status} pier "${badPier.id}"`;
        unmatchedIds.push({ source: schedulesSourceId, entityType: "stop", id: badPier.id, reason });
        quarantine.push({
          sourceId: schedulesSourceId,
          entityType: "pattern",
          rawRecord: { fromPierId: fromId, toPierId: toId, dayId, iskeleler: rawPiers },
          code,
          reason,
        });
        continue;
      }

      const firstRawId = rawPiers[0]!;
      const lastRawId = rawPiers[rawPiers.length - 1]!;
      const routeId = `vapur:${firstRawId}-${lastRawId}`;
      const sig = `${routeId}|${rawPiers.join(",")}`;

      for (const sailing of routeSched.seferSatirlari ?? []) {
        if (sailing.IptalMi === true) {
          cancelledSailings++;
          continue;
        }

        const slots = sailing.seferSaatleri ?? [];
        if (slots.length !== rawPiers.length) {
          quarantine.push({
            sourceId: schedulesSourceId,
            entityType: "trip",
            rawRecord: { fromPierId: fromId, toPierId: toId, dayId, sailing },
            code: "MALFORMED_SAILING_ROW",
            reason: `seferSaatleri length (${slots.length}) does not match iskeleler length (${rawPiers.length})`,
          });
          continue;
        }

        const segDeltas: number[] = [0];
        let sailingValid = true;

        for (let k = 1; k < slots.length; k++) {
          const prevSlot = slots[k - 1]!;
          const curSlot = slots[k]!;
          const depStr = (prevSlot.KalkisSaati ?? prevSlot.VarisSaati ?? "").trim();
          const arrStr = (curSlot.VarisSaati ?? curSlot.KalkisSaati ?? "").trim();
          const depSec = parseGtfsTimeToSeconds(depStr);
          const arrSec = parseGtfsTimeToSeconds(arrStr);

          if (!isValidGtfsTime(depStr) || !isValidGtfsTime(arrStr) || depSec === null || arrSec === null) {
            quarantine.push({
              sourceId: schedulesSourceId,
              entityType: "trip",
              rawRecord: { fromPierId: fromId, toPierId: toId, dayId, depStr, arrStr },
              code: "INVALID_SAILING_TIME",
              reason: `Invalid Vapur sailing time (${depStr} -> ${arrStr})`,
            });
            sailingValid = false;
            break;
          }

          let delta = arrSec - depSec;
          if (delta < 0 && depSec >= 22 * 3600 && arrSec <= 2 * 3600) {
            delta = arrSec + 86400 - depSec;
          }
          if (delta <= 0) {
            quarantine.push({
              sourceId: schedulesSourceId,
              entityType: "trip",
              rawRecord: { fromPierId: fromId, toPierId: toId, dayId, depStr, arrStr, delta },
              code: "INVALID_SAILING_DURATION",
              reason: `Non-positive Vapur sailing duration (${delta}s) for ${depStr} -> ${arrStr}`,
            });
            sailingValid = false;
            break;
          }
          segDeltas.push(delta);
        }

        if (!sailingValid) {
          continue;
        }

        let acc = patternBySig.get(sig);
        if (!acc) {
          acc = {
            sig,
            routeId,
            firstRawId,
            lastRawId,
            stopRawIds: rawPiers,
            segmentDurations: Array.from({ length: rawPiers.length }, () => []),
            operatingDaysSeen: new Set<number>(),
            validSailingCount: 0,
          };
          patternBySig.set(sig, acc);
        }
        acc.operatingDaysSeen.add(dayId);
        daysObserved.add(dayId);
        acc.validSailingCount++;
        validSailingsForEntry++;
        for (let k = 0; k < segDeltas.length; k++) {
          acc.segmentDurations[k]!.push(segDeltas[k]!);
        }
      }
    }

    setCorridorDayStatus(corridorKey, isoDay, validSailingsForEntry > 0 ? "available" : "no_service");
  }

  // 4. Emit deterministic routes & directed patterns
  const sortedAccs = Array.from(patternBySig.values()).sort((a, b) => a.sig.localeCompare(b.sig));
  const routesById = new Map<string, TransitRoute>();
  const patterns: RoutePattern[] = [];

  for (let i = 0; i < sortedAccs.length; i++) {
    const acc = sortedAccs[i]!;
    const firstStop = activePierByRawId.get(acc.firstRawId)!;
    const lastStop = activePierByRawId.get(acc.lastRawId)!;

    if (!routesById.has(acc.routeId)) {
      routesById.set(acc.routeId, {
        id: acc.routeId,
        sourceId: `${acc.firstRawId}-${acc.lastRawId}`,
        mode: "ferry",
        shortName: `${firstStop.name} - ${lastStop.name}`,
        longName: `${firstStop.name} → ${lastStop.name} Vapur Hattı`,
        operator: "İZDENİZ A.Ş.",
        origin: "official",
        provenanceId: schedulesSourceId,
      });
    }

    const patternStops: PatternStop[] = acc.stopRawIds.map((rawPid, idx) => {
      const durations = acc.segmentDurations[idx]!;
      const travelTimeFromPrevSec = idx === 0 ? 0 : durations.length > 0 ? median(durations) : null;
      return {
        stopId: `vapur:${rawPid}`,
        sequence: idx,
        distanceFromPrevMeters: null,
        distanceOrigin: "none",
        travelTimeFromPrevSec,
        travelTimeOrigin: travelTimeFromPrevSec !== null ? "official" : "none",
      };
    });

    const corridorKey = `${acc.firstRawId}->${acc.lastRawId}`;
    const byDay: Partial<Record<IsoDayOfWeek, DayAvailabilityStatus>> = {
      ...(corridorDayStatus.get(corridorKey) ?? {}),
    };
    for (const d of acc.operatingDaysSeen) {
      byDay[d as IsoDayOfWeek] = "available";
    }

    patterns.push({
      id: `${acc.routeId}:dir0:p${i}`,
      routeId: acc.routeId,
      directionId: 0,
      headsign: lastStop.name,
      serviceIds: [],
      stops: patternStops,
      geometryOrigin: "none",
      operatingDayAvailability: {
        byDay,
        origin: "official",
        provenanceId: schedulesSourceId,
      },
      origin: "official",
      provenanceId: schedulesSourceId,
    });
  }

  if (daysObserved.size > 0) {
    assumptions.push(
      `Observed operating days in supplied Vapur schedules: [${Array.from(daysObserved).sort((a, b) => a - b).join(", ")}] (valid API day IDs: 1..7). Cancelled sailings skipped: ${cancelledSailings}.`,
    );
  }

  stops.sort((a, b) => a.id.localeCompare(b.id));
  const routes = Array.from(routesById.values()).sort((a, b) => a.id.localeCompare(b.id));
  unmatchedIds.sort((a, b) => a.entityType.localeCompare(b.entityType) || a.id.localeCompare(b.id));

  const report: AdapterDataQualityReport = {
    adapter: "vapur-openapi-adapter",
    mode: "ferry",
    counts: {
      stops: { total: input.piers.length, valid: stops.length, quarantined: quarantinedPiers },
      routes: { total: routes.length, valid: routes.length, quarantined: 0 },
      calendars: { total: input.operatingDays.length, valid: 0, quarantined: 0 },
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
