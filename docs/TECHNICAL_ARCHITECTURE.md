# Technical Architecture

How HATTI BUL: İzmir is built today. Decisions and their reasons are in [DECISIONS.md](DECISIONS.md).

## 1. Goals

- Game rules know nothing about the interface or the map.
- Source formats stop at the adapters; the game sees one model.
- The same data, versions and seed always give the same task and score.
- The game runs from static files: no backend, no account, no live API.
- A data refresh can be repeated and checked.

## 2. Stack

| Layer | Technology |
|---|---|
| Language | TypeScript, strict |
| Domain (`src/`) | Plain TypeScript with no runtime dependency |
| Interface (`apps/web/`) | React 19, Vite 6 |
| Map | MapLibre GL 5, drawn from local GeoJSON with no tile server |
| Styling | Plain CSS split by responsibility, tokens from `design/tokens.css` |
| Data | One versioned JSON bundle, built offline and committed |
| Tests | Vitest, Playwright, axe-core |
| Delivery | GitHub Actions and GitHub Pages; draft releases from tags |

## 3. Overview

![Logical architecture: open transport sources pass through one adapter per mode, validation and graph construction into a versioned dataset, then feed graph routing and challenge scoring before the React and MapLibre client.](diagrams/logical-architecture.svg)

The diagram is generated from [`design/diagrams/build.mjs`](../design/diagrams/build.mjs).

## 4. Code structure

### Domain

```text
src/
├── transit-schema/   # the network model and its validator
├── adapters/         # one per source: ESHOT, İZBAN, Metro, Tramvay, Vapur
├── transfers/        # reviewed transfer registry
├── snapshot/         # joins the modes into one snapshot
├── graph/            # directed graph and its validation report
├── bundle/           # the shipped data bundle
├── pipeline/         # command that builds the bundle
├── routing/          # reachability, Dijkstra, route validation, move options
├── challenges/       # generator, constrained solver, scoring, benchmark
├── campaign/         # campaign, daily, intro, mastery, hints, achievements, saved progress
├── characters/       # seeded fictional travellers (D-026)
└── stories/          # story catalog, Turkish templates, journeys (D-028, D-029)
```

Dependencies point one way: schema, then graph, then routing, then challenges, then campaign and stories. Node is used only for reading sources, building the bundle and the command-line tools; the web app imports none of that code.

### Web app (D-017)

```text
apps/web/src/
├── App.tsx        # composition root: state, derived puzzle, effects, screens
├── domain.ts      # the only import path into /src
├── game/          # pure: types, reducer, selectors, session, puzzle, story, outcome
├── hooks/         # side effects: progress, completion, replay, daily date, keyboard, session
├── persistence/   # localStorage behind an injectable store
├── audio/         # sound effects and the soundtrack loop (D-024)
├── screens/       # Home, Briefing, StoryBriefing, Planning, Results
├── dialogs/       # Dialog shell with Journal, Campaign, Pause and About
├── components/    # mode bullets, filters, panel header, ticket punches, story pass
├── portrait/      # layered SVG portraits (D-027)
├── map/           # MapLibre lifecycle, style, GeoJSON, camera, labels
├── data/          # the bundle and the OpenStreetMap land shape (D-023)
├── ui/            # Turkish copy, sharing
└── styles/        # CSS by responsibility; index.css fixes the order
```

### Enforced boundaries

ESLint checks these in CI (`make lint`):

- `src/` imports no React, MapLibre, app or browser code.
- The web app imports domain code only through `domain.ts`.
- MapLibre is used only under `map/`.
- `game/`, `ui/copy.ts` and the pure map modules use no React, MapLibre or browser globals.

The map never decides whether a move is valid. It draws what the selectors return.

### State

The screen is one discriminated union: home, briefing, planning or results, each with only the data it needs. Every change is an action on a pure reducer. A puzzle is never stored; it is rebuilt from its task. Saving, sound and the clipboard run in hooks, once per completion.

## 5. Data pipeline

`make dataset-build` reads the source files committed under `data/sources/izmir/`. It makes no network request.

1. Each adapter parses its source and maps it to the shared model.
2. Records that fail validation are quarantined with a reason.
3. Missing İZBAN times are estimated from official distances and marked as estimates (D-019).
4. The modes are joined and the reviewed transfers added.
5. The snapshot and the graph are validated.
6. The bundle is written with its versions, counts, sources and SHA-256.

The app loads that file at start. A new `datasetVersion` can change puzzles, so published ones are pinned first (D-019).

## 6. Versions

| Version | Covers |
|---|---|
| `datasetVersion` | The network snapshot |
| `dataSchemaVersion`, `bundleSchemaVersion` | The shape of the data and of the bundle |
| `RULESET_VERSION` | Route rules; part of puzzle generation |
| `CHALLENGE_GENERATOR_VERSION` | How puzzles are generated |
| `SCORING_VERSION` | Score rows and values (D-021) |
| `CAMPAIGN_VERSION` | The campaign's levels |
| `STORAGE_SCHEMA_VERSION` | Saved progress |

Story characters (`src/characters/`, D-026) carry three more, apart from the game's: `characterGeneratorVersion` (how characters are drawn), `personaCatalogVersion` and `appearanceCatalogVersion` (what they are drawn from). Changing one never changes a puzzle, and changing a puzzle never changes a character.

Stories (`src/stories/`, D-028) add two: `storyGeneratorVersion` (how a premise is drawn) and `storyCatalogVersion` (what it is drawn from, wording included). Journeys (D-029) add `journeyGeneratorVersion` (how stops are chosen for a premise) and record it with the dataset, generator, ruleset and scoring versions. In the web app a `story` task holds the seed and an identity string: those versions plus a hash of the journey's content. `game/story.ts` builds the journey once per seed, and a saved route whose identity differs is not restored (D-030, D-031).

When to bump what:

| Change | Bump | Do not touch |
|---|---|---|
| Persona or appearance entries | `personaCatalogVersion` / `appearanceCatalogVersion` | Any puzzle version |
| How a character is drawn from a seed | `characterGeneratorVersion` | Catalog versions |
| Story wording, situations or rule reasons | `storyCatalogVersion` | `storyGeneratorVersion` |
| How a premise is drawn from a seed | `storyGeneratorVersion` | `storyCatalogVersion` |
| How stops are chosen for a premise | `journeyGeneratorVersion` | `challengeGeneratorVersion` |
| Dataset, puzzle generator, ruleset, scoring | Their own version, as before. Unfinished stories end; daily and campaign follow D-019 and D-020 | Story and character versions |
| Shape of saved progress | `STORAGE_SCHEMA_VERSION`, with a migration | Everything else |

After any of the first five changes, or a new dataset, also run `make story-corpus`: the playtest links describe one build, and a test fails when they are out of date (D-032).

Portrait drawing (SVG paths for an existing part) needs no bump: it changes how a part looks, not which part a person has.

## 7. Determinism

- Random choices use a seeded generator (`src/challenges/prng.ts`), never `Math.random`.
- Equal routes and equal costs are ordered by fixed rules.
- The clock only chooses today's daily date. Generation and scoring never read it.
- Tests pin fingerprints of the campaign, the pinned dailies and a story, so an accidental change fails.

## 8. Saved data

Everything stays in the browser.

| Where | What |
|---|---|
| `localStorage` | Progress, achievements, whether the intro is done, and recent stories |
| `sessionStorage` | An unfinished route, so a reload in the same tab restores it |

Saved data is checked before use. Damaged or missing storage leaves the game playable, without saving.

## 9. Backend

There is none, and none is planned. Shared leaderboards or cloud saves would need an accepted decision first, covering authentication, abuse, retention and cost.

## 10. Desktop packaging

Not in scope. The domain has no browser dependency, so a desktop shell could be tried later without changing the rules.

## 11. Diagnostics

"Hakkında ve Veri" shows the dataset version and every source with its date and license. The map credit shows the dataset version, and the game panel shows the task's date or number, so a bug report can name the exact task.
