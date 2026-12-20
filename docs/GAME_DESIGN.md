# Game Design Document

## 1. Design pillars

1. **Understandable puzzle:** the player should understand the objective and constraints before planning a route.
2. **Real-world network:** stops, line sequences and verified transfers come from real İzmir data.
3. **Meaningful choices:** different routes should trade off time, transfers, mode requirements and route simplicity.
4. **Discoverable city:** the map should encourage exploration without overwhelming the player.
5. **Short replayable sessions:** one challenge should be understandable and completable in a few minutes.

## 2. Player fantasy

“I know İzmir's transport network well enough to find a clever way across the city.” The player is a route strategist, not a transport operator or passenger simulator.

## 3. Core loop

1. Receive a task.
2. Inspect start, destination and constraints.
3. Explore available modes, lines and stops.
4. Build a sequence of valid movements.
5. Submit or validate the route.
6. See a clear explanation of validity, cost and score.
7. Compare alternatives or start another task.

## 4. Route-building interaction

The preferred initial interaction is **select stops in sequence on the map**:

- The start stop is highlighted and cannot be removed.
- The player selects a directly connected next stop, or selects a valid line segment that expands to its next stop.
- Only valid next steps are enabled in the primary interaction.
- The current route is drawn over the real map with a more legible transit overlay.
- The player can undo the previous step, reset the route or submit it.
- Invalid attempts, if allowed in an optional free-draw mode later, must be explained rather than silently corrected.

Do not require players to manually trace geometry. The route must be a sequence of graph connections, not merely a drawn polyline.

## 5. Game modes

### 5.1 Daily Challenge

- One shared challenge per calendar day, initially using the configured project timezone (`Europe/Istanbul`).
- Challenge generated from a fixed `datasetVersion`, ruleset version and seed.
- A challenge must have at least one valid solution.
- The game should show the challenge date and dataset version in diagnostics/details, not as distracting front-page metadata.
- First version can store completion locally; online leaderboard is out of MVP scope.

### 5.2 Free Journey

- Player requests a random trip.
- Start and destination are selected from the same reachable component under the chosen mode set.
- Optional controls may include preferred transport modes, maximum transfers or difficulty.
- The mode is forgiving and designed for experimentation.

### 5.3 Scenario Missions

Curated tasks introduce a specific idea or constraint:

- Use at least two transport modes.
- Avoid a specified mode.
- Use a particular line or station.
- Reach the target within a cost/time budget.
- Keep transfers under a limit.
- Visit a required intermediate stop.

Only ship a scenario when the current dataset contains a verified solution.

### 5.4 Exploration Progression

Potential later system:

- Discover line families and districts.
- Award badges for reaching different regions or using different modes.
- Unlock explanatory facts about transport infrastructure.

Do not add artificial progression grinds before the core puzzle loop is proven.

## 6. Difficulty model

Difficulty should be based on actual puzzle properties rather than arbitrary labels. Candidate dimensions:

- Minimum number of edges in the best route.
- Number of meaningful route alternatives.
- Number of required transfers.
- Number of available transport modes.
- Number of constraints.
- Distance between start and destination.
- Ambiguity or density of interchange options.

Suggested labels: Easy, Normal, Hard. Exact thresholds should be calibrated after generating and manually reviewing a sample challenge set.

## 7. Hybrid simulation layer

The initial simulation is intentionally abstract:

- Each route segment may have a known or estimated cost.
- Transfers may have a separately configured cost.
- Service availability may be represented as a simple rule if reliable schedule data exists.
- The player does not control vehicle dispatch, passenger loading or fleet management.

Use a cost-confidence field. A source-backed duration, a calculated estimate and a game balancing cost are different things and must not be conflated.

## 8. Game states

Recommended high-level states:

- `loading`: loading the selected dataset and challenge.
- `ready`: task shown; no route has been started.
- `planning`: route is being built.
- `validating`: route submission is being checked.
- `completed`: route satisfies all hard constraints.
- `failed`: route is invalid or hard constraints fail.
- `review`: result and alternatives shown.

A failed attempt should not erase the route. The player should be able to inspect the reason, edit and resubmit.

## 9. Feedback and learning

After a move, communicate only relevant information:

- Selected stop and line.
- Whether the next move is valid.
- Current transfer count.
- Current task constraints.
- Any known cost accumulated so far.

After completion, show:

- The final stop sequence.
- Transport modes used.
- Transfer count and cost breakdown.
- Which challenge conditions were satisfied.
- Whether a better solution exists under the current scoring rules.

Do not label a route “fastest” unless the input data and algorithm genuinely support that claim. Use “lowest game cost” or “best known route under this dataset” when appropriate.

## 10. Out of scope for the initial design

- Timetable-perfect navigation.
- Ticketing, fares and card balance.
- Real passenger crowding.
- Fleet/line management.
- Multiplayer and user-generated public challenges.
- Real-time disruption simulation.
