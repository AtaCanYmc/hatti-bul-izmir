# Testing Strategy

## 1. Quality goals

The highest-risk areas are data normalization, graph integrity, route direction, transfers, challenge solvability and scoring. Test effort should prioritize these before visual polish.

## 2. Test layers

### Unit tests

- ID normalization and coordinate parsing.
- Domain validation.
- Graph construction.
- Transfer rules.
- Reachability and pathfinding.
- Route submission validation.
- Challenge generation.
- Scoring and score explanation.

### Integration tests

- Source adapter fixture to normalized domain records.
- Normalized data to graph.
- Dataset manifest and version compatibility.
- Complete challenge generation from a versioned fixture dataset.

### UI/component tests

- Task brief rendering.
- Valid/invalid next-stop states.
- Undo/reset behavior.
- Route strip updates.
- Results and error messaging.

### End-to-end smoke tests

- Load the local fixture dataset.
- Start a seeded task.
- Complete a known valid route.
- Submit an invalid route and verify explanation.
- Restart and reproduce the same task.

Implemented in M11 with Playwright (`apps/web/e2e`, `make e2e`). The suite builds the
production bundle, serves it under `/hatti-bul-izmir/` (GitHub Pages path) and fixes the
clock to 2026-12-21 Europe/Istanbul. Routes are solved in Node with the same engine and
played through the panel (tap on touch projects). Since M13 the panel offers one row per
decision (forced runs along a line are ridden in one move), so `planMoves` maps the solved
route onto the same `listMoveOptions` list the app renders.

| Spec | Covers |
| --- | --- |
| `gameplay.spec.ts` | Daily, Campaign, Free Journey, Disruption loops; hints capping mastery; undo; premature finish; share text; replay; unlock; persistence after reload |
| `resilience.spec.ts` | Corrupted, unavailable (SecurityError) and quota-exceeded storage; WebGL failure fallback; AudioContext failure |
| `quality.spec.ts` | 6-viewport layout matrix (no horizontal overflow, map visible, key stops framed); axe WCAG 2.1 AA; keyboard shortcuts, dialog focus trap and Escape; mobile touch targets ≥24px; reduced motion; map marker/listener/heap leak check over 8 cycles |
| `integrity.spec.ts` | M13 regressions (Chromium): free journey never repeats in 8 tasks, fresh hints per task, daily ignores difficulty, daily date rolls over at Istanbul midnight. Player experience (all projects): first-time intro and its reload state, disruption closed stops named and marked, spoiler-free daily share card |

Every test fails on any uncaught exception or console error. Set `SCREENSHOT_DIR` to
capture the layout matrix.

## 3. Test fixtures

Maintain small artificial fixtures that cover:

- A simple linear route.
- Two directions with different stop orders.
- Two modes connected by a transfer.
- A disconnected component.
- Two routes between the same stops.
- A route with a missing/duplicate stop ID.
- A transfer candidate that must not be activated.

Do not make unit tests dependent on live municipal APIs.

## 4. Data-source contract tests

A scheduled or manually triggered integration check may inspect live endpoints, but normal CI must remain deterministic. A live test failure should distinguish network outage, schema drift, missing data and changed endpoint behavior.

Record fixture retrieval dates and source references. Refresh fixtures deliberately; never update them silently just to make a failing test pass.

## 5. Graph invariants

- Every edge endpoint exists.
- Every active route edge belongs to a route pattern.
- Consecutive edges match route pattern order.
- No edge points to the same node unless explicitly supported by a special use case.
- Direction is respected.
- Transfers link valid stop/platform entities.
- Active gameplay graph excludes unverified candidate transfers.
- All active coordinates are valid.

## 6. Challenge invariants

- Start and destination exist.
- Start and destination are distinct unless a specific tutorial task allows equality.
- At least one valid solution exists.
- Required modes are available in the path.
- Forbidden modes are absent.
- Seeded generation is repeatable.
- Dataset/ruleset version mismatch is handled explicitly.
- The reference route drawn on the map is the constrained reference (`solveChallenge`), so it obeys waypoints, closures and the transfer limit (M13).
- Every campaign level and the pinned daily stay solvable through the option list, with the baseline cost (M13).

## 7. Scoring tests

- Hard constraint failure prevents successful completion.
- Transfer count is consistent with route changes.
- Optional objectives affect only their documented score component.
- Equal inputs produce equal output.
- Result breakdown sums to the displayed total.
- Rounding and negative values behave as documented.

## 8. CI quality gates

Minimum expected checks once the app is scaffolded:

- formatting/lint;
- TypeScript type-check;
- unit tests;
- integration tests with fixtures;
- production build;
- Playwright E2E on Chromium, Firefox, WebKit and mobile emulation (`e2e` job, failure screenshots and traces uploaded as the `playwright-failures` artifact);
- dependency/security scan where practical.

A PR should not be considered green if only the build passes while routing or data tests fail.
