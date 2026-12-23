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

## D-017 — Web app layers: pure game state, side-effect hooks, split map

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** `App.tsx` (1,486 lines) held all four screens, four dialogs and about 30 coupled `useState` variables; completion, persistence, sound and clipboard ran inside click handlers. `TransitMap.tsx` rebuilt every source and every HTML label on any prop change, including hover. Nothing stopped web code from importing domain internals or MapLibre from anywhere, and the web app was not linted.
- **Decision:** `apps/web/src` is layered. `game/` is a pure reducer over a discriminated `Screen` (home, briefing, planning, results) with explicit actions and selectors; puzzles are derived from a `Task`, never stored. Invalid transitions return the same state; completion is accepted only from planning and carries a `completionId`, so progress, the intro flag and result sounds run once per completion. Side effects live in hooks (`useProgress` over an injectable store, completion, replay timer, daily date, keyboard) and a controller hook for sound and clipboard. Screens, dialogs and components only render. `map/` splits style, pure GeoJSON builders, camera, a diffing label layer and the MapLibre lifecycle; each source updates on content keys, hover uses its own one-point source. `styles.css` is split by responsibility and imported in the original cascade order. Root ESLint now lints `apps/web/src` with the React Hooks rules (`exhaustive-deps` as an error) and enforces boundaries: `/src` imports no React, MapLibre, app code or browser globals; web code reaches `/src` only through `apps/web/src/domain.ts`; MapLibre only in `map/`; `game/` and the pure map modules use no React, MapLibre or browser globals.
- **Alternatives:** A state library (new dependency for one reducer); keep a single file and only add tests (does not fix the coupling or the needless map work); an import-boundary plugin (no new dependency needed: `no-restricted-imports` and `no-restricted-globals` cover it).
- **Consequences:** Gameplay, scoring, campaign definitions and visuals are unchanged (pixel-compared on six screens at desktop and mobile). One visible fix: the home map no longer shows the previous task's route. New code must respect the layers or lint fails in CI.

## D-018 — Which modes count toward the journal and achievements

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** Only Campaign and Daily completions updated the Yolculuk Günlüğü stats (missions, stops, mode usage) and the achievements. The AI playtest (F03) found a fresh profile at "Görev 0" after an intro and a Free Journey win, and "Kesinti Çözücü" still locked after a Disruption win, because the Disruption mode itself never recorded anything.
- **Decision:** Valid completions in Campaign, Daily, Free Journey and Disruption all count toward the journal stats and achievements. Free Journey and Disruption change only those stats: they keep no per-task record, best score or streak. The intro tour is a tutorial and records nothing. The journal says which modes count.
- **Alternatives:** Count the intro too (a scripted tour would unlock "İlk Yolculuk" without a real choice); keep Campaign and Daily only and explain it (leaves "Kesinti Çözücü" unreachable from the mode named after it).
- **Consequences:** Stored progress keeps its schema; existing saves gain counts only from new completions. Campaign unlocks, daily history and the daily streak are unchanged.

## D-019 — İZBAN travel times, the Alsancak branch and pinned puzzles

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** The AI playtest (F06) saw "Aliağa · 19 durak ~7 dk" and Alsancak drawn between Hilal and Halkapınar. The source snapshot has official distances for every adjacent İZBAN pair but schedule rows for only 6 directed pairs, so 74 of 80 İZBAN ride edges fell back to a 1-point game cost (about one second each). The distance list is one sequence and cannot express that Alsancak is a terminal branch off Halkapınar. Separately, the puzzle generator seeds on the dataset version, so any data change reshuffles all 30 campaign levels (saved progress is keyed by level id), every daily (today's included) and the intro.
- **Decision:**
  - İZBAN pairs without schedule rows get a travel time estimated from the official distance with a line fitted on the timed pairs (about 26 s per stop plus 63 s per km), tagged `travelTimeOrigin: "estimated"`. Halkapınar–Aliağa is now about 66 minutes.
  - Alsancak is modelled as a branch: the main line links Hilal and Halkapınar directly (distance estimated from coordinates × 1.15, tagged estimated) and a separate Halkapınar ↔ Alsancak service uses the source's 3,000 m distance. This is a manual correction over the source order, recorded in the adapter's assumptions.
  - Dataset version `2026.12.22-izmir-m14`.
  - The 30 campaign levels, the launch dailies (2026-12-21, 2026-12-22) and the intro tour are pinned as fixed definitions in `src/campaign/pinnedPuzzles.ts`, taken from generator 2.0.0 on dataset `2026.12.21-izmir-m5`. Their stops, rules and difficulty labels stay; best routes, baselines and scores follow current costs. Dailies from 2026-12-23 are generated from current data.
  - Free Journey and Disruption tasks are not pinned; they come from current data. Because the generator can fall back to a plain trip or land on a trip it already gave, the app tries the task's seed and then up to six derived seeds in a fixed order and keeps the first that fits: the chosen difficulty, a closed stop for Disruption, and a trip none of the previous seven tasks used.
  - Ferry times stay directional as the timetable gives them (Konak → Karşıyaka 15 dk, Karşıyaka → Konak 17 dk). "Hakkında ve Veri" lists each source's retrieval date and explains the İZBAN estimate (F25).
- **Alternatives:** Download the full İZBAN pair schedules from the open data API (real times, but a network fetch and a new snapshot date); keep the source order for Alsancak and only note it; regenerate every puzzle and reset campaign stars; hold the data fix.
- **Consequences:** Best routes and scores of pinned levels change where İZBAN is involved, so an earlier best score may be easier or harder to beat; mastery is always judged against current data. Golden campaign and daily fingerprints now cover puzzle identity without the dataset version and must hold across later data changes. A later campaign version can regenerate levels by bumping `CAMPAIGN_VERSION` and replacing the pins with a recorded decision.

## D-020 — At least two real choices per puzzle (generator 3.0.0, campaign revision 2)

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** D-016 left a follow-up: some puzzles have no real decision. Measured on dataset `2026.12.22-izmir-m14`, 255 of 1,000 daily seeds had zero moves with two or more open options (324 had fewer than two), as did 3 of the dailies for 2026-12-23..31. In the campaign, nine levels had fewer than two (Konak 1–3, Bornova 1, 2, 4, 5 and Körfez 2 had none; Körfez 6 had one), and several sat far from their chapter's district (F02, F16).
- **Decision:**
  - A choice point is a move along the best route where the game offers at least two open options, counted the way the game offers moves (a forced stretch of one line is one move). `countChoicePoints` is the one definition.
  - Generator 3.0.0 rejects generated puzzles with fewer than `MIN_CHOICE_POINTS = 2`. A last, longer direct-commute pass keeps every seed solvable. The benchmark reports `zeroChoiceCount`, `belowMinChoiceCount` and `avgChoicePoints`.
  - Dailies from 2026-12-23 come from generator 3.0.0. The pinned 2026-12-21 and 2026-12-22 dailies and the intro are unchanged (D-019).
  - Campaign revision 2 replaces the nine levels with puzzles that have two or more choices and match their titles. Konak 1 is one tram line (Karantina → Konak), Konak 2 has one transfer (Konak → Alsancak, metro then İZBAN), Konak 3 limits transfers below the fastest route's (Basmane → Atatürk Spor Salonu). Bornova levels use the Halkapınar–Bayraklı–Bornova side, the closest the dataset's network allows. The other 21 levels are unchanged.
  - Saved progress on the nine replaced levels keeps "completed", so unlocks stay, but loses best score and mastery, which belonged to the old puzzle. The progress state records `campaignRevision`; the reset runs once. The campaign tile shows "Yeni bulmaca" for those levels until they are replayed.
  - Disruption offers only Karışık and Zor. A closed stop adds 2.5 of the 5.5 points that make a task hard, so with two or more real choices almost every Disruption task is hard: Kolay never occurs and Orta needed more than six extra seeds for 13 of 40 tasks (one found none in 30). Offering only tiers the mode produces keeps the F15 promise that a chosen tier is met.
  - Scoring is unchanged; F27 (undo or move efficiency in the score) stays open and needs its own scoring-version decision.
- **Alternatives:** Apply the rule only to Free Journey and Disruption (dailies keep zero-choice days); rebuild all 30 levels (clears every best score); keep the campaign; retune the difficulty classifier (changes every label and the meaning of F15 cases).
- **Consequences:** Generated puzzles take about twice as long on average (benchmark mean about 1.5 ms instead of 0.8 ms) because more candidates are rejected. Free Journey and Disruption task sequences change. The golden campaign fingerprint changes; a second fingerprint pins the 21 unrevised levels to their revision-1 value.

## D-021 — Planning bonus for finishing without undo (scoring 2.0.0)

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** The AI playtest (F27) found that every valid route scored 120–150 and undo was free, so trying lines until one worked scored the same as planning the route. Scoring was not versioned on its own: `RULESET_VERSION` also seeds puzzle generation, so changing it would reshuffle every generated puzzle and daily.
- **Decision:**
  - A new `SCORING_VERSION = "2.0.0"`, recorded in every score result, versions the score rules apart from `RULESET_VERSION`, which stays `1.0.0`. Puzzles, dailies and campaign fingerprints are unchanged.
  - The breakdown gains a "Planlama" row: +20 with no undo, +10 with one, 0 with more. Each undo counts, and so does a reset that clears a started route; the reset confirmation press does not. The maximum becomes 170.
  - The count lives in the attempt and in the saved play session, so a reload cannot clear it. A session saved before 2.0.0 has no count and restores as 0; a malformed count makes the session untrusted.
  - Mastery compares the route score without the planning bonus (`routeScore`), so the same route earns the same mastery however it was found. Hints still cap mastery at 2/3 (D-016).
  - The briefing's mastery line tells the player about the bonus before they start.
  - Route-only callers (benchmarks, tests, code-built routes) score without undo, so the best route scores 170.
- **Alternatives:** An undo penalty of −5 per undo down to −20 (keeps the 150 maximum, but old best scores of 150 could then be matched only without undo); a move-count bonus (the time and transfer rows already score detours); bumping `RULESET_VERSION` (would change every generated puzzle).
- **Consequences:** Best scores recorded under scoring 1.0.0 (at most 150) stay as they are and can be beaten by a planned run. Daily share text shows the new total. A hint that suggests going back costs planning points if the player follows it.

## D-022 — Peron art direction for the game UI

- **Status:** Accepted
- **Date:** 2026-12-22
- **Context:** The game UI read as a dashboard: numbered menu cards, badges, chamfered buttons, plum panels and a dark petrol sea that made the map a backdrop. Yellow marked the player and also every option. Three concepts were drawn from real game data (`design/concepts/`): A Kent Atlası (printed atlas), B Masa Oyunu (board game with tickets and pegs) and C Peron (station wayfinding).
- **Decision:**
  - The game UI uses C, Peron, with B's ticket: punch holes for the transfer allowance and a mastery stamp on the result.
  - New tokens in `design/tokens.css`: paper, concourse, ink, sign blue, olive, terracotta, a printed map palette (pale sea, warm land) and new line colours. Overpass joins Atkinson for signs and numbers, through the existing font link.
  - Yellow is the player only: options on the map become sign blue, the destination terracotta.
  - Screens are recomposed, not reskinned: Planning is station sign, live ticket, departures board, itinerary; Briefing is a ticket; Results an arrival sign and stamped ticket; Campaign a line strip map per chapter; Journal a stamp page; Home a name sign and a departures board of modes.
  - The desktop panel grows from 372 to 400 px; the map camera padding follows.
  - The Körfez palette (D-014) stays for the logo, capsule art and diagrams. D-014's water colour no longer applies to the game map.
- **Alternatives:** A alone (most original, least game-like); B alone (most tactile, but its board frame shrinks the map and its 2×2 move tokens repeat cards); a reskin of the existing layout.
- **Consequences:** No engine, storage, scoring or rules change. Accessible names and test hooks are kept; one tutorial line changes from "sarı durağa" to "mavi durağa" because options are no longer yellow, and its test follows. The coarse coastline polygon and the overlapping Konak stops remain the largest visual limits.

## D-023 — OpenStreetMap coastline and interchange plates

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** D-022 left two visual limits. The coastline was about 25 hand-placed points inside a fixed box: shores were straight lines, coastal tram stops sat in the sea, and 20 far İZBAN and bus stops (Aliağa, Menemen, Cumaovası) lay outside the box, drawn on water. At Konak, Halkapınar, Fahrettin Altay and the other interchanges, each stop drew its own double ring and a dashed walk, so a hub of three or four stops read as a pile of overlapping circles.
- **Decision:**
  - The land and shoreline come from OpenStreetMap `natural=coastline`, downloaded once for the box that holds every stop and simplified to about 20 m by `scripts/build-coastline.py`. The result, `apps/web/src/data/izmirLand.json` (40 land polygons plus a shoreline feature, 245 KB, 71 KB gzipped), is committed; the build has no network step and no new dependency.
  - The shoreline is drawn from its own feature, so the clip box edges never show as a line.
  - Attribution "© OpenStreetMap" links to the OSM copyright page on the map and in "Hakkında ve Veri"; the land file stays under ODbL 1.0.
  - Every verified walking transfer is at most 300 m, so its stops are one station complex. Transfers are drawn as an interchange plate, a paper bar with an ink rim, instead of separate rings and dashed walks. Only the shortest links that join a hub's stops are drawn (a minimum spanning tree): Konak's four stops are three links, not a ring. A transfer to a stop whose mode is filtered off is not drawn, unless it is on the player's route or among the next choices.
- **Alternatives:** Natural Earth 10m land (public domain, but about 1 km accurate: the inner gulf and the piers stay rough); redrawing the shape by hand around the ferry piers; merging hub stops into one node (changes the graph, routing and scores).
- **Consequences:** No change to the dataset, graph, routing, scoring or storage. Coastal stops now sit on land; the Karşıyaka ferry pier sits at the water's edge. The JS bundle grows by about 70 KB gzipped. The map credit line is longer and wraps on narrow phones.
## D-024 — Soundtrack "Vapur"

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** The game had synthesized effects only. A calm background loop for route planning was asked for: warm, 85 BPM, about 120 s, seamless, no vocals or build-ups.
- **Decision:**
  - "Vapur" is composed note by note and synthesized in `design/audio/compose.py` (FM Rhodes, additive vibraphone, Karplus–Strong guitar, noise brushes and sea). No samples, recordings or AI audio models, so it is project-authored under the repository licence. It lasts exactly 120.000 s: 42 bars of 4/4 and one 2/4 bar.
  - The game ships it as `apps/web/public/audio/vapur.opus` (96 kb/s, 1.6 MB), with `vapur.m4a` (AAC, 1.9 MB) for browsers that cannot decode Ogg Opus. Both decode to exactly 5,292,000 samples. The WAV master is not committed; the script rebuilds it deterministically.
  - The sound engine fetches and decodes it on the first click or key press, never before, and only while sound is on. It loops the decoded buffer sample-exact, about 10 dB under the effects. Mute fades it out, and a hidden tab suspends the audio context.
  - The existing sound toggle covers effects and music; there is no separate music switch.
- **Alternatives:** A generative Web Audio score at runtime (no download, but more CPU and code on every device); an `<audio loop>` element (gaps at the loop point in several browsers); a separate music toggle (more UI for a single loop).
- **Consequences:** A player with sound on downloads 1.6 MB once, after their first action, so startup and Lighthouse are unchanged. Where only the AAC fallback decodes, the encoder's priming may shift the loop point by a few milliseconds.

## D-025 — İzmir'in Bir Günü: an optional story-journey mode

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** The game is under a feature freeze for the 0.9 beta. The proposal in `docs/roadmaps/IZMIR_BIR_GUN.md` adds a mode in which each journey belongs to a fictional person whose goal explains a routing rule. Its STORY-00 phase asks the maintainer to decide S-D01 to S-D10 before any code.
- **Decision:**
  - S-D01: the freeze is lifted for this one mode only. It is optional and additive, next to the existing four; it does not replace Free Journey. Campaign, Daily, Free Journey and Disruption keep their rules, seeds, fingerprints, unlocks and scoring. Nothing reaches players before STORY-08.
  - S-D02 to S-D10 take the proposal's recommended defaults: working name "İzmir'in Bir Günü"; reuse existing constraints, no new scoring; fictional time of day, no real clock; valid stories count toward journal totals only, never daily or campaign credit; an adult fictional cast; the same seed on retry, a fresh one on "Yeni hikâye", bounded recent history, no public share; an incompatible unfinished story is dropped openly while permanent records stay; original local SVG portraits, no runtime AI or remote services; a human playtest before any stable or "more fun" claim.
  - The cast appears only in this mode.
  - Art direction (the rest of S-D02): the travel pass (sketch B in `design/story-concepts/`): a printed pass with a small portrait photo beside the name and story, the trip drawn as stops on a line, an olive band and one "BULUŞTU" stamp on a valid result. It keeps the map visible and reuses the Peron ticket language (D-022). Portraits stay small, flat original SVG parts; STORY-02 draws them for the pass photo, not for a large page.
- **Alternatives:** Keep the freeze and park the proposal; for the art, a large-portrait traveller page (sketch A) or editorial hand-drawn portraits; design only, with implementation waiting for a later yes; fold stories into Free Journey (rejected: it would change Free Journey's seeds and pacing).
- **Consequences:** STORY-01 (pure character model) can start. Every later phase must keep the golden fingerprints and versions in `docs/roadmaps/IZMIR_BIR_GUN_BASELINE.md` unchanged, and record any new rule or version as its own decision.

## D-026 — Story characters: a pure, seeded model in `src/characters/`

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** STORY-01 of İzmir'in Bir Günü (D-025) needs a fictional traveller per seed, reproducible across reloads and releases, with nothing about the person inferred from how they look.
- **Decision:**
  - A new domain module, `src/characters/`, browser-free under the existing lint boundary. It reuses `createSeededRng` and `hashSeed` from `src/challenges/prng.ts`.
  - Two catalogs, each with its own version: persona (given names, adult age bands, occupations, travel contexts, interests, dispositions, route preferences) and appearance (portrait part ids and swatches for STORY-02). The generator has a third version. Pools are sorted by id before sampling, so catalog order is not part of the contract.
  - Three named random streams per seed: name, persona and appearance. Adding an entry to one catalog changes nothing drawn from the others, and a statistical test keeps persona and appearance independent (Cramér's V below 0.15 on every pair checked).
  - Compatibility rules are plausibility only: an occupation's age bands, a travel context's occupation kinds, one accessory per group, mutual layering exclusions such as a headscarf and earrings. No rule links a persona field to an appearance part. Given names are ones in common use for any gender.
  - Route preferences are `soft` (fewer transfers, faster: they map to the existing mastery tradeoff) or `narrative` (they only colour the story and never become a rule).
  - `make character-sample` reports validity, variety and coverage for 1,000 seeds; the report is saved as `docs/roadmaps/story-01-character-sample.json`.
- **Alternatives:** One stream for the whole character (a new hair style would reshuffle every person); inferring a portrait from the persona (rejected: it is the stereotyping the proposal rules out); a third-party avatar library (a runtime dependency, and not original art).
- **Consequences:** The golden output for version 1.0.0 is pinned in `tests/story-characters.test.ts`. Changing a catalog or the sampling means bumping its version, not re-pinning. No UI, story copy or puzzle code uses the module yet.

## D-027 — Story portraits: original layered SVG drawn in code

- **Status:** Accepted, pending the maintainer's review of the sampled portraits (STORY-02 exit)
- **Date:** 2026-12-23
- **Context:** STORY-02 needs a face for every story character (D-026) in the travel pass's photo frame, 84–112 px wide (D-025). The proposal rules out remote avatars, runtime image generation, unsafe markup and shipping every combination as images.
- **Decision:**
  - The renderer lives in `apps/web/src/portrait/`. `buildPortrait(appearance, expression)` returns a plain tree of SVG elements; `<Portrait>` hands it to React element by element. No markup strings, `innerHTML`, `href` or external references; a test allows only six tags and a fixed attribute list.
  - A 120 × 136 bust with fixed anchors (eye line, crown, chin per face shape) and a fixed back-to-front layer order: back hair, body, neck, neckline, ears, headscarf drape, face, eyes, brows, nose, mouth, front hair or headscarf band, earrings, glasses, cap or beanie, headphones. Flat fills, no outlines on skin, one darker shade per colour for detail.
  - Every part in appearance catalog 1.0.0 is drawn: 5 faces, 7 skin tones, 10 hair styles, 6 hair colours, 5 eye shapes, 5 eye colours, 5 brows, 4 mouths, 8 outfits, 6 outfit colours, 7 accessories. Headwear takes an outfit colour two steps along the palette so it never matches the outfit.
  - Four expressions (positive, thoughtful, concerned, relieved) change only the eyes, brows and mouth. STORY-05 chooses one from the journey's real outcome, never from who the person is.
  - An appearance with an id the renderer has no drawing for gets a neutral grey silhouette, not a half-drawn face. The portrait is decorative by default (`aria-hidden`), because the name is always written next to it; a `label` prop gives it a text alternative where it stands alone.
  - A dev-only gallery (`apps/web/gallery.html`, served by `npm run dev`) shows deterministic batches of 120 characters and pairwise grids for the risky layers: hair × headwear, hair × glasses and ear accessories, headwear × glasses and ear accessories, face × hair, skin tone × hair colour, and sizes on light and dark surfaces. The production build has one entry and ships none of it.
- **Alternatives:** Hand-drawn SVG files per part (more expressive, but needs an illustrator and an asset pipeline); an avatar library (a dependency, and not original art); PNG sprites (heavier, and fixed to one size).
- **Consequences:** Facial hair is not drawn: catalog 1.0.0 has no facial-hair part, and adding one changes every generated character, so it needs a catalog version bump of its own. The renderer costs 11.9 KB minified (4.4 KB gzipped) and the character module 16.8 KB (5.6 KB gzipped) once STORY-04 imports them; today nothing in the game does, and the production bundle is unchanged. Output is pinned by a fingerprint over 200 characters and four expressions.

## D-028 — Story catalog: structured premises and checked Turkish templates

- **Status:** Accepted, pending the maintainer's Turkish proofreading (STORY-03 exit); the allowed-modes family and `freshPremise` are superseded by D-029
- **Date:** 2026-12-23
- **Context:** STORY-03 needs short İzmir stories that explain a puzzle rule in natural Turkish, are reproducible from a seed, and never claim something the game does not check (D-025, spec "Copy rules").
- **Decision:**
  - A new pure module, `src/stories/`. A story is a premise (`StoryPlan`: situation, time of day, rule family, reason) plus a trip (`StoryTrip`: start, destination, objective with its parameters). The text is written from those fields; no rule is ever read back from text.
  - Six rule families, each tied to what the engine has: visit a stop, closed stop, transfer limit and allowed modes are hard and name their constraint and validator error code; fewer transfers and faster are soft, named as "zorunlu değil", and told only about a person whose own preference it is.
  - Catalog 1.0.0: 10 archetypes, 20 situations, 4 times of day, 21 reasons. A brief is one situation sentence and one reason sentence. Compatibility covers context, occupation kind, interest, preference and destination mode (sea air needs a ferry pier; a pier never meets a rule that bans the ferry).
  - Turkish cases are added in code by vowel harmony, only to a reviewed list of 29 district names. Every other stop is written as a stop ("Stadyum metro istasyonunda"), because many are named after schools, hospitals and people, and "Semra Aksu'ya uğrayacak" would read as visiting a person. Rules always name the exact stop with its mode.
  - The outcome sentence follows the validator's result: arrived, the story's own rule broken, or invalid for another reason. Transfers and minutes in it come from the played route; a route with a walk that has no timing data never states minutes.
  - A content linter (`validateStoryCatalog`) checks references, slots, length, one sentence per template, rule mapping, and forbidden claims: lateness, clock times, fares, access, crowding, route hints, institutions. It runs in the tests.
  - `writeStory` throws when a trip does not match its story, so a different rule is never shown quietly. Overlong text uses plain fallback copy that still states the rule.
  - `freshPremise` steps past recently seen situation and rule pairs in at most eight tries; the chosen seed alone reproduces the story.
- **Alternatives:** Free text from a language model (rejected: unchecked claims, not reproducible, a runtime service); a suffix on every stop name (misreads people and institutions); showing soft preferences for anyone (contradicts the person).
- **Consequences:** The premises for 200 seeds are pinned; changing the catalog's choices means bumping its version. Soft preferences make up about 11% of stories, because half the personas have none. Bus stops can share a name and mode in both directions, so STORY-04 must not build a rule on one the player cannot tell apart. No game code uses the module yet.

## D-029 — Story journeys: solver-checked trips, and no allowed-modes stories

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** STORY-04 has to give each story a real trip on the network, where the rule it tells is the rule the game checks, and the player has something to decide.
- **Decision:**
  - `buildJourney(graph, seed)` in `src/stories/journey.ts` draws the traveller and premise from the seed, then tries up to 120 start and destination pairs from its own random stream. `objectiveConstraints` turns the objective into engine constraints; soft preferences add none. The existing solver (`assemblePuzzle`), validator and move model do the rest. No rule was added.
  - A trip is accepted only if the hard rule matters (the fastest route breaks it), the route with the rule is at most 2.5 times as long as the fastest one, there are at least two choice points, and at least one of them has two options that can still finish. For a soft preference there must be a slower route with fewer transfers.
  - A rule never names a stop that shares its name and mode with another, or that sounds like the start or destination.
  - When no trip fits, the journey is null with the rejection reasons. The rule is never swapped. `nextJourney` then moves to another seed, which is another person and story, and also skips a recent premise or a recent pair of stops. It replaces `freshPremise`.
  - **The allowed-modes family is removed** (story catalog 1.1.0). An exhaustive check of every stop pair, for each of the three mode sets in the catalog, found none where the banned mode is on the fastest route and the trip is still possible without it. In a sample of one in seven of the remaining pairs, a banned mode was never on a non-dominated route among the solver's best four either. The story would state a rule that changes nothing.
  - `ChallengeMode` gains `"story"`. A journey records the version of everything it is built from, including the new `journeyGeneratorVersion`.
- **Alternatives:** Keeping allowed modes and accepting a rule that never matters (dishonest); falling back to a plain trip as `generatePuzzle` does (a silent mismatch); accepting any two open options as a choice (in 482 of 993 transfer-limit trips, no choice point had two options that could finish).
- **Consequences:**
  - The [benchmark](roadmaps/story-04-benchmark.md) covers 1,000 fixed and 1,000 unseen seeds per family: every journey is valid, matches its rule and has a real choice. Two transfer-limit premises in each 1,000 find no trip.
  - In the mix players get, 95 to 96% of 1,000 journeys are distinct. Per family it is about 98% for closed stops and visits, 79 to 83% for the soft preferences and 69% for transfer limits, because few stop pairs have such a tradeoff. That is a limit of this network.
  - Most journeys are rated hard: a closed stop or a visit weighs heavily in the existing heuristic. The label is left as it is until people have played them.
  - Trips are longer than other modes: about 28 to 50 minutes on average. Playtests should check this.
  - Generation time is measured on a desktop only. A phone measurement is still needed before the budget is accepted.
  - Existing puzzles, pins and fingerprints are unchanged. No game screen uses journeys yet.

## D-030 — Story screens: built, previewed at an address, not public yet

- **Status:** Accepted; public release waits for the maintainer's approval of the screens
- **Date:** 2026-12-23
- **Context:** STORY-05 puts İzmir'in Bir Günü into the game. Its exit asks the maintainer to approve the screens before players see them.
- **Decision:**
  - The mode is hidden unless the address carries `?hikaye`. `STORY_MODE_PUBLIC` in `apps/web/src/game/story.ts` is the one switch that opens it to everyone.
  - A `story` task is a seed plus the versions of everything the journey was built from. The seed is random; the journey is built once per seed and kept, so rerenders, undo, reset and retry never redraw it. "Yeni hikâye" and "Başka hikâye" avoid the premises and stop pairs of the last six journeys, in memory only.
  - A reload restores the story like any other route. If any version differs, the unfinished story is dropped. Telling the player about it is STORY-06.
  - The pass replaces the ticket on the brief and the arrival sign on the result, inside the existing panel, so the map keeps its size. Score, mastery and breakdown stay below it, unchanged.
  - A stop to visit gets a terracotta ring and label on the map until the route has been there. Since the required-stop fix, every mode marks a required stop this way.
  - The stamp says BULUŞTU only when the story is about meeting someone, and VARDI otherwise. D-025 named only BULUŞTU, which would be false for someone collecting a watch.
  - Difficulty is not offered, because journeys are not built to a requested tier.
  - Finished stories record nothing until STORY-06 settles the journal rules (S-D05).
- **Alternatives:** A build-time flag (the deployed site could not be reviewed); a pass floating over the map's corner as sketched (it would cover the trip on small windows and need a second layout).
- **Consequences:** The app's JavaScript grows from 487 KB to about 507 KB gzipped against the STORY-00 baseline, whether or not the mode is on. Generation time on a phone is still unmeasured (D-029).

## D-031 — Story progress, saved stories and versions

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** STORY-06 settles what a finished story earns and what happens to an unfinished one across a reload or an update. It completes S-D05 and S-D07 (D-025) and replaces the "records nothing" and "in memory only" parts of D-030.
- **Decision:**
  - A valid story counts exactly like Free Journey and Disruption (D-018): journal totals, stops, modes and achievements. A closed-stop story also counts as a disruption. Campaign levels, unlocks, daily history and the streak never change, and there is no story achievement. A route that breaks the story's rule counts for nothing. Playing the same story again counts again, as replaying any other task does.
  - The saved session holds the seed, the moves, hints, undos and an identity string: every version the journey was built from plus a hash of the person, portrait parts, wording, trip and rule. The hash catches a change released without its version bump. Portraits are never stored; the seed rebuilds them.
  - If the identity or the moves do not match, the story is not resumed. The home screen says it was lost and offers a new one. Only stories say so; other tasks can be started again as they were.
  - The last six journeys' premises and stop pairs (12 short keys) are kept in `localStorage` under `hatti-bul-izmir:recent-stories`, so a new visit does not repeat them. The oldest falls off, unreadable content counts as no history, and without storage the list lives in memory.
  - The progress schema stays at version 2 and its keys are untouched, so no migration is needed.
- **Alternatives:** Store the whole journey in the session (an old story could then finish against a new network and be scored by rules it was not built for); keep old catalogs to rebuild old stories (cost without a player who needs it: sessions last one tab); a per-story history or best score (no story is meant to be collected yet).
- **Consequences:** Any change to a catalog, the wording, the dataset or the scoring ends unfinished stories in open tabs once, with a notice. `tests/fixtures/stories/replay.json` pins one story; a change that alters it must bump the version of the part that changed and record it again.

## D-032 — Story repetition, and how the mode is validated

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** STORY-07 asks whether stories make a journey more engaging than the same journey without one. Only people can answer that. Before asking them, the generated content was measured the way players meet it.
- **Findings:** In sessions of six stories, 15% of the later stories reused a name and 20% reused the same reason sentence, although the premise and the stops never repeated. One trip in 1,500 started and ended at two stops with the same name. Families, settings and times of day are mixed: no setting is above 15% of stories. Three trips in four are hard, and each soft preference is only 6–7% of stories.
- **Decision:**
  - A new story also avoids the names and reasons of the last six. `journeyKeys` gives four keys per journey, so the recent list holds 24. This replaces the 12 of D-031; old lists are still read.
  - A trip never starts and ends at stops with the same spoken name. Journey generator 1.1.0.
  - No situation, reason or sentence was removed or added, and the difficulty mix is unchanged. Nothing measured says which would be better; the playtest asks.
  - The comparison is within each tester: four journeys, two as a story and two plain, rotated over four groups. `?hikaye&yolculuk=<seed>` opens one journey and `&sade` tells it without the person. Both work only within the preview and use the same trip, rule and score.
  - `make story-corpus` writes the balanced corpus and session links. A test fails when they no longer match the build.
  - The protocol fixes in advance what counts as continue, revise or hold. AI playtests may find defects, never show enjoyment.
- **Alternatives:** The same puzzle twice per tester (the second time is solved from memory); Free Journey as the control (other trips and rules, so the story is not the only difference); rebalancing difficulty now (a guess).
- **Consequences:** Unfinished stories from journey generator 1.0.0 are dropped once, with the notice from D-031. STORY-07 stays open until the sessions are held and their result is recorded. STORY-08 does not start before that.

## D-033 — Preparing the story release before the playtest

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** D-032 held STORY-08 back until the playtest result is recorded. No session has been held. Most of STORY-08 is testing, measuring and writing that does not depend on that result.
- **Decision:**
  - STORY-08's preparation is done now and the mode stays hidden behind `?hikaye`. This replaces the last sentence of D-032 for preparation only. Opening the mode still needs the recorded playtest result and the maintainer's approval of the screens, portraits and Turkish text.
  - The story code stays in the main bundle. It costs 18.5 KB gzipped and about 92 ms of first paint on an emulated slow phone; loading it on demand would trade that for a wait at the first tap.
  - The game says that the people are fictional, on the menu line and in "Hakkında ve Veri".
  - The deployment smoke test checks on the live site that the mode is not offered and that the preview works.
- **Alternatives:** Open the mode now as a beta and test later (the maintainer chose not to); wait with everything (the measurements and the missing fiction notice would have surfaced only at release time).
- **Consequences:** Opening is one constant, two tests and the prepared texts, listed in `docs/roadmaps/story-08-release.md`. A change to the mode before then needs its checks run again.

## D-034 — İzmir'in Bir Günü opens as a beta before the playtest

- **Status:** Accepted
- **Date:** 2026-12-24
- **Context:** The mode is built, tested and prepared (D-033). Its release waited for a playtest with 12–20 people and for the maintainer's review of the screens, portraits and Turkish text. No session has been held.
- **Decision:**
  - The maintainer decided to open the mode to every player now. This replaces the gates of D-032 and D-033 for opening the mode only.
  - Its row on the home screen is marked "Beta" and says that the travellers are fictional.
  - The playtest is deferred, not dropped. STORY-07 stays open, its results sheet stays empty, and nothing may claim that players enjoy the mode. The STORY-X expansions still wait for its result.
  - No review of the portraits or proofreading of the Turkish text is recorded. Corrections are made as they are reported.
  - Playtest links still need `hikaye` in the address, so `yolculuk` and `sade` alone change nothing for other players.
- **Alternatives:** Playtest first (the recommendation in D-033); open without a beta mark (would present an untested mode as finished).
- **Consequences:** Testers may already know the mode, so the protocol asks for it. Setting `STORY_MODE_PUBLIC` back to `false` closes the mode without touching saved progress.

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
