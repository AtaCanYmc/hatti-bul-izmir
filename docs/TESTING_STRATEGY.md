# Testing Strategy

The riskiest parts are the data, the graph, direction, transfers, solvability and scoring. They are tested first and most.

## 1. What runs

| Command | What it checks |
|---|---|
| `make check` | Types, lint and import boundaries, unit and integration tests, root build, web types and web build |
| `make e2e` | The production build in five browser setups |
| `make benchmark` | 1,000 seeds: solvability, choices, difficulty and speed |
| `make story-benchmark` | Story journeys: solvability and variety for each rule |
| `npm run smoke:prod` (in `apps/web`) | The live site: files, metadata, a daily move and the story preview |

CI runs the first two on every pull request. The live check runs after each deployment.

## 2. Unit and integration tests

Vitest, in [`tests/`](../tests). They use small made-up networks and the committed İzmir sources, never a live service.

**Data and graph**

- Every edge joins existing stops and belongs to a pattern, in its order and direction.
- Broken records are quarantined.
- Unverified transfers never reach the graph.
- The same sources give the same bundle and hash.

**Puzzles**

- Every task has a valid solution and obeys its own rules.
- The same seed gives the same task.
- Pinned campaign levels and dailies match their fingerprints.
- Every campaign level can be solved through the list the player sees.

**Score and progress**

- Score rows add up to the total, and invalid routes score 0.
- Mastery follows the Pareto rule and the hint cap.
- Damaged, old or missing saves never break the game.

**App state and stories**

- The reducer refuses impossible steps and counts a completion once.
- Story text passes its content checks, and one recorded story is pinned.

## 3. Browser tests

Playwright, in [`apps/web/e2e/`](../apps/web/e2e). The suite serves the production build at `/hatti-bul-izmir/`, as GitHub Pages does, with the clock fixed at 2026-12-21 in Istanbul. Routes are solved with the game's own engine and played by click, key or tap.

Setups: Chromium, Firefox, WebKit, Pixel 7 and iPhone 13 emulation.

| Spec | Covers |
|---|---|
| `gameplay` | Full loops in every mode, hints, undo, replay, unlocks, sharing |
| `integrity` | Daily date change, fresh tasks and hints, the intro, closed stops |
| `progress` | Journal, Back button, reload during a route, copying, refused input, chosen difficulty |
| `data` | Source dates and notes, saves from an older campaign |
| `quality` | Six screen sizes, axe WCAG 2.1 AA, keyboard and focus, 44 px touch targets, reduced motion, leaks |
| `resilience` | Broken, blocked or full storage; no WebGL; no audio |
| `soundtrack` | Starts after a gesture, loops, respects mute |
| `story` | The hidden story mode from brief to result |
| `smoke` | Files, metadata and a first move; also used on the live site |

A test fails on any uncaught error or console error. Some tests skip setups where they have nothing to check. CI's Firefox has no WebGL, so map-label checks skip it.

On failure, CI uploads screenshots and traces as `playwright-failures`. Set `SCREENSHOT_DIR` to save the six-size layout pictures.

## 4. Changing tests

- Do not refresh a fixture or fingerprint just to make a test pass. A changed fingerprint means published puzzles changed (D-019).
- A bug fix comes with a test that fails without it.
- Do not add a live service to the normal suite.

## 5. What tests cannot show

Emulated phones are not phones, and no automated test shows whether the game is fun. The [beta protocol](BETA_TESTING_PROTOCOL.md) and the [release checklist](RELEASE_CHECKLIST.md) cover both.
