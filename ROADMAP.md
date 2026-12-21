# Roadmap

Roadmap status describes product maturity, not guaranteed dates. Work should proceed in dependency order.

## Status vocabulary

- **Planned:** accepted direction, not started.
- **In progress:** implementation is active.
- **Implemented:** code exists.
- **Tested:** required automated and manual tests pass.
- **Verified:** behavior/data assumptions have been checked against source or user testing.
- **Released:** included in a public release.

A feature should not be labelled complete solely because a UI mock or code path exists.

## M0 — Repository and product foundation

**Goal:** establish a maintainable project skeleton and authoritative contracts.

- [x] Create repository and initial package structure.
- [x] Add README, AGENTS and project docs.
- [x] Select package manager and baseline tooling.
- [x] Add lint, type-check, test and build scripts.
- [x] Define domain and dataset schema versions.
- [x] Record architecture decisions.

**Exit criteria:** local development commands and CI baseline work; agents can identify scope and conventions.

## M1 — Transport data discovery and validation

**Goal:** know exactly which İzmir data can power a playable graph.

- [x] Inspect current Open Data CS version and endpoint contracts.
- [x] Inspect ESHOT data for stop IDs, line IDs, direction and ordered patterns.
- [x] Inspect Metro data for station order/direction and service detail.
- [x] Inspect Tram data for line/station order and direction.
- [x] Inspect İZBAN data for station sequence and direction.
- [x] Inspect Vapur data for piers, route/line sequence and sailing structure.
- [x] Record dataset licenses and attribution requirements.
- [x] Build small fixtures and source manifests.
- [x] Identify gaps and mark modes active/inactive.

**Exit criteria:** at least one transport mode has an end-to-end, source-traceable graph; no invented edges.

## M2 — Canonical transport graph

**Goal:** build a stable graph independent of source formats.

- [x] Implement canonical types.
- [x] Implement source adapters and normalization.
- [x] Build route-pattern directed edges.
- [x] Add explicit reviewed transfers.
- [x] Add graph validation report.
- [x] Generate versioned İzmir dataset bundle.
- [x] Add graph integrity tests.

**Exit criteria:** dataset builds reproducibly and graph invariants pass.

## M3 — Routing and challenge proof

**Goal:** prove the network supports solvable puzzles.

- [x] Implement reachability and Dijkstra baseline.
- [x] Implement player-route validation.
- [x] Implement transfer counting policy.
- [x] Generate seeded reachable start/target pairs.
- [x] Add challenge solvability checks.
- [x] Add score breakdown implementation.

**Exit criteria:** deterministic sample challenges have valid solutions and route validation is covered by tests.

## M4 — First playable web prototype

**Goal:** make one complete game loop playable.

- [x] Scaffold React + TypeScript app.
- [x] Integrate MapLibre.
- [x] Render stops and active network layers.
- [x] Implement task brief and route selection.
- [x] Implement undo/reset/submit.
- [x] Show validation and results.
- [x] Add tutorial for first task.

**Exit criteria:** a new player can complete a fixture-based task without developer help.

## M5 — İzmir alpha

**Goal:** validate a real-data slice with players.

- [ ] Activate only verified modes and network areas.
- [ ] Check confusing station/transfer cases manually.
- [ ] Add daily challenge generation or a fixed daily task.
- [ ] Tune difficulty and score using playtests.
- [ ] Improve map legibility and accessibility.
- [ ] Add source/accuracy/about screen.

**Exit criteria:** players can complete and replay tasks; no known critical graph errors remain in active content.

## M6 — Public web demo

**Goal:** publish and learn.

- [ ] Review all dataset and map licenses.
- [ ] Complete privacy/non-affiliation disclosures.
- [ ] Add error monitoring without unnecessary personal data.
- [ ] Set up reproducible dataset updates.
- [ ] Publish demo and collect qualitative feedback.

**Exit criteria:** stable public demo, documented update process and useful player feedback.

## M7 — Platform and content expansion decision

**Goal:** decide what product extension is justified by evidence.

Possible options:

- Steam/desktop packaging.
- Better schedule/time-dependent routing.
- More scenario content.
- BİSİM / bicycle integration.
- Mobile-first interaction.
- New city data adapter.
- Online leaderboard or user-created challenges.

No option is automatically accepted. Each requires an explicit scope and architecture review.
