# İzmir'in Bir Günü: release preparation (STORY-08)

Measured on 2026-12-23 on top of `main` commit `8aaa7b4`, while the mode was hidden. **The maintainer opened it to all players as a beta on 2026-12-24, before the playtest (D-034).**

## Still open

| Item | State | Who |
|---|---|---|
| Playtest with 12–20 people ([protocol](../playtests/STORY_PLAYTEST_PROTOCOL.md)) | Deferred, not held; the [results sheet](../playtests/STORY_PLAYTEST_RESULTS.md) is empty | Maintainer |
| Review of the [screens](../../design/story-ui/README.md) and portraits (`design/story-portraits/`) | None recorded | Maintainer |
| Turkish proofreading ([100 stories](story-03-proofreading.md)) | None recorded | Maintainer |
| Generation time on a real phone (D-029) | Not measured; emulation below | Anyone with a phone |
| Tagged prerelease ([checklist](../RELEASE_CHECKLIST.md)) | The version is still `0.9.0-beta.2` | Maintainer |

The measurements on this page do not replace the playtest. They show that the mode works, not that anyone enjoys it.

## What was checked

Local measurements on one Mac, compared with the [STORY-00 baseline](IZMIR_BIR_GUN_BASELINE.md). The baseline build was rebuilt from `a529244` and matches its recorded sizes exactly.

| Check | Result |
|---|---|
| `make check` | 288 unit tests passed; lint, type checks and build clean |
| `make e2e` | 228 passed, 0 failed, 147 skipped on purpose, in five browser projects |
| Same suite with the mode opened (rehearsal) | 218 passed. Only the two tests that assert the mode is hidden failed, in each of the five projects |
| Live site (`npm run smoke:prod`) | 6 passed. The home page does not offer the mode; `?hikaye` opens a playable story |
| `make benchmark`, fixed / unseen seeds | 1,000 and 998 of 1,000 solvable, no zero-choice task, mean 1.63 / 1.82 ms. Solvability, fallbacks, signatures and choice points equal the baseline |
| `make story-benchmark` | Unchanged apart from timings: 9,996 of 10,000 journeys solved. The four failures are transfer-limit seeds, and they fail visibly |
| Saves | Progress schema still 2, no migration. Old, corrupt and missing storage are covered by unit and browser tests |
| Sizes 320×568 to 1440×900 | Every story screen fits; no serious axe violation; touch targets at least 44 px |

The story benchmark misses the proposal's provisional "100% solvability" gate by those four seeds. In play the next seed is tried instead, so a player always gets a solvable trip. Opening the mode accepts this.

### Size and speed

| Measure | Baseline | Now | Change |
|---|---|---|---|
| JavaScript, gzip | 486,563 B | 505,049 B | +18,486 B (3.8%) |
| CSS, gzip | 15,414 B | 15,882 B | +468 B |
| First paint, median of 9 | 3,044 ms | 3,136 ms | +92 ms (3%) |

First paint: Pixel 7 emulation, 4× slower CPU, 1.6 Mbit/s with 150 ms latency, gzip on, web fonts blocked, builds alternated. Largest paint was the same moment in every run.

| From tap to the next story on screen | Median | p95 | Max of 30 |
|---|---|---|---|
| No CPU slowdown | 18 ms | 63 ms | 105 ms |
| 4× slower CPU | 39 ms | 129 ms | 145 ms |
| 6× slower CPU | 64 ms | 162 ms | 170 ms |

This includes generating the trip and drawing the portrait, which is at most 60 SVG elements and under 4 KB of markup.

**No lazy loading.** Splitting the mode out could save at most 92 ms once, and would add a wait and an empty state at the first tap.

### Fiction, licences and claims

- The menu line says "Kurgu yolcular, gerçek duraklar". With the mode on, "Hakkında ve Veri" says that the people, portraits and stories are fictional and that stops and lines come from the listed data. Before this, nothing in the game said so.
- Portraits are drawn in code for this project, with no third-party art ([licence audit](../LICENSE_AUDIT.md)). No runtime dependency was added.
- The catalog linter rejects clock times, lateness, fares and "best route" claims. Times stay labelled as estimates.

## Closing the mode

Set `STORY_MODE_PUBLIC` back to `false` in `apps/web/src/game/story.ts` and turn round the tests that expect the mode on the home page. Saved progress is not affected.
