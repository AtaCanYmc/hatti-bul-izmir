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

- [x] Activate only verified modes and network areas.
- [ ] Check confusing station/transfer cases manually. İZBAN ride times and the Alsancak branch are fixed (M14 Phase 5, D-019); İZBAN times are still estimates until the full pair schedules are fetched.
- [x] Add daily challenge generation or a fixed daily task.
- [ ] Tune difficulty and score using playtests. AI playtest done; human beta pending (M14 Phases 1 and 6).
- [x] Improve map legibility and accessibility.
- [x] Add source/accuracy/about screen.

**Exit criteria:** players can complete and replay tasks; no known critical graph errors remain in active content.

## M6 — Public web demo

**Goal:** publish and learn.

- [x] Review all dataset and map licenses (`docs/LICENSE_AUDIT.md`).
- [x] Complete privacy/non-affiliation disclosures ("Hakkında ve Veri", `docs/PRIVACY_LEGAL_AND_ATTRIBUTION.md`).
- [ ] Add error monitoring without unnecessary personal data. Not started: the beta collects no telemetry by design; errors come in through issue forms.
- [x] Set up reproducible dataset updates (`make dataset-build`).
- [x] Publish demo (GitHub Pages, with a post-deploy smoke test).
- [ ] Collect qualitative feedback. An AI playtest was run on 2026-12-22; the human beta per `docs/BETA_TESTING_PROTOCOL.md` has not started.

Milestones M8–M13 (campaign, progression, production hardening, public beta, gameplay integrity) delivered most of this; see `CHANGELOG.md` and `docs/DECISIONS.md` (D-013 to D-016).

**Exit criteria:** stable public demo, documented update process and useful player feedback.

## M14 — Playtest fixes

**Goal:** fix what the 2026-12-22 AI playtest found, without new features. The findings (F01…F27) and phase plan are in `docs/playtests/AI_PLAYTEST_REPORT.md` and `docs/playtests/M14_ROADMAP.md`.

- [x] Phase 1: results that explain themselves. Mastery reason line, gap-based trade-off copy, hint limit and wording, consistent transfer labels, multi-tap guard (F01, F05, F08, F09, F12, F13). Scoring rules unchanged.
- [x] Phase 2: accessibility. Pause dialog focus, focus on view change, result and hint announcements (F04, F10, F18, F24).
- [x] Phase 3: mobile map. Legend overlap, label clipping and collisions, touch targets (F07, F14, F17, F19).
- [x] Phase 4: progress integrity. Journal counts, Back button, route kept across reload, share feedback (F03, F11, F21, F22, F15; D-018).
- [x] Phase 5: data credibility. İZBAN times estimated from official distances, Alsancak as a branch, source dates in "Hakkında ve Veri", existing puzzles pinned (F06, F25; D-019, dataset `2026.12.22-izmir-m14`).
- [x] Phase 6: decision density. Generator 3.0.0 gives every generated puzzle at least 2 real choices; campaign revision 2 replaces the 9 levels that had fewer (F02, F16; D-020).
- [x] Planning in the score (F27). Scoring 2.0.0 adds +20 for finishing without undo, +10 with one; mastery is unchanged (D-021).

**Exit criteria:**
- Phases 1–6 and F27 merged with regression tests. All are merged.
- A re-run of the AI playtest shows no open high-severity finding from those phases.
- The first human beta round is run.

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

## Proposals and story phases

Proposals are written up for maintainer review. They are not milestones and start nothing until a decision accepts them.

- [İzmir'in Bir Günü — procedural people and story journeys](docs/roadmaps/IZMIR_BIR_GUN.md): an optional character-driven journey mode, planned as phases STORY-00 to STORY-08. Direction accepted in D-025, which lifts the feature freeze for this mode only. STORY-00 is done ([spec](docs/roadmaps/IZMIR_BIR_GUN_SPEC.md), [baseline](docs/roadmaps/IZMIR_BIR_GUN_BASELINE.md)); the art direction is the travel pass. STORY-01, the seeded character model, is done (D-026); STORY-02, the portraits, is built and waits for the maintainer's review of the sampled portraits (D-027); STORY-03, the story catalog and its Turkish copy, is built and waits for the maintainer's proofreading (D-028). STORY-04, solver-checked journeys, is built (D-029); its phone timing is still to be measured. STORY-05, the story screens, is built and hidden behind `?hikaye` until the maintainer approves the screenshots (D-030). STORY-06, saved stories and journal rules, is built (D-031). STORY-07 is prepared: the content is measured and the playtest is ready to run, but no person has tested the mode yet (D-032). STORY-08 is prepared: the checks, measurements and [opening steps](docs/roadmaps/story-08-release.md) are ready, and the mode stays hidden until the playtest result is recorded (D-033).
