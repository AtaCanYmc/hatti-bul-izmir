export type TransitMode = "bus" | "metro" | "tram" | "rail" | "ferry";

/**
 * Explicit data origin classification.
 * Keeps official, inferred, estimated and manually curated data strictly distinguishable.
 */
export type DataOrigin = "official" | "inferred" | "estimated" | "manual_curated";

export interface SourceProvenance {
  sourceId: string;
  url: string;
  publisher: string;
  licenseId: string;
  licenseUrl: string;
  fetchedAt: string;
  upstreamLastModified: string | null;
  sha256: string;
}

export interface TransitStop {
  /** Stable prefixed machine ID (e.g. "eshot:10005", "metro:12", "tram:21", "izban:1", "vapur:1"). */
  id: string;
  sourceId: string;
  mode: TransitMode;
  name: string;
  lat: number;
  lon: number;
  stationGroupId?: string;
  isActive: boolean;
  wheelchairAccessible?: boolean;
  metadata?: {
    isCarFerry?: boolean;
  };
  origin: DataOrigin;
  provenanceId: string;
}

export interface TransitRoute {
  /** Stable prefixed machine ID (e.g. "eshot:390", "metro:1", "tram:KONAK", "izban:B1", "vapur:1-2"). */
  id: string;
  sourceId: string;
  mode: TransitMode;
  shortName: string;
  longName: string;
  operator: string;
  agencyId?: string;
  color?: string;
  textColor?: string;
  origin: DataOrigin;
  provenanceId: string;
}

export interface CalendarException {
  /** YYYYMMDD */
  date: string;
  /** GTFS exception_type: 1 = added, 2 = removed */
  exceptionType: "added" | "removed";
}

export interface ServiceCalendar {
  /** Prefixed service ID (e.g. "metro:WEEKDAY") */
  id: string;
  sourceId: string;
  days: {
    monday: boolean;
    tuesday: boolean;
    wednesday: boolean;
    thursday: boolean;
    friday: boolean;
    saturday: boolean;
    sunday: boolean;
  };
  /** YYYYMMDD */
  startDate: string;
  /** YYYYMMDD */
  endDate: string;
  exceptions: CalendarException[];
  origin: DataOrigin;
  provenanceId: string;
}

export interface PatternStop {
  stopId: string;
  /** Strictly monotonic 0-based sequence index (0..N-1). */
  sequence: number;
  distanceFromPrevMeters: number | null;
  distanceOrigin: DataOrigin | "none";
  travelTimeFromPrevSec: number | null;
  travelTimeOrigin: DataOrigin | "none";
}

export type IsoDayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type DayAvailabilityStatus = "available" | "no_service" | "fetch_error" | "unknown";
/** Timezone-agnostic ISO local service date ("YYYY-MM-DD"). */
export type ServiceDate = string;

export interface PatternDayAvailability {
  /**
   * Per-day observed availability keyed by ISO day of week (1=Mon .. 7=Sun).
   * Omitted days are "unknown" and never assumed active.
   * Note: observed weekly availability does not guarantee seasonal or year-round validity.
   */
  byDay: Partial<Record<IsoDayOfWeek, DayAvailabilityStatus>>;
  origin: DataOrigin;
  provenanceId: string;
}

export interface RoutePattern {
  id: string;
  routeId: string;
  directionId: 0 | 1;
  headsign: string;
  /** Prefixed ServiceCalendar IDs on which this directed pattern operates. */
  serviceIds: string[];
  stops: PatternStop[];
  /** WGS84 [longitude, latitude] polyline. */
  geometry?: [number, number][];
  geometryOrigin: DataOrigin | "none";
  /**
   * Optional explicit per-day observed availability for non-GTFS sources (e.g. İZDENİZ Vapur).
   * Observed weekly availability does not guarantee seasonal or year-round operation.
   */
  operatingDayAvailability?: PatternDayAvailability;
  origin: DataOrigin;
  provenanceId: string;
}

export interface TripStopTime {
  stopId: string;
  /** Strictly monotonic 0-based sequence index (0..N-1). */
  sequence: number;
  /** HH:mm:ss (allows >=24:00:00 per GTFS specification). */
  arrivalTime: string;
  /** HH:mm:ss (allows >=24:00:00 per GTFS specification). */
  departureTime: string;
}

export interface TransitTrip {
  id: string;
  sourceId: string;
  routeId: string;
  patternId: string;
  serviceId: string;
  directionId: 0 | 1;
  headsign: string;
  wheelchairAccessible?: boolean;
  bikesAllowed?: boolean;
  stopTimes: TripStopTime[];
  origin: DataOrigin;
  provenanceId: string;
}

export interface ServiceFrequency {
  patternId: string;
  serviceId?: string;
  calendarType: "weekday" | "saturday" | "sunday";
  startTime: string;
  endTime: string;
  headwaySec: number | null;
  departuresCount?: number;
  origin: DataOrigin;
  provenanceId: string;
}

export type TransferVerificationStatus = "official_verified" | "field_verified" | "unverified_manual";
export type TransferSource = "gtfs" | "openapi" | "manual_curation";
export type TransferConfidence = "high" | "medium" | "low";

export interface TransitTransfer {
  id: string;
  fromStopId: string;
  toStopId: string;
  transferType: "same_station" | "cross_platform" | "curated_walk";
  walkDistanceMeters: number | null;
  walkTimeSec: number | null;
  bidirectional: boolean;
  verificationStatus: TransferVerificationStatus;
  source: TransferSource;
  confidence: TransferConfidence;
  /** Proximity-inferred transfers are forbidden; must be official or manual_curated. */
  origin: "official" | "manual_curated";
  provenanceId?: string;
  notes?: string;
}

export interface QuarantinedRecord {
  sourceId: string;
  entityType: "stop" | "route" | "calendar" | "pattern" | "trip" | "frequency" | "transfer" | "distance" | "unknown";
  rawRecord: unknown;
  code: string;
  reason: string;
}

export interface EntityCountSummary {
  total: number;
  valid: number;
  quarantined: number;
}

export interface AdapterDataQualityReport {
  adapter: string;
  mode: TransitMode;
  counts: {
    stops: EntityCountSummary;
    routes: EntityCountSummary;
    calendars: EntityCountSummary;
    patterns: EntityCountSummary;
    trips: EntityCountSummary;
    frequencies: EntityCountSummary;
  };
  unmatchedIds: {
    source: string;
    entityType: string;
    id: string;
    reason: string;
  }[];
  missingSources: string[];
  assumptions: string[];
  limitations: string[];
}

export interface TransitSnapshot {
  schemaVersion: "1.0.0";
  datasetVersion: string;
  generatedAt: string;
  city: "izmir";
  provenance: SourceProvenance[];
  stops: TransitStop[];
  routes: TransitRoute[];
  calendars: ServiceCalendar[];
  patterns: RoutePattern[];
  trips: TransitTrip[];
  frequencies: ServiceFrequency[];
  transfers: TransitTransfer[];
  quarantine: QuarantinedRecord[];
  dataQuality: AdapterDataQualityReport[];
}
