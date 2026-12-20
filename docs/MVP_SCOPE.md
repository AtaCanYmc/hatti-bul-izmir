# MVP Scope

This document defines the minimum playable product. Anything not listed as included is not automatically in scope.

## 1. MVP goal

Prove that a player can understand a task, create a valid route on an İzmir transport map, receive an understandable score and willingly play another task.

## 2. Included

### Data

- One versioned İzmir transport dataset.
- A verified subset of transport modes, beginning with the best-supported modes.
- Stop/station coordinates and stable IDs.
- Route patterns and directed adjacent-stop connections where source data supports them.
- Explicit transfer records for validated inter-line/inter-mode changes.
- Data provenance and generation metadata.

### Gameplay

- Single-player.
- Daily challenge or a local seeded challenge equivalent.
- Free Journey with reachable start/end pair.
- Start and destination markers.
- Select-next-stop route construction.
- Undo, reset and submit.
- Route validity checks.
- Transfer counting.
- A simple transparent scoring formula.
- Results screen with route details.

### Interface

- Desktop-first web app.
- Real geographic base map with readable, simplified transit overlay.
- Transport-mode legend and filters.
- Loading, empty, error and no-route states.
- Basic responsive behavior; mobile is not a release target yet.

### Engineering

- Pure graph, routing and scoring packages.
- Static versioned game data at runtime.
- Unit tests for domain logic.
- Integration tests for data normalization and graph construction using fixtures.
- Type checking and lint in CI.

## 3. Should include if low cost

- A small curated set of scenario missions.
- Keyboard shortcuts for undo/reset and accessible focus states.
- Local best score for daily challenge.
- A short tutorial overlay.
- A challenge seed displayed in a details panel for reproducibility.

## 4. Explicitly excluded

- Account creation and cloud profiles.
- Online leaderboard.
- Multiplayer or asynchronous competition.
- Real-time vehicle positions.
- Live timetable-based journey planning.
- Fare or İzmirim Kart calculations.
- Passenger volume/crowding simulation.
- BİSİM as a full gameplay mode, unless data quality is proven and it is accepted as a separate milestone.
- Other cities.
- Native mobile apps.
- Steam packaging and store release.
- Procedural city generation.
- AI-generated challenges at runtime.

## 5. MVP acceptance criteria

The MVP is accepted only when all conditions below are met:

1. The app loads a versioned İzmir data package without making live source API calls in the game loop.
2. Every active stop has a stable ID and valid geographic coordinates.
3. Every active route edge is traceable to a source pattern or explicitly reviewed transfer rule.
4. A generated challenge always has at least one known valid solution.
5. The player can build a route by selecting valid adjacent connections.
6. The engine rejects disconnected or directionally invalid sequences.
7. Transfer counts are deterministic and tested.
8. The scoring explanation matches the actual calculation.
9. The same challenge seed + dataset version + ruleset version produces the same task and baseline result.
10. Core gameplay can be completed without an account or location permission.
11. No UI copy claims live accuracy or official affiliation.
12. Unit, integration and UI smoke tests pass in CI.

## 6. MVP validation questions

- Can a first-time player complete a task without a developer explaining the controls?
- Is selecting the next stop satisfying, or does it feel like filling out a form?
- Are there enough meaningful route choices?
- Does the score reward clever routes rather than only route length?
- Is the map legible when bus, metro, tram, İZBAN and ferry layers overlap?
- Do players want another task after completing the first one?

## 7. Scope change process

Any proposed feature that adds backend, account, network dependency, live data, another city or another transport mode must include:

- User problem solved.
- Data dependency and confidence.
- UX impact.
- Maintenance cost.
- Test impact.
- Explicit decision record update.
