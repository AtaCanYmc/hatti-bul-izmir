# Transport Data Strategy

## 1. Purpose

The game is only as trustworthy as its transport graph. This document defines how public data is discovered, retrieved, normalized, validated and presented.

## 2. Role of Open Data CS

The user's `izmir-open-data-js` ecosystem is the preferred first integration layer for İzmir municipal/open-data services. Current public documentation describes modules for ESHOT, Metro, Tramvay, İZBAN, Vapur and BİSİM, plus CKAN and related mobility/traffic services. The endpoint catalogue lists examples including:

- ESHOT: lines, stops, route paths, departure times, connection lines and approaching/live bus methods.
- Metro: station list, inter-station distances and service times.
- Tramvay: line list, station list, service/stop identifiers, frequency and distance methods.
- İZBAN: station list, station distances, departure times and tariff data.
- Vapur: piers, departure times and operating-day information.
- BİSİM: bike station location/capacity/availability information.

Reference documentation:

- [SDK product/documentation page](https://atacanymc.com.tr/izmir-open-data-js/)
- [Endpoint catalogue](https://atacanymc.com.tr/izmir-open-data-js/ENDPOINTS.html)
- [SDK GitHub repository](https://github.com/AtaCanYmc/izmir-open-data-js)
- [Official İzmir Open Data Portal](https://acikveri.bizizmir.com/)

At the time this document was prepared, the public SDK page displayed v2.4.0. Always inspect the actual installed package version and source before implementation; documentation can change.

The Python/Go/Java SDKs may be useful in offline extraction and data validation workflows. Their API parity must be checked against their own current documentation; do not assume identical method names or response shapes.

## 3. Target transport modes

| Mode | Provider / likely source owner | Data required to activate in game | Initial status |
|---|---|---|---|
| Bus | ESHOT | Stops, line IDs, ordered route patterns, direction, route adjacency; schedule/cost data if used | Candidate; validate data shape and completeness |
| Metro | İzmir Metro A.Ş. | Stations, ordered station sequence, direction, service pattern | Candidate; validate |
| Tram | İzmir Metro A.Ş. / Tram İzmir | Lines, stations, ordered patterns, direction | Candidate; validate |
| İZBAN | İZBAN | Stations, ordered sequence, direction and service information | Candidate; validate |
| Ferry | İZDENİZ | Piers, route/pier sequence, operating days and sailings | Candidate; validate |
| BİSİM | BİSİM / İzmir data portal | Stations, bike availability and a defined pickup/dropoff model | Later; not core MVP |

“Candidate” means the source family is known to exist in the SDK/portal, not that the data is complete enough for the game.

## 4. Data-source register

Maintain a machine-readable or human-readable manifest for every source. Minimum fields:

| Field | Meaning |
|---|---|
| `sourceId` | Stable internal name |
| `provider` | Institution that owns/publishes the data |
| `endpoint` | SDK method, API URL or dataset resource |
| `transportMode` | bus, metro, tram, izban, ferry, etc. |
| `retrievedAt` | Retrieval timestamp |
| `licenseName` | Exact license/terms identified |
| `licenseUrl` | Link to license terms |
| `refreshExpectation` | Known or unknown update frequency |
| `schemaVersion` | Observed/expected source schema version |
| `status` | discovered, inspected, validated, active, deprecated |
| `notes` | Gaps and transformation assumptions |

Do not infer license from the SDK repository license. SDK code license and upstream dataset license are separate.

## 5. Source discovery and inspection

Before adding a source:

1. Search the current SDK endpoint catalogue and official portal.
2. Inspect the dataset metadata and resource fields.
3. Retrieve a sample response using a documented method.
4. Record field types, ID stability, coordinate representation and update information.
5. Check whether the dataset contains ordered route patterns or only stop locations.
6. Check official usage/license/attribution terms.
7. Save a fixture that contains no private or sensitive data.
8. Add a source manifest entry and tests.

A dataset containing only stop coordinates is not sufficient to infer route connections.

## 6. Data normalization rules

- Use stable source IDs where available.
- Names are display values, not primary keys.
- Preserve original source name and normalized display name separately.
- Preserve Turkish characters.
- Normalize whitespace and casing only for matching/search, never by destroying the original label.
- Normalize coordinates to WGS84 longitude/latitude order.
- Validate coordinate ranges and location plausibility.
- Preserve route direction and stop order.
- Preserve source identifiers for lines, journeys and stations.
- Deduplicate only with explicit evidence; do not merge same-name stops by name alone.
- Track aliases separately from canonical identity.

## 7. Graph construction requirements

A route pattern is an ordered list of stops. It creates directed edges only between consecutive stops when the source supports that ordering. Reverse edges are added only when reverse-direction service is verified.

Transfers are explicit links. Two stops that are geographically close are merely transfer candidates until evidence or manual review confirms a usable pedestrian connection. Store transfer type and expected walking/connection cost separately from in-vehicle movement.

Ferry routes are not equivalent to ordinary rail adjacency: pier sequence, direction, operating day and service availability can matter. Model them as service patterns rather than drawing a direct connection between every pair of piers unless the service definition supports it.

## 8. Travel time and cost confidence

Every cost should declare its basis:

- `source_timetable`: calculated from source schedule data.
- `source_distance_estimate`: estimated from a published distance and an explicit speed assumption.
- `observed_estimate`: based on collected observations with a documented method.
- `game_balance`: deliberately simplified cost for gameplay.
- `unknown`: no defensible estimate available.

The MVP may use edge count, a simplified mode cost or verified source data. It must not display an invented number as a real-world travel-time prediction. Estimated values must be labelled as estimates in UI and data.

## 9. Static snapshots vs live data

The core game uses static versioned snapshots. Live endpoints may be used by an offline data-build process or optional later features, but not as a dependency for starting or completing a core challenge.

Reasons:

- Reproducible daily challenges.
- Predictable performance.
- Resilience to upstream outages.
- Easier automated testing.
- Stable historical interpretation of results.

## 10. Dataset validation checklist

- [ ] Source and license metadata recorded.
- [ ] Retrieval timestamp recorded.
- [ ] Required fields present.
- [ ] All active stop IDs unique.
- [ ] Coordinates valid and plausible for İzmir.
- [ ] Route patterns have valid ordered stop references.
- [ ] No invalid self-edges or unintended duplicate edges.
- [ ] Directionality checked.
- [ ] Transfers reviewed; proximity alone is insufficient.
- [ ] Isolated stops reviewed and explained.
- [ ] Graph reachability summary generated.
- [ ] At least one solvable sample challenge exists for each active mode set.
- [ ] Dataset version and transformation version assigned.

## 11. Freshness and deprecation

Store `retrievedAt` for every source snapshot and `generatedAt` for the final bundle. If a source is stale beyond its known refresh expectation, emit a warning. If refresh expectations are unknown, do not invent an SLA; mark freshness as unknown.

When an upstream route or stop disappears, do not immediately delete historical references used by old challenge results. Generate a new dataset version and retain old bundle metadata as required by the project's storage policy.

## 12. Data attribution and legal review

The application must identify the original data provider and comply with the dataset-specific license. The SDK's Apache-2.0 license applies to SDK code, not automatically to public datasets returned by the SDK. See `PRIVACY_LEGAL_AND_ATTRIBUTION.md`.

## 13. First data spike

The first technical spike should answer, per mode:

1. What exact method/resource supplies stops?
2. What exact method/resource supplies lines or services?
3. Is there an ordered stop sequence?
4. Are both directions represented?
5. Are schedules or distances available?
6. Are IDs stable across refreshes?
7. What are the license and attribution terms?
8. Can at least one small end-to-end path be built without inferred connections?

Do not activate a mode in the game until the answers are recorded.
