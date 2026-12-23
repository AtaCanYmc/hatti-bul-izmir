# Challenges and Scoring

How a task is made, checked and scored. The code is in [`src/challenges/`](../src/challenges) and [`src/campaign/`](../src/campaign).

## 1. A challenge

A `Challenge` is a complete, versioned problem: start, destination, constraints, seed, the dataset, ruleset and generator versions, and a baseline (cost, stops and transfers of the reference route). The same seed and versions always give the same challenge. The clock is never an input; a daily task's seed contains its Istanbul date.

| Constraint | Rule | Where it appears |
|---|---|---|
| `maxTransfers` | No more transfers than this | Punch holes on the ticket |
| `forbiddenStopIds` | Closed stops | Named on the ticket, struck through in the list |
| `requiredStopIds` | Stops the route must pass | Named only on the result screen when missed, and in the story brief. The other briefings do not show it yet |
| `allowedModes` | Only these modes | Supported by the engine; no current task uses it as a rule |

Breaking any constraint makes the route invalid.

## 2. Generating a puzzle

`generatePuzzle` picks a template from the seed and tries candidates until one passes.

| Template | Idea |
|---|---|
| `direct_commute` | A trip with a sensible direct answer |
| `multimodal_tradeoff` | Several modes, with time against transfers |
| `waypoint_detour` | A stop to pass on the way |
| `simulated_disruption` | A closed stop to get around |

A candidate is rejected, and the reason counted, when:

- it has no solution, with or without its constraints;
- it is too short or too long;
- its template needs several modes or an alternative route and it has none;
- its difficulty is not the one requested;
- the best route offers fewer than two real choices (`MIN_CHOICE_POINTS`, D-020).

A real choice is a move with at least two open options, counted the way the game offers them. If every attempt fails, the generator falls back to a simpler template and records it. `make benchmark` reports solvability, rejections, choices and speed over 1,000 seeds.

**Difficulty** is a heuristic over transfers, modes, decision points, waypoints and closures. It has not been calibrated with players.

## 3. The modes

| Mode | Source of the task |
|---|---|
| Seferberlik | 30 pinned puzzles in five chapters of six. They stay the same when the generator or data changes (D-019, D-020) |
| Günün Görevi | Seed `daily-YYYY-MM-DD` in `Europe/Istanbul`. No difficulty choice |
| Serbest Yolculuk | A numbered seed and optional difficulty; no trip repeats within eight tasks |
| Kesinti Görevleri | As above, always with a closed stop; Karışık or Zor only (D-020) |
| Tanıtım turu | One pinned puzzle. Not counted in the journal (D-018) |

A published daily is not changed quietly. When a data change would alter one, the old puzzle is pinned (`src/campaign/pinnedPuzzles.ts`). Tests hold fingerprints of the campaign and pinned dailies.

## 4. Score

Scoring version `2.0.0` (D-021). An invalid route scores 0. A valid one adds these rows, and the result screen shows all of them:

| Row | Points |
|---|---|
| Completed | +100 |
| Time | +30 at or below the baseline cost, +15 up to 125% of it, otherwise 0 |
| Transfers | +20 at or below the baseline, +10 with one more, otherwise 0 |
| Planning | +20 with no undo, +10 with one, otherwise 0. Resetting a started route counts as an undo |
| Repeated stop | −15 |

The highest score is 170.

## 5. Mastery

Mastery judges the route, not how it was found, so undo never affects it. The route score is the total without the planning row.

| Tier | Earned when |
|---|---|
| 3/3 Ustalık | No hint was used, and either no known route beats this one on both time and transfers, or the route score is at least 145 |
| 2/3 Verimli | The route score is at least 130, or the route is on that same best front, or it matches a best route's transfers within 125% of its time |
| 1/3 Tamamlandı | Any other valid route |

The set of best routes is the Pareto front from the constrained solver, so a slower route with fewer transfers can earn full mastery.

## 6. Hints

Three steps, each more specific: how many transfers and modes, then a transfer point, then a junction the player can pick now. Any hint caps mastery at 2/3.

## 7. Wording

Costs come partly from timetables and partly from estimates. Say "en iyi rota" for the best route in this dataset, mark times with "~", and never call a route the fastest in reality (D-007).

## 8. Reproducibility

- A score depends only on the route, the challenge, the dataset, the scoring version and the undo count.
- Equal routes are ordered by fixed rules, never by chance.
- `SCORING_VERSION` is separate from `RULESET_VERSION` because the ruleset version is part of puzzle generation: a scoring change must not change puzzles.
