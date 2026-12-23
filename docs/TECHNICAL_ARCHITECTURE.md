# Technical Architecture

## 1. Architectural goals

- Keep game rules independent from UI and map rendering.
- Keep source-specific Open Data CS responses outside the domain model.
- Make gameplay deterministic and available offline after the data package is loaded.
- Make data refresh reproducible and auditable.
- Avoid backend and account complexity until product validation requires them.
- Make the future addition of another city possible without designing a multi-city product prematurely.

## 2. Recommended initial stack

| Layer | Initial recommendation | Notes |
|---|---|---|
| Language | TypeScript | Shared type system across web, graph and game logic. |
| Web UI | React + Vite | Conventional component ecosystem and fast local iteration. |
| Map renderer | MapLibre GL JS | Vector map layers, GeoJSON and styling flexibility. |
| Styling | CSS modules or utility CSS | Choose one approach and keep design tokens centralized. |
| Domain | Plain TypeScript packages | No React or MapLibre imports. |
| Data acquisition | Open Data CS SDK adapters | Verify current package API/version at implementation time. |
| Data build | Node/TypeScript scripts; Python optional | Use Python only where its SDK or data tooling provides a concrete advantage. |
| Runtime dataset | Versioned JSON/GeoJSON assets | Build-time generated, validated and immutable per version. |
| Tests | Vitest + UI/browser test tool selected during scaffold | Deterministic fixtures; no real API calls in unit tests. |

This is a starting recommendation, not a requirement to add every tool on day one. Validate package compatibility and current maintenance status before dependency selection.

## 3. Logical architecture

![Logical architecture: open transport sources pass through adapters, validation and graph construction into a versioned dataset, then feed graph routing and challenge scoring before the React and MapLibre client.](diagrams/logical-architecture.svg)

The diagram source is [`design/diagrams/logical-architecture.html`](../design/diagrams/logical-architecture.html).

## 4. Suggested repository structure

```text
izmir-transit-puzzle/
├── apps/
│   └── web/
│       ├── src/app/
│       ├── src/features/game/
│       ├── src/features/map/
│       ├── src/features/challenges/
│       └── src/shared/
├── packages/
│   ├── transport-domain/
│   ├── transport-data/
│   ├── transport-graph/
│   ├── routing-engine/
│   ├── game-engine/
│   └── challenge-engine/
├── data/
│   ├── source-manifests/
│   ├── fixtures/
│   └── generated/              # generated; usually not hand-edited
├── scripts/
│   ├── inspect-sources/
│   ├── build-dataset/
│   └── validate-dataset/
├── docs/
├── tests/
└── package.json
```

The structure is illustrative. Start with fewer packages if the codebase is initially small, but preserve the dependency direction below.

## 5. Dependency direction

Allowed direction:

- `transport-domain`: no project-specific dependencies.
- `transport-graph`: depends on `transport-domain`.
- `routing-engine`: depends on `transport-domain` and graph contracts.
- `game-engine`: depends on domain, graph and routing abstractions.
- `transport-data`: depends on source SDKs and maps them into domain/data-builder contracts.
- `apps/web`: composes all runtime packages and renders UI.

Forbidden direction:

- Domain packages importing React, MapLibre or Open Data CS SDK types.
- Game engine importing browser APIs or making network calls.
- Map components implementing route validity or scoring rules.
- Raw API responses being used as persisted game entities.

### Web app structure (as built, D-017)

```text
apps/web/src/
├── App.tsx            # composition root: state, derived puzzle data, effects, screens
├── domain.ts          # the only import path into /src
├── game/              # pure: types, reducer, selectors, puzzle resolution, outcome
├── hooks/             # side effects: progress, completion, replay, daily date, keyboard, sound + clipboard controller
├── persistence/       # localStorage access behind an injectable KeyValueStore
├── screens/           # Home, Briefing, Planning, Results (render only)
├── dialogs/           # Dialog shell (focus trap, Escape) + Journal, Campaign, Pause, About
├── components/        # ModeTag, MapFilters, PanelHeader
├── map/               # MapLibre: style, lifecycle, pure GeoJSON builders, camera, label layer
├── ui/                # Turkish copy helpers, clipboard
└── styles/            # CSS by responsibility; index.css fixes the cascade order
```

ESLint enforces these boundaries in CI (`make lint`): `/src` has no React, MapLibre, app or browser imports; web code imports domain code only via `domain.ts`; MapLibre only under `map/`; `game/`, `ui/copy.ts` and the pure map modules use no React, MapLibre or browser globals. React Hooks rules apply to all web code.

## 6. Data pipeline

1. Read a source manifest describing endpoint, source institution, license and expected fields.
2. Retrieve source data through an adapter.
3. Preserve the raw snapshot separately from normalized output where terms allow.
4. Validate schema and required fields.
5. Normalize names, IDs, coordinates, modes, line identifiers and route order.
6. Resolve duplicates and cross-source entity matches using explicit rules.
7. Build directed route edges and reviewed transfers.
8. Run graph integrity checks.
9. Generate a dataset manifest with version, source timestamps and transformation version.
10. Publish the generated data package for the game client.

Do not make runtime requests to all upstream services every time a user starts a game.

## 7. Runtime data loading

The game client loads one dataset manifest and associated assets. It must:

- Verify schema version compatibility.
- Show a useful error if the bundle is missing or incompatible.
- Avoid silently switching data versions during an active challenge.
- Keep the selected dataset version attached to the game session.
- Support a local fixture dataset in development and tests.

## 8. Data and game versioning

Use separate version identifiers:

- `datasetVersion`: normalized transport network snapshot.
- `dataSchemaVersion`: shape of the normalized dataset.
- `rulesetVersion`: route and scoring rules.
- `challengeVersion`: challenge definition/generator contract.

A game result should record all four identifiers plus the challenge seed. This allows old challenge results to be interpreted after data changes.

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

## 9. Determinism

- Use a seeded pseudo-random number generator for challenge selection.
- Do not use current live data in seeded challenge generation.
- Define stable sort and tie-break rules for equivalent paths.
- Avoid iteration order assumptions from unordered collections.
- Keep wall-clock time outside pure scoring functions.

## 10. Backend decision

No backend is needed for the first local single-player MVP. Add a backend only for a validated need such as shared leaderboards, cloud saves or public user-created scenarios. When that happens, document authentication, abuse prevention, storage, retention and operational cost before implementation.

## 11. Desktop distribution path

Keep the core packages browser-compatible and independent from the web shell. If a Steam build becomes worthwhile, first test whether the web app can be packaged in a desktop shell without changing domain/game logic. Re-evaluate native engine migration only if animation, performance, controller support or platform requirements justify it.

## 12. Observability and diagnostics

The MVP should include developer-facing diagnostics for:

- Loaded dataset version.
- Dataset generation timestamp.
- Active transport modes.
- Stop/edge/transfer counts.
- Validation warnings.
- Challenge seed and ruleset version.

Do not expose private tokens or unnecessary raw source payloads in production UI.
