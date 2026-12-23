# İzmir'in Bir Günü — Procedural People & Story Journeys Roadmap

**Project:** HATTI BUL: İzmir  
**Working Turkish mode name:** İzmir'in Bir Günü (subject to playtesting)  
**Status:** Direction and art direction accepted (D-025); STORY-00 and STORY-01 done (D-026); STORY-02 portraits built, awaiting the maintainer's review (D-027); STORY-03 stories built, awaiting Turkish proofreading (D-028); STORY-04 journeys built, phone timing still to be measured (D-029); STORY-05 screens built, awaiting approval (D-030); STORY-06 progress and saves built (D-031); STORY-07 prepared, no human session held yet (D-032); STORY-08 release prepared, mode still hidden (D-033).  
**Suggested repository location:** `docs/roadmaps/IZMIR_BIR_GUN.md`  
**Delivery strategy:** Incremental, gated milestones; one independently reviewable PR per slice where practical.  
**Owner:** Maintainer.  
**Scope:** A new optional, character-driven single-player journey mode. Moving vehicle sprites and real-time vehicle simulation are explicitly deferred.

> The aim is not to generate attractive avatars on top of arbitrary routes. Each journey should make the player feel responsible for a fictional person's small, plausible goal in İzmir. The person's situation should explain an actual route-planning decision.
>
> Add a short link from the canonical root ROADMAP.md and the docs index, preserving all existing milestones. Use STORY-xx identifiers below until the maintainer assigns a numeric milestone; do not overwrite or renumber existing decisions.

## 1. Product hypothesis and scope

### 1.1 Why this mode exists

Current gameplay has strong deterministic graph routing, constrained puzzle generation, a campaign, daily task, free journeys, mastery and local progression. A start and destination alone do not give many players a reason to care about a journey. This mode gives each generated puzzle an original fictional traveler, a situation, a goal, and an outcome. It should improve emotional connection, diversity, comprehension of constraints and voluntary replay — not just add more content.

Example: a person traveling to an evening meeting might want to stop at a bakery near a verified intermediate station, while a tired commuter prefers fewer transfers. The first story explains a waypoint constraint. The second explains a transfer target. Both must be supported by the actual graph and independently validated.

### 1.2 Player-facing promise

- Every new journey presents a fictional person with a distinctive original portrait, a short Turkish story, an origin, a destination and a credible objective.
- The player can understand why the route matters before selecting their first move.
- The puzzle is always solvable under its hard constraints and has meaningful choices.
- After the journey, the person reacts to the actual outcome without pretending that a real-world event occurred.
- The experience is playable on desktop and phones and needs no sign-in, remote AI or network API.
- Restart/resume preserves the same character, story and puzzle. "Yeni hikâye" creates a different journey, not a silent reroll of the current one.

### 1.3 Out of scope until explicitly approved

- Moving vehicle animation, drive/stop controls, live locations, traffic simulation.
- Changing existing Daily, Campaign, Free Journey or Disruption rules, seeds, fingerprints, unlocks or scoring.
- Accounts, cloud saves, multiplayer, leaderboards, backend, live LLM/image calls or runtime AI dependencies.
- Real person likenesses, actual personal records, named employers/family members or exact residential addresses.
- Real timetable/world-clock promises: time of day is fictional scenario context; estimated journey minutes are based on the versioned game graph, not guaranteed real travel.
- Forced real-time countdowns, timing-based failure, monetization, gacha, character cosmetics progression.
- A full social simulation, open dialogue, branching novel, romance simulator or city-wide persistent NPC world in the MVP.
- Exhaustive ESHOT ingestion or new cities as prerequisites. Do not fabricate geographic feasibility.

### 1.4 Product principles

1. Gameplay first: story motivations map to testable objectives, not decorative prose.
2. Random does not mean arbitrary: use weighted compatible combinations and bounded selection.
3. Persona appearance and personality are independently sampled. Never infer job, ability, socioeconomic status, morality or preferences from skin tone, face shape, gender presentation or other appearance.
4. Content feels local without stereotyping residents or inventing exact venue/station data.
5. Respect existing design direction and feature freeze. A new mode is a scope change requiring a maintainer decision before implementation.
6. Keep the existing domain/browser boundary; no new runtime dependencies without a demonstrated need and decision.
7. Start small and expand only after human playtesting. No theoretical avatar count or AI rating can substitute for observed variety and fun.

## 2. Intended player experience

| Step | Screen / main action | Intent |
|---|---|---|
| 1 | Home → İzmir'in Bir Günü | Optional mode, not a replacement for existing modes |
| 2 | Character brief | Portrait, name, one or two short story lines, origin/destination and objective |
| 3 | Başla | Commit to the generated journey |
| 4 | Planning | Existing map and decision-first moves; concise objective and current progress |
| 5 | Destination / result | Existing score, mastery and validation, plus a contextual outcome |
| 6 | Yeni hikâye | Generate a fresh compatible traveler and journey |
| 7 | Ana menü / pause | Existing navigation semantics and explicit abandon/restore behavior |

Design for a five-second scan of the brief. Show relevant constraints as text and progress, not as decoration. The portrait is a story entry point, not a persistent obstruction over the map. A compact reminder or collapsed story is sufficient during planning. Story should remain comprehensible with portraits and sound disabled.

### 2.1 Illustrative scenarios (not actual pinned content)

| Archetype / situation | Narrative | Hard constraint or soft preference | Result concept |
|---|---|---|---|
| Commuter, morning | Wants to reach work before a fictional meeting | Minimize estimated ride time or feasible estimated time budget | On-time / valid but less efficient |
| University student | Needs to get to a class | Time target plus verified route choices | Reached class |
| Student after class | Meeting a friend | Verified waypoint | Met friend and reached destination |
| Tired worker, evening | Wants a straightforward ride home | Transfer cap or fewer-transfer mastery preference | Comfortable journey |
| Visitor | Wants to experience ferry travel | A verified route that includes ferry, only if supported by solver | Enjoyed the crossing |
| Shopper | Needs one errand on the way | Required intermediate stop | Errand completed |
| Evening meeting | Traveling to meet a loved one or friend | Time or transfer preference | Reached rendezvous |
| Weekend explorer | Exploring a district | Route diversity / optional travel preference, not a fabricated landmark visit | Discovered part of the city |
| Disrupted commuter | The usual stop is closed in this fictional scenario | Existing forbidden stop constraint | Found an alternative |
| New resident | Wants fewer changes to avoid complexity | Transfer limit | Simple route found |

Do not hardcode real origin/destination pairs from these examples. Select them from the active graph and reviewed regional/context catalog. If the graph cannot support a premise, reject that candidate rather than invent an edge or location.

## 3. Architecture & technical contracts

### 3.1 Existing integration points to inspect before implementation

- Root `src/challenges/` and `src/routing/`: generator, constrained solver, validator, scoring and decision-first ride model.
- Root `src/campaign/`: pinned puzzles, daily, mastery, achievements and versioned progress records.
- `apps/web/src/domain.ts`: runtime domain facade; preserve its import boundary.
- `apps/web/src/game/`: task union, reducer, selectors, puzzle resolution, session restore.
- `apps/web/src/screens/`, `dialogs/`, `hooks/`, `map/` and `persistence/`: UI and browser adapters.
- `design/tokens.css` and design documents: typography, accessible contrast, motion and current visual direction.
- `docs/DECISIONS.md`, canonical ROADMAP.md, test strategy, beta protocol, license audit and changelog.

These are reference paths from the current architecture; inspect the actual latest tree before adding files. Adapt to existing conventions rather than creating a parallel frontend framework.

### 3.2 Proposed logical layers (illustrative)

```text
src/
  characters/
    types.ts
    appearance.ts
    persona.ts
    catalog.ts
    generate.ts
    validate.ts
    index.ts
  stories/
    types.ts
    catalog.ts
    compatibility.ts
    objectives.ts
    generate.ts
    validate.ts
    outcomes.ts
    index.ts
  challenges/               # existing solver, validation and scoring reused
  campaign/                 # existing progress contracts, only additive changes if approved

apps/web/src/
  domain.ts                 # expose public story contracts if accepted
  game/                     # add story Task + selectors, no DOM
  screens/                  # mode entry and story presentation within existing screens
  components/               # character portrait and story brief
  assets/characters/        # original layered SVG components or approved static assets
  styles/                   # existing feature-based style organization
  persistence/              # existing storage adapters
tests/
  story-*.test.ts
  character-*.test.ts
apps/web/e2e/
  stories.spec.ts
```

The portrait renderer belongs to UI. Typed appearance data belongs to a pure module. Story and puzzle generation must be browser-independent. Keep UI copy separate from mechanical identifiers; avoid exposing raw IDs. No direct import of React, MapLibre, browser globals or network clients from pure modules. Preserve lint boundaries and existing public entry points.

### 3.3 Proposed versioned data model

The following is conceptual, not a prescribed replacement of existing types. Reuse the repository's actual Challenge, DifficultyTier, TransitMode, constraints and score types.

```ts
type StoryIdentity = {
  storyId: string;
  seed: string;
  storyGeneratorVersion: string;
  characterGeneratorVersion: string;
  storyCatalogVersion: string;
  appearanceCatalogVersion: string;
  datasetVersion: string;
  challengeGeneratorVersion: string;
  rulesetVersion: string;
  scoringVersion: string;
};

type Appearance = {
  faceId: string;
  skinToneId: string;
  hairId: string;
  hairColorId: string;
  eyesId: string;
  eyeColorId: string;
  browsId: string;
  mouthId: string;
  outfitId: string;
  accessoryIds: readonly string[];
  // Optional later: build, facial hair, headwear, mobility aid etc.
};

type Persona = {
  personId: string;
  displayName: string;
  ageBand: string;
  occupationId: string;
  dispositions: readonly string[];
  preferences: readonly string[];
  appearance: Appearance;
};

type StoryJourney = {
  identity: StoryIdentity;
  persona: Persona;
  templateId: string;
  timeOfDay: string;
  contextId: string;
  originStopId: string;
  destinationStopId: string;
  objective: StoryObjective; // maps directly to supported game constraints/preferences
  challenge: Challenge;
  copy: {
    brief: string;
    objectiveLabel: string;
    outcomeKey: string;
  };
};
```

Store structured fields rather than freeform narrative as the source of truth. Prefer template ID + typed slots for copy reconstruction and testability. Avoid trying to derive puzzle rules from text. Store a frozen journey definition or a version-compatible identity plus validated reconstructable fields for resume. A role or appearance change cannot silently change an already started puzzle.

### 3.4 Seed architecture

- Use the existing seeded PRNG convention or a compatible isolated generator. Never use Math.random inside deterministic domain functions.
- A new unseeded journey gets a random seed from a browser adapter (e.g. crypto-backed entropy); tests pass a fixed seed. Same seed + supported versions + dataset yields the same journey.
- Derive independent named random streams for appearance, persona, story, route candidate selection, and copy/outcome variation. Changes to the appearance catalog must not reshuffle puzzle mechanics.
- Stable sort catalogs by immutable IDs before sampling, unless explicit stable ordering is part of the versioned contract.
- Bounded attempts, deterministic candidate ordering, finite fallback stages, no unbounded recursion or global unbounded cache. Log rejection reasons in benchmark output, not player UI.
- If no compatible journey can be made, provide an honest recoverable failure or generate a known compatible story using the same contract; never quietly drop the advertised constraint or change the chosen difficulty.
- Define identity for semantic duplicate detection separately from character visuals. A new hairstyle does not make the same route/story mechanically new.

### 3.5 Objective contracts and limits

| Objective | MVP implementation | Future decision |
|---|---|---|
| Reach destination | Existing route validation | None |
| Few transfers | Existing transfer cap / mastery preference | Tune preference wording |
| Visit a waypoint | Existing requiredStopIds | Multiple errands and ordered visits if actually supported |
| Avoid closed stop | Existing forbiddenStopIds | Richer disruption scenarios |
| Prefer faster travel | Existing cost / Pareto results | Hard minute budgets only with solver-supported validation |
| Use specific transport mode | Only if actual solver/validator supports required usage | Add versioned requiredMode semantics if justified |
| Avoid mode / walking | Existing permitted modes only where supported | Walking distance or accessibility-aware routing requires trustworthy data |
| Deadline or last departure | Fictional objective based on estimated graph cost only, if supported and disclosed | Real schedules/time-dependent solver separately |
| Comfort / accessibility | Soft narrative only unless credible, independently modeled data exists | Verified accessibility data |

Hard constraints must be visible before play and validated by the same mechanism that scores the route; soft preferences must be labeled as such. Do not market a preference as a failure condition. Mastery, scoring and existing Pareto semantics remain unchanged unless a separate decision introduces a new scoring version.

## 4. Incremental delivery plan

**Implementation IDs below are intentionally independent of repository milestone numbers.** Each checklist is a proposal; a checked item in the future must have evidence, not only code. Effort uses S (small), M (medium), L (large); not dates or promises.

### STORY-00 — Scope, design research & baseline (S–M)

**Goal:** validate the product direction before code or asset production.

- [x] Read current AGENTS.md, technical architecture, decisions, active roadmap, latest merged PRs, and playtest/beta findings.
- [x] Record a proposed decision covering optional mode, offline generation, no replacement of existing modes, no new scoring rules by default, deferred vehicle animation. (D-025)
- [x] Review feature-freeze status and obtain maintainer approval. (S-D01 accepted in D-025)
- [x] Write a compact product specification: target audience, player journey, Turkish naming, objective vocabulary, success/failure copy. ([IZMIR_BIR_GUN_SPEC.md](IZMIR_BIR_GUN_SPEC.md))
- [x] Baseline existing `make check`, `make e2e`, `make benchmark` and current build size. Record current versions and golden fingerprints before changes. ([IZMIR_BIR_GUN_BASELINE.md](IZMIR_BIR_GUN_BASELINE.md))
- [x] Sketch at least two distinct story brief and result compositions (desktop/mobile); make clear which elements are illustrative versus interactive. (`design/story-concepts/`)
- [x] Choose a visual direction with the maintainer: editorial hand-drawn, restrained portrait illustration, or graphic printed transit cards. Avoid generic AI avatars, stock icon collage, dashboards, decorative badges. (Graphic printed transit card: the travel pass, sketch B, D-025)
- [x] Decide whether the neutral "travelers" cast appears only in this mode or can later inform other modes; default to only this mode. (Only this mode, D-025)

**Exit:** maintainer signs off on mode concept, art direction, and scope; baseline recorded. No feature code required. Roadmap remains proposal until accepted.

### STORY-01 — Pure character model and deterministic generator (M)

**Goal:** generate a valid fictional persona and independent appearance data from a seed.

- [x] Define immutable Persona, Appearance, CharacterCatalog and version contracts. (`src/characters/types.ts`)
- [x] Build curated pools for Turkish given names, age bands (default adults), occupations, lifestyles/travel contexts, interests and route preferences. (`src/characters/catalog.ts`)
- [x] Use gender-neutral name selection where appropriate; avoid demographic inference and stereotype-driven compatibility. (names in common use for any gender; appearance drawn independently, tested)
- [x] Specify legitimate compatibility rules (e.g. school role matches age band; reasonable clothing layering) separate from assumptions about demographic groups. (`src/characters/catalog.ts`, `validate.ts`)
- [x] Create a versioned initial catalog. Use ID-based keys, no inline random Turkish strings in rendering logic. (persona and appearance catalogs 1.0.0)
- [x] Generate distinct personId, name, person context, appearance parameters and stable display copy. (`generateCharacter`, `describePersona`)
- [x] Ensure independent PRNG substreams. Add deterministic seed golden fixtures; ensure stable serialization. (name, persona and appearance streams; goldens in `tests/story-characters.test.ts`)
- [x] Validate each catalog: absent references, incompatible combinations, unsupported palette/part IDs, empty pools and duplicate IDs. (`validatePersonaCatalog`, `validateAppearanceCatalog`, `validateCharacter`)
- [x] Add a CLI or developer-only test fixture for sampling 100/1,000 personas. No public debug mode necessary. (`make character-sample`; report in [story-01-character-sample.json](story-01-character-sample.json))

**Exit:** 1,000-seed sample has no invalid combinations or exceptions; same seed gives same output; appearance changes in a deliberate isolated fixture do not change story-related randomness. Coverage and distribution report saved. No UI coupling.

**Met (2026-12-23):** 1,000 seeds, 0 invalid, 1,000 distinct people and portraits, every catalog entry drawn; goldens pinned; catalog isolation and persona–appearance independence tested; no app code imports the module.

### STORY-02 — Original layered portrait toolkit (L)

**Goal:** a cohesive and sufficiently varied visual cast with a lightweight runtime renderer.

- [x] Define neutral base proportions, anchors, coordinate viewBox, silhouette, palette, stroke/fill rules and lighting. Use consistent art direction. (120 × 136 bust, D-027)
- [ ] Draw the asset matrix with compatible layers: back hair, shoulders/clothing, neck, ears, face, eyes/brows, nose, mouth, front hair, facial hair, accessories, optional headwear. (All drawn except facial hair, which catalog 1.0.0 does not have; D-027)
- [x] Make occlusion explicit with anchor metadata and z-order; avoid eyes/pieces floating, hair covering glasses unexpectedly, mismatched necks and garments, clipping and inconsistent scaling. (fixed layer order, tested over 1,000 characters)
- [x] Build an original MVP asset set: target 4–6 face shapes, 8–12 hairstyles, 5–8 skin tones, 5–6 hair colors, 4–6 eye/brow styles, 4 expressions/mouths, 6–10 outfits, 4–6 optional accessories. Targets are not combination promises; fewer coherent assets beat more mismatched assets.
- [x] Include normal positive, thoughtful, concerned and relieved expressions. Expressions change with actual outcome, not stereotyped character attributes. (only eyes, brows and mouth change; tested)
- [x] Render reproducibly from an Appearance ID tuple, using trusted local SVG paths/components only. No unsafe markup injection, remote avatars, or runtime image generation. (`buildPortrait`; tag and attribute allow-list tested)
- [x] Define a neutral fallback portrait for invalid asset IDs or failed load. Keep essential name and objective in text. (`fallbackPortrait`; portrait is decorative beside the written name)
- [x] Create a dev-only portrait gallery with deterministic batches of at least 100 visually varied combinations and pairwise coverage for risky overlapping layers. (`apps/web/gallery.html`; review shots in `design/story-portraits/`)
- [ ] Review skin-tone representation, hair variety, headwear/accessory semantics, color contrast and framing. Document asset authorship/licenses in the existing audit. (Authorship recorded in `docs/LICENSE_AUDIT.md`; the review is the maintainer's)
- [x] Check portraits at mobile size, high DPI, dark/light surfaces (if present), and cropping. Keep payload budget measured; avoid generating and shipping all combinations as PNGs. (84 and 112 px at 2×, both surfaces; 4.4 KB gzipped)

**Exit:** maintainer approves art direction and sampled portraits; no severe clipping or invalid layer combinations in reviewed gallery; keyboard/screen reader behavior fits surrounding text; original assets traceable. No external dependency or network request for rendering.

### STORY-03 — Story catalog and Turkish narrative system (M–L)

**Goal:** produce believable İzmir stories with parameters, not unbounded freeform generation.

- [x] Define initial 8–12 archetypes, 12–20 situation templates, 4 time bands, and 4–6 objective families using only supported mechanics. (10, 20, 4 and 6; `src/stories/catalog.ts`)
- [x] Define compatible slots: reason, time band, origin context, destination context, social context, objective, obstacle and candidate outcome families. (`Situation` and `Reason`; `validateStory`)
- [x] Separate human-friendly Turkish wording from IDs; handle Turkish suffixes, proper names, casing and punctuation naturally. Prefer variable-safe sentence templates over brittle string concatenation. (`src/stories/turkish.ts`; every case form tested)
- [x] Curate variants with everyday İzmir flavor (commute, ferry trip, study, errands, visits, meeting friends); do not fabricate precise employers, schools, addresses, transit schedules or services. (linter)
- [x] Use graph-backed regional/stop classifications. If a city landmark is mentioned, ensure sufficiently verified relationship to the destination; otherwise use generic context. (a reviewed district list checked against the network; sea air only at ferry piers; every other stop is written as a stop)
- [x] Short brief: target one or two sentences about motivation; separately show unambiguous objective. Outcome target one sentence tied to actual result. (`writeStory`, `writeOutcome`)
- [x] Distinguish fiction from route data. Avoid claiming a physically late arrival unless supported by the scenario's clearly simulated time budget. (linter; closures are labelled "oyun kurgusu")
- [ ] Add content linter/validator for complete required slots, unsupported objective mappings, excessive text length and missing translations; review at least 50 generated briefs with human Turkish proofreading. (The linter is done; the [100-story sheet](story-03-proofreading.md) waits for the maintainer's proofreading)
- [x] Narrative diversity: reduce recent duplicate trip + premise combinations. Track template and objective family frequency, not just random name permutations. (`nextJourney`; frequencies in [story-03-story-sample.json](story-03-story-sample.json). Repeated trips are covered too, D-029)
- [x] Include safe fallback copy for each supported objective. Never disclose a solver's answer in a story or result preview. (`fallbackReason`)

**Exit:** 100 sampled stories readable in Turkish, consistent persona/time/context relationships, no unsupported claims or rule-copy contradictions in review. No LLM runtime.

### STORY-04 — Story-aware puzzle assembly and calibration (L)

**Goal:** produce valid, meaningful and deterministic journeys using the existing graph, solver and scoring.

- [x] Inventory actual solver and routing constraints; choose only those with matching validator support. (Allowed modes dropped: it never changes a route here, D-029) Any new rule is a separate decision, version and test plan.
- [x] Build a constraint builder that maps StoryObjective to the canonical constraint set and/or explicit soft preference.
- [x] Select candidate stop pairs and waypoints using graph reachability and verified context labels. Support both graph-first selection and story-first matching with bounded retries. (Built story-first: the premise is fixed, then the stops and the rule's stop or limit come from the graph)
- [x] Use the existing constrained solver and UI-compatible route reconstruction; count actual player choice points. Avoid assuming two open paths both lead to meaningful feasible outcomes.
- [x] Keep default minimum 2 choice points for generated story journeys, with any scripted tutorial exception explicitly labeled and excluded from normal pool.
- [x] Where practical, measure decision diversity: stop-distinct alternatives, viable non-dominated strategies, dead-end choices, repeated start-destination pairs and transfer complexity.
- [x] Hard constraints and soft preferences: no quiet fallback that returns a different objective than advertised. Solver-confirm hard time/required-mode objectives before they can enter the catalog.
- [ ] Tune difficulty with existing heuristic, honest labels and human tests. A fictional deadline alone must not imply an unsupported real-time clock. (Existing heuristic and labels kept; human tests are still to come)
- [x] Benchmark 1,000 fixed and 1,000 unseen seeds per supported objective family (or a documented sample budget initially); produce JSON + Markdown summaries. ([summary](story-04-benchmark.md), [data](story-04-benchmark.json))
- [x] Report solvability rate, rejection reasons, fallback rate, choice count distribution, feasible alternative strategy count, objective-match rate, unique semantic signatures, latency and corpus coverage.
- [x] Ensure bounded failure for isolated/changed graph data and duplicate saturation. Fail visibly or offer a new compatible task, without changing selected objective behind the scenes.
- [x] Record exact versions and preserve existing generated/pinned tasks and fingerprints.

**Exit:** acceptance corpus has 100% valid solvable generated journeys, 100% hard-objective agreement, 0 accepted zero-choice journeys, and no silent mismatch. Target 95%+ distinct semantic signatures in a 1,000-seed corpus if feasible; document network limits rather than gaming the metric. Provisional desktop generation p95 <50 ms excluding map/first load; measure on mobile and revise budget before acceptance. Existing benchmark stays within agreed tolerance.

**Status:** met on desktop. Open: the phone measurement, and the distinctness target holds for the mix of families but not inside the soft and transfer-limit families (D-029).

### STORY-05 — MVP UI and one complete playable loop (M–L)

**Goal:** one optional polished mode, from Home to a result and a new journey.

- [x] Add a concise Home entry; no competing onboarding messages or duplicate hero badges. Choose whether mode name is distinct from Free Journey with the maintainer; default additive.
- [x] Add `story` task identity to existing discriminated game types, reducer and selectors, maintaining invalid transition guards and single completion recording.
- [x] Resolve a journey only once for its immutable identity; do not regenerate on hover, animation, viewport change, back button or rerender.
- [x] Briefing: original portrait, name, short premise, real origin/destination, objective, one primary action; optional difficulty only if the chosen tier can be honored.
- [x] Planning: use existing map and interaction model. Present current objective progress at relevant decision points, not a permanent verbose narrative.
- [x] Results: actual success/failure, existing mastery/score semantics and brief character reaction. Show a valid vs invalid distinction; do not congratulate a failed hard requirement.
- [x] Add next-story, retry and home actions. Retry must reuse the existing story identity; next-story generates a new one. No unintentional reroll on undo/reset.
- [x] Use current audio/motion settings, reduced-motion support. Do not add vehicle motion, background music or audio work as part of this story MVP.
- [x] Ensure mode works with map fallback, portrait fallback, clipboard denied, unavailable storage; preserve offline-after-load behavior.
- [x] Verify 320/360/390 mobile widths, landscape/tablet, desktop and touch controls. Portrait must not shrink the map or next options to unusable size; keep 44 px targets and focus management.
- [x] Ensure decorative portraits are not announced redundantly; give meaningful alternative text only if the portrait communicates unique information. Story objective and result accessible as text; live announcements not duplicated.
- [x] Keep current CSS structure and design tokens; no rebuild of all screens.

**Exit:** first-time player selects mode, understands objective, plans, wins or fails correctly, retries or starts a new distinct journey. E2E covers desktop and touch including invalid/valid results, portrait/MapLibre failure path and route restore. Maintainer approves screenshots before public enablement.

**Status:** built (D-030), previewed with `?hikaye`. Open: the maintainer's approval of the [screenshots](../../design/story-ui/README.md), then the public switch. A portrait failure cannot be provoked in the browser because nothing is loaded; the fallback is covered by unit tests.

### STORY-06 — Persistence, identity & compatibility (M)

**Goal:** prevent story/portrait drift and progress corruption across reloads and releases.

- [x] Decide whether valid stories update generic journal totals and existing achievements; recommended yes, but record a decision. No impact on campaign unlocks or Daily streak/history. No new achievement required in MVP.
- [x] Keep active story identity, versions, validated task and moves, hints/undos and necessary portrait IDs in the existing session persistence abstraction. Do not store base64 or giant SVG files in Web Storage.
- [x] Restore safely on reload. Validate the dataset, puzzle fingerprint/identity, supported versions, catalogs and moves according to existing session rules. If incompatible, explain loss of unfinished journey and provide a fresh task. Never resume a different puzzle as if identical.
- [x] Ensure result commit idempotency and no double rewards from rapid clicks, strict mode, reload or repeated result screen rendering.
- [x] Preserve legacy progress keys and all existing saves. If expanding schema, write explicit migration, validate corrupted data, preserve unrelated records, and exercise old fixture loads.
- [x] Consider minimal bounded recent-story history (IDs/signatures), not a catalog of every generated portrait. Define maximum count/size and deletion behavior. Random generation must still work without storage.
- [x] Version catalogs and portrait parts. Avoid deleting identifiers needed by supported saves without safe fallback.
- [x] Add a deterministic replay fixture that compares journey identity, appearance, story copy, constraints and moves across reload.
- [x] Document version policies for story generator/copy vs challenge generator, dataset, ruleset, scoring, campaign and storage. Do not change unrelated version IDs.

**Exit:** existing saved users retain progress; story attempt safely restores with identical identity; old, malformed and incompatible saves handled; all existing golden puzzles unchanged; journal semantics agreed.

**Status:** built (D-031). Saves hold no catalog or portrait identifiers, only the seed, so removing one cannot break a save; it changes the identity and the player is told.

### STORY-07 — Content quality, diversity & human validation (L)

**Goal:** verify that the mode is more engaging than an equivalent route without story.

- [x] Build balanced test corpus across objective families, settings, persona age bands, difficulty and transport modes; avoid overrepresentation of one commute trope.
- [x] Compare semantic uniqueness, objective variety and genuine route tradeoffs, not raw avatar combinations.
- [ ] Run blind or counterbalanced A/B playtest: story-rich brief vs equivalent non-story task; use the same underlying puzzle and rules where possible.
- [ ] Recruit 12–20 initial human testers as an exploratory target, including İzmir residents and people unfamiliar with the network, mobile and desktop. Follow beta protocol; collect voluntary qualitative notes without unnecessary personal data.
- [ ] Measure comprehension of objective, time to first meaningful choice, completion, invalid route rate, help requests, story/portrait appeal, perceived repetition and voluntary next-story selection.
- [ ] Ask "Why did you want to finish this journey?", "Did the character change how you planned?", "Would you play another?", and whether any wording or character felt generic or stereotyped.
- [ ] Optional independent AI playtest using multiple personas and visible UI only, same task script and rubric; label it as simulated feedback, never human enjoyment evidence.
- [ ] Target no critical usability or integrity issues, no high-severity contradiction in displayed objectives, and positive directional improvement in engagement without increased confusion. Do not claim statistical significance from a small convenience sample.
- [ ] Iterate on story length, art, objective distribution, difficulty and pacing from evidence. Remove unhelpful templates instead of just expanding the catalog.

**Status:** prepared, not validated (D-032). The two measured items are done: [corpus](../playtests/story-corpus.md), [journey benchmark](story-04-benchmark.md). Everything else needs people: the [protocol](../playtests/STORY_PLAYTEST_PROTOCOL.md) is ready and the [results sheet](../playtests/STORY_PLAYTEST_RESULTS.md) is empty.

**Exit:** human feedback documented, blockers resolved, selection of next story shows positive directional evidence or explicitly recorded reasons to revise/hold. No automatic progression to expansion features.

### STORY-08 — Beta release and operational hygiene (M)

**Goal:** release a well-documented optional mode only after exit criteria.

- [ ] Confirm all prerequisite story phases are accepted and M14 release blockers resolved or consciously deferred.
- [x] Decide beta exposure: default off / preview / public menu entry. A feature flag is optional only if it has a concrete rollout need; no new service.
- [x] Run full existing test matrix, story suite, fixed and unseen seed benchmarks, production build smoke, storage migration and viewport visual checks.
- [ ] Update README, relevant player guide, technical architecture, changelog, decision records, roadmap links, new screenshots and third-party asset attributions.
- [x] Check bundle delta, portrait rendering cost and mobile first paint against recorded baseline. Lazy load only if measured benefit, without empty flash or inaccessible content.
- [x] Check that all character images and narrative text are clearly fictional; no real-world navigation/schedule claim.
- [ ] Ensure production CI and Pages deployment green; verify the actual deployed build rather than relying on a local report.
- [ ] Draft prerelease through existing manual publication workflow; maintainer reviews and publishes. No automatic release/publish.
- [ ] Gather issue/feedback reports using existing channels and prioritize regressions.

**Status:** prepared, not released (D-033). Exposure is decided as preview only until the playtest. Evidence, open gates, opening steps and draft texts are in the [release page](story-08-release.md). Unticked items need the playtest, the maintainer or the release itself; the mode-specific docs are drafted there and not yet published.

**Exit:** shipped build, automated and manual validations, documentation, version and licensing checks verified; no unresolved release-blocking integrity bugs.

## 5. Optional expansions — not part of MVP

Do not start these until STORY-07 establishes that users care about the characters.

| ID | Expansion | Dependencies | Key risk / gate |
|---|---|---|---|
| STORY-X1 | Recurring locals | Stable identity, catalog versions, session/storage policy | Bounded deterministic roster; meaningful recurrence, not repetitive duplicates |
| STORY-X2 | A day in someone's life (multi-leg story) | X1 or stable single-character context; validated legs | Each leg solvable; manage failure/retry without blocking entire story |
| STORY-X3 | District-themed narrative packs | Verified local geographic catalog | Real locations traceable; avoid false claims |
| STORY-X4 | Character expressions and portrait collection | Original art, results outcome data | Optional journal/gallery; avoid grind or cosmetic bloat |
| STORY-X5 | Simulated budget / fare / accessibility preferences | Verified data plus rule version | No invented fares, distances, accessibility or schedule guarantees |
| STORY-X6 | Limited branching narrative | Playtest proves appetite | Bound state space, prevent incompatible graph constraints |
| STORY-X7 | Community story packs | Content schema, provenance, validation, moderation and scope decision | User content and safety/privacy rules; no backend by default |
| STORY-X8 | Over-time recurring cast and relationships | X1 + X2, versioned bounded state | No full life simulator until player demand |
| STORY-X9 | Specialist original soundtrack / ambience | Separate audio decision and license audit | Commercial/repository redistribution rights, no autoplay surprises |
| STORY-X10 | Additional languages | Structured copy, localization decision | Preserve Turkish tone and grammar; avoid machine-translation regressions |

Vehicle movement remains a separate deferred design idea and is not an expansion dependency.

## 6. Validation matrix and measurable gates

### Automated testing

| Layer | Tests |
|---|---|
| Character | Same seed same appearance, known IDs, safe combinations, independent persona/appearance streams, distribution |
| Narrative | UTF-8 Turkish copy, slot validity, time/role consistency, objective text matching structured rules, no leakage |
| Graph + generator | Constrained solvability, UI-executable solution, genuine choice points, bounded retries, unsupported contexts, no false mode fallback |
| Reducer | Legal state transitions, same story on reset/undo/retry, fresh story on new, duplicate finish ignored |
| Persistence | Legacy save migration, corrupt keys, unavailable storage, reload identity, incompatible versions, no cross-mode data loss |
| UI | Home → brief → planning → results → next; invalid/valid; keyboard/touch; focus; history/back; no horizontal clipping |
| Assets | ID/path validation, trusted SVG only, fallback, bounded bundle delta, reviewed collision gallery |
| Regression | Campaign, daily, free, disruption, benchmark, golden fingerprints, accessibility, production path smoke |

### Release gates (provisional; confirm in STORY-00)

- 100% solvability on accepted fixed + unseen story benchmark corpora; 100% objective/validator agreement.
- 0 accepted story tasks with zero choice points; default at least 2, measured with same player move semantics as existing game.
- No high-severity wrong objective, blocked completion, scoring, unlocking, lost progression or incompatible-resume issue.
- No unsourced precise geographic/real timetable claims; no fabricated edges or ride times.
- Same versions + seed => same identity, character, story and puzzle; different random streams remain independent.
- No regression to existing pinned daily or campaign puzzles unless an unrelated explicit decision already requires it.
- No new production runtime dependencies without approval; no live AI/data requests in normal play.
- `make check`, `make e2e` and `make benchmark` pass on merged candidate; add story-specific commands only if needed.
- Measure and document build size, generation latency, portrait memory and mobile accessibility. Benchmarks depend on hardware; avoid treating provisional targets as universal guarantees.
- At least one completed human feedback round before asserting improved fun or retention. AI tests remain supplementary.
- Maintainer approves art style, generated content, licensing, and release.

## 7. Risk register

| Risk | Severity | Mitigation |
|---|---|---|
| Narratives feel like cosmetic reskins | High | Story objective must explain a meaningful route preference/constraint; blind A/B test |
| Impossible or misleading mission | High | Canonical graph + solver + validator; reject rather than fabricate or silently fallback |
| Generic AI-looking portraits | High | One human-approved art direction, original coherent parts, gallery review before expansion |
| Stereotypes and repetitive personas | High | Independent appearance/personality streams, curated compatibility, human Turkish review |
| Scope explosion into life simulator | High | MVP limited to single journey; explicit approval gates for recurring cast/branching |
| Changing old puzzles or records | High | Independent versions/seed streams, golden fixtures, migration, fixed task identity |
| Daily or campaign progression exploit | High | No replacement of those modes; shared state rules guarded by reducer and tests |
| Randomness becomes slow/unbounded | Medium–high | Deterministic bounded retries, finite fallback, benchmark and rejection logs |
| UI overcrowding / mobile map loss | Medium–high | Brief-only hero portrait, compact objective reminder, responsive tests |
| Inconsistent SVG layering | Medium | Stable anchors/metadata, gallery + pairwise compatibility review, fallback |
| Poor geographical fidelity | Medium–high | Verified place labels and graph, generic premise when data missing |
| Copyright/license issue | Medium–high | Original local assets, audit redistribution rights, no copied avatars or brands |
| Duplicate stories despite new names | Medium | Semantic signature and recent-window suppression, bounded history |
| Inflated claims about enjoyment | Medium | Human playtest, report sample limitations, measure actual next-story behavior |
| Save version or storage growth | Medium | Frozen identity, size limits, restore validation, explicit migration |

## 8. Recommended PR ladder & checkpoints

Suggested order, not a schedule. Each PR should be small enough to revert and should not assume later features have been accepted.

1. **Docs-only:** add this proposal, link it from canonical roadmap/index; no implementation.
2. **Decision and baseline:** approve STORY-00; record actual branch/versions, design choices, test baseline.
3. **Pure characters:** STORY-01 types, versioning, generator, tests.
4. **Portrait vertical slice:** STORY-02 with small original part set and gallery; stop for visual approval.
5. **Story catalog:** STORY-03 typed templates, compatibility and copy tests.
6. **Solver integration:** STORY-04 validated generation & benchmarks; no public UI yet.
7. **End-to-end mode:** STORY-05 + minimum necessary STORY-06 persistence in the same vertical slice or ordered PRs; feature not exposed publicly until both are adequate.
8. **Polish and compatibility:** remaining STORY-06 and issue fixes; visual/mobile review.
9. **Validation:** STORY-07 human round and before/after report.
10. **Beta launch:** STORY-08, release workflow and smoke evidence.

Estimated effort: one medium-to-large product initiative, not a one-shot refactor. Character art and human feedback are the critical path. Re-estimate at every gate. If a phase reveals a prerequisite in existing routing or data, open a separate issue/decision rather than expanding that PR silently.

### Per-PR reporting contract

- What changed, exact files/module names, and why.
- What is explicitly not implemented.
- Tests and commands actually run, results and failures; no invented metrics.
- Version/compatibility effects, migration and license changes.
- Screenshots and before/after measurements when UI or performance changes.
- Remaining risks, decisions needed, and recommended next phase.
- Open the PR; no automatic merge/release. Update only accepted roadmap items that have evidence.

## 9. Decisions awaiting the maintainer

| ID | Decision | Recommended default |
|---|---|---|
| S-D01 | Authorize new mode despite previous feature freeze | Optional isolated beta mode, not replacing Free Journey |
| S-D02 | Final name / art direction | İzmir'in Bir Günü; original editorial illustrated portraits |
| S-D03 | Hard vs soft objectives | Reuse existing constraints; no additional scoring rules initially |
| S-D04 | Time semantics | Fictional time of day, estimated simulation only; no real-time clock |
| S-D05 | Progress/journal participation | Valid completed stories contribute generic stats only; no daily/campaign credit |
| S-D06 | Character content coverage | MVP adult fictional cast, expand with care and review later |
| S-D07 | Story retry / share / history | Same seed on retry, fresh on new; bounded recent history, no public share initially |
| S-D08 | Save compatibility policy | Reject incompatible unfinished session transparently; keep permanent records |
| S-D09 | Art asset implementation | Original local SVG layers, no runtime AI or remote services |
| S-D10 | Rollout and exit gate | Human-playtest first; no stable release claim from AI alone |

Record only accepted decisions in the project's decision log using the next free IDs; S-Dxx values here are proposal references, not official D-xxx numbers.

**Update 2026-12-23:** S-D01 to S-D10 are accepted with the recommended defaults in D-025. For S-D02's art direction the maintainer chose the travel pass (sketch B).

## 10. Documentation integration instruction

When adding this roadmap to the repository:

- Start from the latest main; inspect AGENTS.md and any current work/roadmap before edits.
- Save the full document under a consistent docs/roadmap location, e.g. `docs/roadmaps/IZMIR_BIR_GUN.md`.
- Add a concise section/link to the canonical ROADMAP.md and docs index. If a second roadmap lives under docs, follow its established synchronization policy; do not fork text or duplicate the whole document.
- Preserve existing milestones, historical status and decision records. Do not allocate milestone numbers that clash with already planned work.
- Label this document **Proposal** and all implementation boxes unchecked. Do not mark features accepted or done.
- Do not edit gameplay, assets, schemas, scoring, generator, dataset, saved records or deploy configuration in the docs-only PR.
- Validate internal links and diff; if repository conventions require other checks, report what was run.
- Open a docs-only PR for maintainer review. Implementation begins only when explicitly requested, one phase at a time.

