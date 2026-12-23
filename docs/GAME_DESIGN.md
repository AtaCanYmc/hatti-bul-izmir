# Game Design

## 1. Pillars

1. **Understandable:** the goal and the rules are clear before the first move.
2. **Real network:** stops, line order and transfers come from İzmir's data.
3. **Meaningful choices:** routes trade time against transfers.
4. **A city to discover:** the map invites exploring without overwhelming.
5. **Short sessions:** one task takes a few minutes.

**Player fantasy:** "I know İzmir's network well enough to find a clever way across the city." The player is a route strategist, not an operator.

## 2. Core loop

1. Read the task: start, destination and rules.
2. Look at the ways onward from where you are.
3. Choose a junction, a transfer or an undo.
4. Finish at the destination.
5. See the score, the best route and why they differ.
6. Replay, or take the next task.

## 3. Building a route

The player always stands at a stop and picks the next one from real connections (D-010). The game never asks for a line to be drawn by hand.

A move runs to the next place where there is a choice: a junction, a transfer, a stop the task needs, or the end of the line (D-016). Stops already passed leave the list. This turns a 14-stop trip into about five decisions.

## 4. Modes

| Mode | What it is |
|---|---|
| **Tanıtım turu** | One short puzzle that teaches the controls. Optional |
| **Günün Görevi** | One puzzle per day, the same for everyone, by the İzmir date. Builds a streak |
| **Seferberlik** | 30 fixed levels in five chapters: Konak (first lines and transfers), Karşıyaka (combining modes), Bornova (a stop on the way), Balçova (closed stops) and Körfez |
| **Serbest Yolculuk** | Unlimited puzzles with a chosen difficulty |
| **Kesinti Görevleri** | Unlimited puzzles with a fictional closed stop; Karışık or Zor |
| **İzmir'in Bir Günü** (beta) | A trip with a fictional traveller, a reason and usually a rule. See its [spec](roadmaps/IZMIR_BIR_GUN_SPEC.md) |

İzmir'in Bir Günü opened as a beta before its playtest was held (D-034).

## 5. Difficulty

Labels come from the puzzle itself: transfers, modes, decision points, a required stop or a closed stop. Every newly generated task has at least two real choices (D-020). The thresholds are a heuristic; the human beta has yet to calibrate them.

## 6. Reward

- **Score:** completion, time, transfers and planning, up to 170.
- **Mastery:** three tiers. Any route that nothing beats on both time and transfers earns the top one.
- **Progress:** campaign unlocks, a daily streak, 12 achievements and a journal.
- **Hints:** three steps, at the price of the top mastery tier.

Rules and values are in [Challenges and Scoring](CHALLENGES_AND_SCORING.md). There are no lives, timers, purchases or grind.

## 7. Feedback

- Before a move: its line, its time and whether it costs a transfer.
- After a refused move: the reason.
- At the end: each score row, the mastery reason and the best route on the map.
- A failed route stays on screen to be fixed.

## 8. Honesty

Times are estimates and never a promise about real travel. Closures are fiction. The game says "en iyi rota" within its own data, never "the fastest way".

## 9. Out of scope

Timetable navigation, fares, crowding, fleet management, multiplayer, public user content and live disruptions.
