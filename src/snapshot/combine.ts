import {
  validateTransitSnapshot,
  type AdapterDataQualityReport,
  type QuarantinedRecord,
  type RoutePattern,
  type ServiceCalendar,
  type ServiceFrequency,
  type SnapshotValidationResult,
  type SourceProvenance,
  type TransitRoute,
  type TransitSnapshot,
  type TransitStop,
  type TransitTransfer,
  type TransitTrip,
} from "../transit-schema/index.js";

export interface SnapshotSlice {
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

export interface SnapshotCollision {
  entityType: "provenance" | "stop" | "route" | "calendar" | "pattern" | "trip" | "transfer";
  id: string;
  existingSource: string;
  incomingSource: string;
  reason: string;
}

export interface CombineSnapshotOptions {
  datasetVersion: string;
  generatedAt: string;
}

export interface CombineSnapshotResult {
  snapshot: TransitSnapshot;
  validation: SnapshotValidationResult;
  collisions: SnapshotCollision[];
}

/**
 * Deterministically combines independent mode snapshot slices into a single TransitSnapshot.
 * Never silently merges duplicate IDs, never merges stops by name/proximity, and never invents transfers.
 */
export function combineSnapshotSlices(
  options: CombineSnapshotOptions,
  slices: readonly SnapshotSlice[],
): CombineSnapshotResult {
  const orderedSlices = [...slices].sort(
    (a, b) =>
      a.report.adapter.localeCompare(b.report.adapter) || a.report.mode.localeCompare(b.report.mode),
  );

  const collisions: SnapshotCollision[] = [];
  const quarantine: QuarantinedRecord[] = [];
  const dataQuality: AdapterDataQualityReport[] = [];

  const provenanceById = new Map<string, SourceProvenance>();
  const stopById = new Map<string, { record: TransitStop; source: string }>();
  const routeById = new Map<string, { record: TransitRoute; source: string }>();
  const calendarById = new Map<string, { record: ServiceCalendar; source: string }>();
  const patternById = new Map<string, { record: RoutePattern; source: string }>();
  const tripById = new Map<string, { record: TransitTrip; source: string }>();
  const transferById = new Map<string, { record: TransitTransfer; source: string }>();
  const frequencies: ServiceFrequency[] = [];

  for (const slice of orderedSlices) {
    const sliceSource = slice.report.adapter;
    dataQuality.push(slice.report);
    quarantine.push(...slice.quarantine);

    for (const prov of slice.provenance) {
      const existing = provenanceById.get(prov.sourceId);
      if (!existing) {
        provenanceById.set(prov.sourceId, prov);
      } else if (JSON.stringify(existing) !== JSON.stringify(prov)) {
        const reason = `Conflicting provenance metadata for sourceId "${prov.sourceId}"`;
        collisions.push({
          entityType: "provenance",
          id: prov.sourceId,
          existingSource: existing.sourceId,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "unknown",
          rawRecord: prov,
          code: "DUPLICATE_PROVENANCE_COLLISION",
          reason,
        });
      }
    }

    for (const stop of slice.stops) {
      const existing = stopById.get(stop.id);
      if (existing) {
        const reason = `Duplicate stop ID "${stop.id}" from "${sliceSource}" conflicts with "${existing.source}"`;
        collisions.push({
          entityType: "stop",
          id: stop.id,
          existingSource: existing.source,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "stop",
          rawRecord: stop,
          code: "DUPLICATE_STOP_COLLISION",
          reason,
        });
      } else {
        stopById.set(stop.id, { record: stop, source: sliceSource });
      }
    }

    for (const route of slice.routes) {
      const existing = routeById.get(route.id);
      if (existing) {
        const reason = `Duplicate route ID "${route.id}" from "${sliceSource}" conflicts with "${existing.source}"`;
        collisions.push({
          entityType: "route",
          id: route.id,
          existingSource: existing.source,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "route",
          rawRecord: route,
          code: "DUPLICATE_ROUTE_COLLISION",
          reason,
        });
      } else {
        routeById.set(route.id, { record: route, source: sliceSource });
      }
    }

    for (const cal of slice.calendars) {
      const existing = calendarById.get(cal.id);
      if (existing) {
        const reason = `Duplicate calendar ID "${cal.id}" from "${sliceSource}" conflicts with "${existing.source}"`;
        collisions.push({
          entityType: "calendar",
          id: cal.id,
          existingSource: existing.source,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "calendar",
          rawRecord: cal,
          code: "DUPLICATE_CALENDAR_COLLISION",
          reason,
        });
      } else {
        calendarById.set(cal.id, { record: cal, source: sliceSource });
      }
    }

    for (const pat of slice.patterns) {
      const existing = patternById.get(pat.id);
      if (existing) {
        const reason = `Duplicate pattern ID "${pat.id}" from "${sliceSource}" conflicts with "${existing.source}"`;
        collisions.push({
          entityType: "pattern",
          id: pat.id,
          existingSource: existing.source,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "pattern",
          rawRecord: pat,
          code: "DUPLICATE_PATTERN_COLLISION",
          reason,
        });
      } else {
        patternById.set(pat.id, { record: pat, source: sliceSource });
      }
    }

    for (const trip of slice.trips) {
      const existing = tripById.get(trip.id);
      if (existing) {
        const reason = `Duplicate trip ID "${trip.id}" from "${sliceSource}" conflicts with "${existing.source}"`;
        collisions.push({
          entityType: "trip",
          id: trip.id,
          existingSource: existing.source,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "trip",
          rawRecord: trip,
          code: "DUPLICATE_TRIP_COLLISION",
          reason,
        });
      } else {
        tripById.set(trip.id, { record: trip, source: sliceSource });
      }
    }

    for (const tr of slice.transfers) {
      const existing = transferById.get(tr.id);
      if (existing) {
        const reason = `Duplicate transfer ID "${tr.id}" from "${sliceSource}" conflicts with "${existing.source}"`;
        collisions.push({
          entityType: "transfer",
          id: tr.id,
          existingSource: existing.source,
          incomingSource: sliceSource,
          reason,
        });
        quarantine.push({
          sourceId: sliceSource,
          entityType: "transfer",
          rawRecord: tr,
          code: "DUPLICATE_TRANSFER_COLLISION",
          reason,
        });
      } else {
        transferById.set(tr.id, { record: tr, source: sliceSource });
      }
    }

    frequencies.push(...slice.frequencies);
  }

  const snapshot: TransitSnapshot = {
    schemaVersion: "1.0.0",
    datasetVersion: options.datasetVersion,
    generatedAt: options.generatedAt,
    city: "izmir",
    provenance: Array.from(provenanceById.values()).sort((a, b) => a.sourceId.localeCompare(b.sourceId)),
    stops: Array.from(stopById.values())
      .map((x) => x.record)
      .sort((a, b) => a.id.localeCompare(b.id)),
    routes: Array.from(routeById.values())
      .map((x) => x.record)
      .sort((a, b) => a.id.localeCompare(b.id)),
    calendars: Array.from(calendarById.values())
      .map((x) => x.record)
      .sort((a, b) => a.id.localeCompare(b.id)),
    patterns: Array.from(patternById.values())
      .map((x) => x.record)
      .sort((a, b) => a.id.localeCompare(b.id)),
    trips: Array.from(tripById.values())
      .map((x) => x.record)
      .sort((a, b) => a.id.localeCompare(b.id)),
    frequencies: frequencies.sort(
      (a, b) =>
        a.patternId.localeCompare(b.patternId) ||
        a.calendarType.localeCompare(b.calendarType) ||
        a.startTime.localeCompare(b.startTime),
    ),
    transfers: Array.from(transferById.values())
      .map((x) => x.record)
      .sort((a, b) => a.id.localeCompare(b.id)),
    quarantine,
    dataQuality,
  };

  collisions.sort((a, b) => a.entityType.localeCompare(b.entityType) || a.id.localeCompare(b.id));
  const validation = validateTransitSnapshot(snapshot);

  return { snapshot, validation, collisions };
}
