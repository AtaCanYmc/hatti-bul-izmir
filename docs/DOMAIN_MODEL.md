# Domain Model

The game's own data model, independent of what any source sends. The types live in code; this page explains what they mean and which rules hold. If a field differs, the code wins:

- [`src/transit-schema/types.ts`](../src/transit-schema/types.ts): the network snapshot
- [`src/graph/types.ts`](../src/graph/types.ts): the playable graph
- [`src/challenges/types.ts`](../src/challenges/types.ts): tasks and scores
- [`src/bundle/types.ts`](../src/bundle/types.ts): the shipped data bundle

## 1. Modeling rules

- A stop, a route, a direction of a route (pattern) and a transfer are different things.
- Every record has a stable, prefixed ID (`metro:12`, `izban:1`, `eshot:10005`). A visible name is never an ID.
- Two stops that are close together are not connected. Only a pattern or a registered transfer connects stops.
- Riding and transferring are separate edge types.
- Every record says where it came from (`provenanceId`) and how it was obtained (`origin`).

`origin` is one of `official`, `inferred`, `estimated` or `manual_curated`. Estimated values are never stored as official ones.

## 2. The network snapshot

`TransitSnapshot` holds everything the pipeline produced for one `datasetVersion`.

| Type | What it is | Notes |
|---|---|---|
| `TransitStop` | One boarding point of one mode | Name, coordinates, `isActive`. Konak is several stops, joined by transfers |
| `TransitRoute` | A named line of one mode | Operator, short and long name |
| `RoutePattern` | One direction of a route, as an ordered stop list | `directionId` 0 or 1, headsign, optional geometry |
| `PatternStop` | A stop's place in a pattern | Distance and travel time from the previous stop, each with its own origin |
| `TransitTransfer` | A reviewed walk or platform change | Verification status, confidence, notes. Never created from proximity |
| `ServiceCalendar`, `TransitTrip`, `ServiceFrequency` | Timetable records from the sources | Used while building the data. The game has no clock and does not read them |
| `SourceProvenance` | One source file | Publisher, URL, license, retrieval date, SHA-256 |
| `QuarantinedRecord` | A record that failed validation | Kept with its reason, out of the graph |
| `AdapterDataQualityReport` | What one adapter read, rejected and assumed | One per mode |

Modes are `bus`, `metro`, `tram`, `rail` (İZBAN) and `ferry`.

## 3. The graph

`buildTransportGraph` turns a snapshot into a directed graph with several possible edges between the same two stops.

- **Node:** an active stop.
- **`RouteEdge`:** a ride between neighbouring stops of one pattern. It exists only in the direction the pattern gives.
- **`TransferEdge`:** a verified transfer. A two-way transfer becomes two edges.
- **`EdgeCost`:** a value, a unit and a `basis`.

| `basis` | Meaning |
|---|---|
| `source_timetable` | Derived from the source's timetable |
| `source_distance_estimate` | Estimated from the source's distances, as for most İZBAN rides (D-019) |
| `observed_estimate` | Estimated from documented observations |
| `game_balance` | A deliberate game value |
| `unknown` | No defensible value |

Transfers whose status is `unverified_manual` stay out of the graph unless a caller asks for them. The game never does.

## 4. Tasks and results

- **`Challenge`:** start, destination, constraints, seed, and the versions it was made with. See [Challenges and Scoring](CHALLENGES_AND_SCORING.md).
- **`GeneratedPuzzle`:** a challenge plus its template, difficulty, quality figures and the best routes for mastery.
- **`RouteValidationResult`:** whether a route is valid, why not, and its recomputed cost, transfers and modes.
- **`ScoreResult`:** the total, each scoring row and the versions used.

Characters and stories for İzmir'in Bir Günü have their own types in `src/characters/` and `src/stories/`; see its [spec](roadmaps/IZMIR_BIR_GUN_SPEC.md).

## 5. The shipped bundle

The app loads one JSON file with the snapshot, both validation reports and a manifest: schema versions, `datasetVersion`, sources, counts and the snapshot's SHA-256. A bundle whose snapshot or graph fails validation is not shipped.

## 6. Matching records across sources

Distance and similar names suggest a match but do not prove one. A connection between two operators' stops needs an entry in [`data/transfers/izmir-transfers.json`](../data/transfers/izmir-transfers.json) with its evidence. There are no silent merges.

## 7. Versions

A change to required fields or their meaning needs a new schema version. New data with the same shape needs only a new `datasetVersion`. [Technical Architecture, section 6](TECHNICAL_ARCHITECTURE.md#6-versions) lists every version and when to raise it.

## 8. Not modelled

Fares, crowding, live vehicles, real disruptions and detailed accessibility data. The closed stops in Kesinti tasks are fiction and belong to the task, not to the network.
