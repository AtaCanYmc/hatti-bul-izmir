# Domain Model

This document describes the internal canonical model. It is a conceptual contract, not a claim that upstream sources expose these exact objects.

## 1. Modeling rules

- `Stop`, `Station`, `Platform`, `Route` and `RoutePattern` are distinct concepts.
- Source IDs and internal IDs are distinct.
- Display names are not identifiers.
- A geographic point is not automatically connected to another point.
- Route movement and transfer movement are separate edge types.
- Source provenance must survive normalization.

## 2. Core entities

### TransportMode

```ts
export type TransportMode =
  | "bus"
  | "metro"
  | "tram"
  | "izban"
  | "ferry"
  | "bisim";
```

Only modes present in the selected dataset manifest should be selectable.

### Coordinate

```ts
export interface Coordinate {
  longitude: number;
  latitude: number;
}
```

Use longitude first in GeoJSON conversion and clearly named fields internally to prevent coordinate-order mistakes.

### Stop

```ts
export interface Stop {
  id: string;
  sourceIds: SourceEntityId[];
  name: string;
  normalizedName?: string;
  coordinate: Coordinate;
  stationId?: string;
  district?: string;
  transportModes: TransportMode[];
  accessibility?: AccessibilityInfo;
  provenance: Provenance;
  status: "active" | "inactive" | "unverified";
}
```

### Station

A physical interchange or station grouping. Multiple stops/platforms may belong to one station only when the relationship is supported by data or reviewed manually.

```ts
export interface Station {
  id: string;
  name: string;
  stopIds: string[];
  coordinate?: Coordinate;
  provenance: Provenance;
}
```

### Platform

Optional in the first dataset if the source distinguishes platforms or direction-specific boarding points.

```ts
export interface Platform {
  id: string;
  stationId: string;
  stopId?: string;
  name?: string;
  direction?: string;
}
```

### Route

```ts
export interface TransportRoute {
  id: string;
  sourceIds: SourceEntityId[];
  name: string;
  shortName?: string;
  mode: TransportMode;
  operator?: string;
  routePatternIds: string[];
  provenance: Provenance;
}
```

### RoutePattern

A direction- and service-specific ordered sequence of stops.

```ts
export interface RoutePattern {
  id: string;
  routeId: string;
  directionId?: string;
  directionLabel?: string;
  stopIds: string[];
  serviceCalendarId?: string;
  provenance: Provenance;
}
```

### Connection

A directed movement between adjacent stops in a route pattern.

```ts
export interface Connection {
  id: string;
  fromStopId: string;
  toStopId: string;
  routeId: string;
  routePatternId: string;
  mode: TransportMode;
  sequenceIndex: number;
  cost?: CostEstimate;
  provenance: Provenance;
  status: "verified" | "estimated" | "unverified";
}
```

### TransferLink

A validated movement between two stops/platforms where the passenger changes route or mode.

```ts
export interface TransferLink {
  id: string;
  fromStopId: string;
  toStopId: string;
  transferType: "same_station" | "walk" | "platform_change" | "terminal_connection";
  walkingDistanceMeters?: number;
  transferCost?: CostEstimate;
  accessibility?: AccessibilityInfo;
  verification: "source_verified" | "manually_reviewed" | "estimated_candidate";
  provenance: Provenance;
}
```

`estimated_candidate` transfers are not active in the puzzle graph unless a task explicitly allows uncertain connections.

## 3. Supporting types

```ts
export interface SourceEntityId {
  sourceId: string;
  entityType: string;
  value: string;
}

export interface Provenance {
  sourceId: string;
  sourceUrl?: string;
  retrievedAt: string;
  sourceRecordId?: string;
  transformVersion: string;
  licenseName?: string;
  notes?: string;
}

export interface CostEstimate {
  value: number;
  unit: "minutes" | "meters" | "game_points" | "edge_cost";
  basis:
    | "source_timetable"
    | "source_distance_estimate"
    | "observed_estimate"
    | "game_balance";
  confidence: "high" | "medium" | "low";
  label?: string;
}

export interface AccessibilityInfo {
  wheelchairAccessible?: boolean | "unknown";
  stepFree?: boolean | "unknown";
  notes?: string;
}
```

## 4. Dataset manifest

```ts
export interface TransportDatasetManifest {
  cityId: "izmir";
  datasetVersion: string;
  schemaVersion: string;
  generatedAt: string;
  sourceSnapshots: Array<{
    sourceId: string;
    retrievedAt: string;
    status: "valid" | "partial" | "stale" | "failed";
  }>;
  activeModes: TransportMode[];
  counts: {
    stops: number;
    stations: number;
    routes: number;
    routePatterns: number;
    connections: number;
    transfers: number;
  };
  validationSummary: {
    errors: number;
    warnings: number;
  };
}
```

## 5. ID strategy

Use stable internal IDs derived from a stable source identifier whenever possible, with namespace and entity type included. If no stable source ID exists, generate a deterministic ID from a canonical key but record the rule and collision handling. Never use a stop's visible name alone.

## 6. Cross-source matching

Cross-source matching may be needed for a bus stop near a metro station or for multiple source records describing the same physical interchange. Matching should use a reviewable evidence set:

- source identifiers and official interchange references;
- coordinate distance as a candidate signal, not proof;
- name similarity as a candidate signal, not proof;
- known platform/station relations;
- manual review result.

Store match confidence and evidence. Do not silently merge entities based only on a distance threshold.

## 7. Versioning and migrations

Changes to required fields or entity semantics require a `schemaVersion` change and a documented migration. A data refresh that does not change schema increments `datasetVersion` but not necessarily `schemaVersion`.

## 8. Data not modeled in MVP

Fare products, passenger counts, realtime vehicle states, disruptions and accessibility detail are not required for initial gameplay. Keep extension points but do not add speculative fields that have no source or use case.
