# İzmir'in Bir Günü — STORY-00 baseline

Measured on 2026-12-23 at `main` commit `a529244` (after #49, #50 and #51 merged), on the maintainer's development Mac, before any story code exists. Later STORY phases compare against these numbers; a change that moves one of them says so in its PR.

These are local measurements on one machine, not guarantees. Timings vary with hardware and load.

## Versions

| Contract | Value | Source |
|---|---|---|
| Package | `0.9.0-beta.1` | `package.json` |
| Dataset | `2026.12.22-izmir-m14` | `src/pipeline/buildIzmirDataset.ts` |
| Bundle schema | `1.0.0` | `src/bundle/types.ts` |
| Ruleset | `1.0.0` | `src/challenges/types.ts` |
| Challenge generator | `3.0.0` | `src/challenges/types.ts` |
| Scoring | `2.0.0` | `src/challenges/types.ts` |
| Campaign | `1.0.0`, revision `2` | `src/campaign/types.ts`, `src/campaign/storage.ts` |
| Storage schema | `2` | `src/campaign/storage.ts` |

## Golden fingerprints

Pinned by `tests/m11-release-hardening.test.ts`. A story phase must leave all of them unchanged (proposal §6, "No regression to existing pinned daily or campaign puzzles").

| Fingerprint | Value |
|---|---|
| Campaign, all 30 levels | `46cf260b4b6646eb` |
| Campaign, the 21 unrevised levels | `482f1bf0e4e5506f` |
| Daily 2026-12-21 | `8b5a21f8ac48eb57` |

## Test suites

| Command | Result |
|---|---|
| `make check` | 29 files, 201 tests passed |
| `make e2e` | 164 passed, 0 failed, 111 skipped on purpose (desktop-only and Chromium-only checks), 1.2 min, 5 browser projects |

## `make benchmark` (1,000 seeds each)

| Corpus | Solvable | Fallbacks | Unique signatures | Zero-choice | Avg choice points | Mean / p95 / max generation |
|---|---|---|---|---|---|---|
| Fixed (`izmir-m6-1000`) | 1,000 / 1,000 | 166 | 930 | 0 | 3.77 | 1.56 / 5.59 / 55.6 ms |
| Unseen (`izmir-m7-unseen`) | 998 / 1,000 | 169 | 924 | 0 | 3.68 | 1.77 / 7.56 / 97.7 ms |

The two unseen-seed failures exist on `main` today; they are not caused by story work. STORY-04's "100% solvability" gate applies to the story corpus and must not be met by quietly dropping seeds.

Most-common rejection reasons while generating (summed over attempts, fixed / unseen): `too_few_choices` 6,325 / 6,896; `no_removable_stop` 2,147 / 1,839; `no_alternative_route` 11 / 15.

## Production build (`make web-build`)

| Asset | Raw | gzip -9 |
|---|---|---|
| `assets/index-*.js` | 1,849,061 B | 486,563 B |
| `assets/index-*.css` | 96,345 B | 15,414 B |
| `audio/vapur.opus` (loaded after the first click, only with sound on) | 1.6 MB | n/a |

Most of the JS is MapLibre and the bundled dataset. STORY-08 checks the bundle delta against these numbers; portrait parts are budgeted there, not shipped as pre-rendered images.

Lighthouse and first-paint numbers were last measured in M11 (PR #32: desktop performance 99–100, accessibility 100) and are not re-measured here; the art-direction change in D-022 came after that.
