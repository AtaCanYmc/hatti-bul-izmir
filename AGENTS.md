# Instructions for AI Coding Agents

These instructions apply to Codex, Claude Code, Cursor, Gemini CLI and other coding agents working in this repository.

## 1. Read before changing code

Before implementation, read:

1. `README.md`
2. `PROJECT_BRIEF.md`
3. `docs/MVP_SCOPE.md`
4. `docs/TECHNICAL_ARCHITECTURE.md`
5. `docs/TRANSPORT_DATA.md`
6. The relevant domain document for the task.

Do not assume a feature is in scope just because it is technically possible. `docs/MVP_SCOPE.md` defines the first release boundary.

## 2. Core product constraints

- The first playable city is İzmir only.
- The game is a route-planning puzzle with light simulation and exploration elements; it is not a production navigation app.
- The first target is a desktop-first web game.
- The transport graph, routing engine and game rules must remain independent of React, MapLibre and source SDK response types.
- Open Data CS is an integration/data acquisition layer, not the game's canonical domain model.
- Do not claim that an unverified source provides a complete or current route, schedule, transfer or travel-time dataset.
- Do not use live API calls as a requirement for the core game loop. The runtime should consume a validated, versioned dataset.
- Do not fabricate transport connections, travel times, schedules, source identifiers or licensing terms.
- Keep the product single-player and account-free for the initial MVP unless a decision record changes this.

## 3. Source and SDK discipline

- Inspect the currently installed Open Data CS package and its version before using an endpoint.
- Use the SDK's current public exports and documented method signatures. Never copy a method name from memory or invent one.
- Prefer adapters that map source responses to internal types. Do not leak raw SDK response objects into the game engine.
- Treat JavaScript/TypeScript and Python SDKs as separate implementations. Do not assume method parity without checking their contracts.
- Preserve source provenance and dataset license metadata.
- Do not change or fork the Open Data CS repository as part of this project unless a task explicitly requests it.

## 4. Engineering principles

- TypeScript strict mode; avoid `any`. If `any` is unavoidable at an untrusted boundary, narrow it immediately and document why.
- Keep functions small, deterministic and testable.
- Prefer pure domain functions for graph building, route validation, challenge generation and scoring.
- Use stable IDs. Do not identify stops by display name alone.
- Handle Turkish characters correctly; do not use display names as machine identifiers.
- Distinguish stop, station, platform, route pattern, service and transfer.
- Directed route edges must not be made bidirectional unless source data supports both directions.
- Geographic proximity alone is not proof of a valid transfer.
- Keep map rendering and game rules separate.
- Do not add backend, account, analytics or multiplayer dependencies without an accepted task and decision record.

## 5. Data correctness

- All imported data must pass schema and coordinate validation.
- Store the source, retrieval time, source URL/identifier, transformation version and validation state wherever available.
- Mark estimated travel costs as estimated. Never present them as official timetable predictions.
- Every game dataset must have a version and generation timestamp.
- Every daily challenge must be tied to a dataset version and deterministic seed.
- If a source schema changes, fail visibly or quarantine affected records; do not silently produce a broken graph.
- Do not fill missing values with plausible-looking fabricated values.

## 6. Implementation workflow

For each task:

1. Inspect the repository and relevant docs.
2. State the task's expected behavior and affected packages/files.
3. Identify data assumptions and edge cases.
4. Implement the smallest coherent change.
5. Add or update tests.
6. Run relevant tests, type checks and lint commands available in the repo.
7. Update docs when behavior, schema, source support, configuration or architecture changes.
8. Summarize what changed, what was tested, and what remains uncertain.

Do not silently expand task scope. Do not implement multiple unrelated features in one change.

## 7. Tests required for sensitive areas

- Graph construction: duplicate IDs, missing references, route ordering and one-way edges.
- Transfers: same station, cross-platform transfer, walking transfer, invalid proximity-only transfer.
- Routing: disconnected nodes, cycles, direction, multiple modes and deterministic tie-breaking.
- Challenge generation: reachable pairs only, repeatability by seed, valid constraints.
- Scoring: hard constraint failures, transfer counting, tie behavior and score explanation.
- Data pipeline: source shape changes, invalid coordinates, duplicate stops and stale snapshots.

## 8. User interface rules

- Keep the map legible before adding decorative detail.
- Do not use line color as the only way to distinguish transport modes; add labels/icons/legends.
- Explain invalid routes and scoring results in plain language.
- Keyboard interaction and responsive layout should not be blocked by map-only interactions.
- Do not request browser geolocation in the MVP.

## 9. Documentation rules

- Keep `PROJECT_BRIEF.md` as the product source of truth.
- Keep detailed technical contracts in the matching `docs/` files.
- Record material architecture changes in `docs/DECISIONS.md`.
- Record unresolved questions in `docs/OPEN_QUESTIONS.md`; do not bury unresolved assumptions in code.
- Update `docs/ROADMAP.md` only when scope/status genuinely changes.
- Do not duplicate long sections across documents; link to the source document instead.

## 10. Completion criteria

A task is not complete merely because code compiles. It is complete when:

- Acceptance criteria are met.
- Relevant tests pass.
- No new unverified data assumptions are introduced.
- User-facing copy does not overstate data accuracy.
- Required documentation is updated.
- The final summary identifies untested or blocked areas honestly.
