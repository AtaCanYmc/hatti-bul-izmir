# Transport Data

Where the network comes from, how it is checked and what it cannot tell you.

## 1. Sources

Six sources are committed under [`data/sources/izmir/`](../data/sources/izmir) and [`data/transfers/`](../data/transfers), retrieved on 2026-12-21. The game and the build never call a live service.

| Mode | Source | Format |
|---|---|---|
| Bus | ESHOT | GTFS |
| Metro | İzmir Metro | GTFS |
| Tram | Tram İzmir | GTFS |
| İZBAN | İzmir open data API | JSON |
| Ferry | İzmir open data API | JSON |
| Transfers | This project's reviewed registry | JSON, CC BY 4.0 |

Transport data belongs to its publishers and is used under the İzmir open data license. The coastline is OpenStreetMap data under ODbL (D-023). Details: [License Audit](LICENSE_AUDIT.md) and [Privacy, Legal and Attribution](PRIVACY_LEGAL_AND_ATTRIBUTION.md).

[Open Data CS](https://github.com/AtaCanYmc/izmir-open-data-js) is the related SDK for these services. It is a possible tool for refreshing sources, not a dependency of the game (D-004).

## 2. What is in the game

Dataset `2026.12.22-izmir-m14`:

| Mode | Stops | Routes | Travel times |
|---|---:|---:|---|
| Bus | 178 | 3 | Timetable |
| Tram | 53 | 5 | Timetable |
| İZBAN | 41 | 1 | 6 rides from the timetable, 74 estimated from official distances (D-019) |
| Metro | 24 | 2 | Timetable |
| Ferry | 11 | 3 | Timetable; times can differ by direction |

16 two-way transfers join the modes. The bus network is a chosen subset, not all of ESHOT.

**Limits to remember**

- No source gives walking times for transfers, so the game uses a balancing value.
- İZBAN estimates stay until a full timetable is imported.
- Alsancak is a documented manual correction to the İZBAN station order (D-019).
- Service days, frequency and waiting are not modelled.

## 3. Rules

- Stop IDs are stable and prefixed. Names are for display and keep their Turkish characters.
- A pattern is an ordered stop list. It makes edges only between neighbouring stops, in its own direction.
- Two nearby stops are a candidate for a transfer, not a transfer.
- Stops with the same name are not merged without evidence.
- Every cost names its basis. The list is in the [Domain Model](DOMAIN_MODEL.md#3-the-graph).
- An estimate is never shown as an official time.

## 4. Transfers

Each entry in [`izmir-transfers.json`](../data/transfers/izmir-transfers.json) records its type, evidence, confidence and reviewer notes. Only verified entries reach the game (D-006).

## 5. Refreshing the data

1. Save the new source files with their retrieval date. Check that they hold no personal data.
2. Confirm that the license has not changed.
3. Update the manifest and set a new `datasetVersion`.
4. Run `make dataset-build` and read both validation reports: quarantined records, isolated stops, connected parts.
5. Compare the campaign, pinned dailies and intro with their fingerprints. Pin any published puzzle that would change (D-019).
6. Run `make check`, `make benchmark` and `make e2e`.
7. Record the change in the changelog, and in a decision if published puzzles or rules are affected.

## 6. Adding a source or mode

Answer these before it can be played:

- Does it give ordered stops for each direction, or only stop locations? Locations alone are not enough.
- Are its IDs stable between downloads?
- Does it have times or distances?
- What are its license and attribution terms?
- Can a short trip be built from it without guessing a connection?

BİSİM bike sharing is not included: it has no stop order, and its availability is live data.
