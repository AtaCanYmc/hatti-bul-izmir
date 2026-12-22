# Architecture and Product Decisions

This file records accepted project decisions. Update it when a decision is materially changed. Use the newest entry only when it explicitly supersedes an earlier one.

## Decision status

- **Proposed:** under consideration.
- **Accepted:** approved direction.
- **Superseded:** replaced by a newer decision.
- **Rejected:** considered and declined.

## D-001 — İzmir is the only initial playable city

- **Status:** Accepted
- **Decision:** First release content focuses on İzmir only.
- **Reason:** The data model can be city-extensible without spreading validation and content effort across multiple cities.
- **Consequences:** All first-release challenges and data QA are İzmir-specific. Multi-city abstractions should not create premature complexity.

## D-002 — Hybrid puzzle / light simulation / exploration design

- **Status:** Accepted
- **Decision:** The game combines route-planning puzzles, limited travel-cost simulation and city exploration.
- **Reason:** A pure shortest-path quiz would be too narrow; a full transport management sim would be too large.
- **Consequences:** Hard constraints and transparent route scoring are central. Fleet management and passenger simulation are out of MVP.

## D-003 — Web-first, desktop-first platform strategy

- **Status:** Accepted
- **Decision:** Build the first playable version as a desktop-prioritized web game. Consider Steam and mobile after validation.
- **Reason:** Fast sharing and iteration; the experience is map-heavy and initially benefits from pointer/keyboard interaction.
- **Consequences:** Keep game logic browser-compatible and UI-independent. Do not commit to a native engine before evidence requires it.

## D-004 — Open Data CS is an adapter, not the domain model

- **Status:** Accepted
- **Decision:** Open Data CS is used to access source services. All source payloads are normalized to internal canonical types before entering the game engine.
- **Reason:** API formats and methods can change independently of gameplay.
- **Consequences:** Source adapters and domain packages remain separate; source SDK types do not leak into routing/scoring.

## D-005 — Versioned static data bundle powers the core game

- **Status:** Accepted
- **Decision:** Core gameplay consumes a validated versioned snapshot, not live upstream requests.
- **Reason:** Reliability, reproducibility, offline capability and fair seeded challenges.
- **Consequences:** Data pipeline and manifest are first-class parts of the project. Live data is optional future functionality.

## D-006 — Only verified connections are playable

- **Status:** Accepted
- **Decision:** Geographic proximity alone cannot create a transfer. Route edges require source-supported ordered route patterns; transfers require explicit evidence or manual review.
- **Reason:** A visually plausible route can be physically impossible.
- **Consequences:** Some stops/modes may remain inactive until enough data is available.

## D-007 — No real-time navigation claim in MVP

- **Status:** Accepted
- **Decision:** Initial release is a game, not a travel-planning service. Estimated/game-balanced values must be labelled accurately.
- **Reason:** Schedule, waiting and disruption data may be incomplete or variable.
- **Consequences:** Avoid “fastest route” or “live route” claims unless future model and sources justify them.

## D-008 — No account or backend required for MVP

- **Status:** Accepted
- **Decision:** Initial gameplay is single-player and local; no account, leaderboard or cloud save is needed.
- **Reason:** Focus development on the actual game loop.
- **Consequences:** Save local scores where useful. Revisit only after user testing.

## D-009 — Recommended initial stack

- **Status:** Proposed pending technical spike
- **Decision:** React + TypeScript + Vite, MapLibre GL JS and pure TypeScript domain packages.
- **Reason:** The game is map-centric and needs rapid web iteration.
- **Consequences:** Validate MapLibre rendering, data volume, tile-source terms and browser performance before declaring this final.

## D-010 — First route interaction is sequential stop selection

- **Status:** Accepted
- **Decision:** The player constructs a route by selecting the next valid connected stop, rather than freehand drawing an arbitrary line.
- **Reason:** The interaction maps directly to graph validity and prevents visually drawn but impossible paths.
- **Consequences:** UI must show valid next stops and preserve an undo path.

## D-011 — Public name is HATTI BUL: İzmir

- **Status:** Accepted
- **Date:** 2026-12-20
- **Context:** "İzmir Transit Puzzle" was a temporary working name.
- **Decision:** The public name is `HATTI BUL: İzmir`, with `IZMIR` as city identifier.
- **Alternatives:** Keep the working name.
- **Consequences:** Product text uses the new name. Trademark and store-name checks are still to be done.

## D-012 — Körfez visual direction

- **Status:** Accepted
- **Date:** 2026-12-20
- **Context:** The game needs one identity that covers logo, map, interface and store art.
- **Decision:** Use the Körfez direction: real coastline, dark gulf, schematic 45-degree lines, and yellow reserved for the player. Specified in `BRAND_IDENTITY.md`, `VISUAL_DESIGN_SYSTEM.md` and `UI_DESIGN_GUIDELINES.md`.
- **Alternatives:** Nokta (typographic) and Makas (signal-box panel), compared in `BRAND_IDENTITY.md`.
- **Consequences:** `design/tokens.css` becomes the source for UI tokens. Capsule artwork does not bring Steam release into MVP scope.

## D-013 — Playwright browser E2E and golden puzzle fingerprints

- **Status:** Accepted
- **Date:** 2026-12-21
- **Context:** M11 production hardening needs real-browser proof of the gameplay loops, failure handling and responsive layout. Campaign and daily seeds include `CHALLENGE_GENERATOR_VERSION`, so a generator change could silently reshuffle levels under saved progress keyed by level id.
- **Decision:** Add `@playwright/test` and `@axe-core/playwright` as dev-only dependencies of `apps/web`. E2E runs against the production build served under the GitHub Pages sub-path, on Chromium, Firefox, WebKit, Pixel 7 and iPhone 13 emulation, as a separate CI job that uploads screenshots and traces on failure. `tests/m11-release-hardening.test.ts` pins SHA-256 fingerprints of the 30 campaign levels and the 2026-12-21 daily puzzle.
- **Alternatives:** Cypress (no WebKit); seeding the campaign independently of the generator version (would change every current level).
- **Consequences:** Shipping a generator change that alters puzzles requires a deliberate `CAMPAIGN_VERSION` bump and an updated fingerprint. No runtime dependency is added.

## D-014 — Aegean Petrol water, plum reserved for brand

- **Status:** Accepted
- **Date:** 2026-12-21
- **Context:** Plum (`#35173d`) served both as map water and as the brand/menu surface, so the board and the chrome read as one field.
- **Decision:** Map water uses Aegean petrol: `--sea` `#123b40`, shore band `--sea-shallow` `#24545a`. Plum stays for branding, menus and signature UI. Land, panels, ink and player colours are unchanged. The results baseline route gets a limewash casing because ink on sea is 1.5:1.
- **Alternatives:** Keep plum water (status quo).
- **Consequences:** `design/build.mjs` checks land, lime, ferry and player against sea. Capsule SVGs and the main-screen reference were regenerated; PNG exports in `design/export/` predate this change.

## D-015 — Public beta versioning and draft-only releases

- **Status:** Accepted
- **Date:** 2026-12-21
- **Context:** M12 opens a public beta. Testers need a citable build, and releases must not go out without the maintainer.
- **Decision:** Version the web app and root package `0.9.0-beta.N` (SemVer pre-release) until a stable `1.0.0`. Pushing a `v*` tag runs `make check`, builds the site and creates a **draft** GitHub release with the matching `CHANGELOG.md` section and a zipped build; the maintainer reviews and publishes it manually. The version is shown in "Hakkında ve Veri" and asked for in issue forms.
- **Alternatives:** Calendar versions (do not signal stability); auto-published releases (no human gate).
- **Consequences:** Every release needs a `## [x.y.z]` changelog section, or the workflow fails. The dataset keeps its own version string.

## D-016 — Gameplay integrity fixes and decision-first moves

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** An M13 audit confirmed five App-level defects: Free Journey and Disruption cycled through four fixed seeds; the daily task let a difficulty choice replace the date puzzle while still recording daily progress; the daily date froze at mount; the map's reference line ignored waypoints, closures and the transfer limit (17 of 40 audited tasks); hint state carried into the next task. Playtests also showed long runs of single-option clicks (a 14-edge daily took 14 clicks with 1–2 real choices), identical duplicate rows, raw IDs and English errors in player copy, and disruption closures nobody could see before failing.
- **Decision:** Free Journey and Disruption seeds are unbounded (`serbest-N`, `senaryo-korfez-N`; first seeds unchanged). Daily is always the date puzzle; the date refreshes on the home screen and when the tab returns. The map reference uses `solveChallenge`, the same constrained solver as the generator baseline. One `resetAttempt` clears all per-task state. The panel lists one row per decision: `listMoveOptions` hides stops already on the route, merges pattern copies of one line, and extends a chosen step along its line until a real choice, a closure or the destination (a "ride"); undo removes a whole move. Scoring still receives every edge, so scores and fingerprints are unchanged. Closed stops are named in the briefing and marked in the list. A first-visit intro (`tanitim-173`, metro + tram, one transfer) is stored as a separate flag and records no progress. The daily share adds a mastery and mode-squares line without stop names.
- **Alternatives:** Auto-skip forced stops without showing them (hides the line the player rides); change the puzzle generator to reject low-decision puzzles (would change every daily and break the pinned fingerprints).
- **Consequences:** E2E helpers plan by option index (`planMoves`), not raw `graph.outgoing` order. Some generated puzzles still have no real decision (one move); that needs a generator ruleset bump, recorded as a follow-up.

## How to add a decision

Use this format:

```md
## D-011 — Short decision title
- **Status:** Proposed / Accepted / Superseded / Rejected
- **Date:** YYYY-MM-DD
- **Context:** What problem needs a decision?
- **Decision:** What was chosen?
- **Alternatives:** What else was considered?
- **Consequences:** What changes because of this decision?
```
