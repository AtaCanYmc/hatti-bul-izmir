# Challenges and Scoring

## 1. Challenge structure

A challenge is a deterministic, versioned problem definition.

```ts
export interface Challenge {
  id: string;
  mode: "daily" | "free_journey" | "scenario";
  cityId: "izmir";
  datasetVersion: string;
  rulesetVersion: string;
  generatorVersion: string;
  seed: string;
  startStopId: string;
  destinationStopId: string;
  constraints: ChallengeConstraint[];
  target?: ChallengeTarget;
  createdAt: string;
}
```

Challenge IDs should be derived or stored consistently. `createdAt` is metadata; deterministic gameplay must depend on the seed and versioned inputs, not the current clock.

## 2. Constraint types

Initial candidates:

- `max_transfers`
- `max_game_cost`
- `required_modes`
- `forbidden_modes`
- `required_stops`
- `forbidden_stops`
- `max_route_edges`

Only add a constraint once it has UI representation, engine validation and tests.

## 3. Challenge generation

1. Select active dataset and mode set.
2. Compute eligible connected components.
3. Select a start and destination from the same eligible component.
4. Exclude pairs that are too close/easy or too hard according to calibrated thresholds.
5. Run the baseline solver to verify at least one valid solution.
6. Evaluate difficulty signals and assign a tier.
7. Create the challenge with fixed seed and version metadata.
8. Persist or publish the challenge definition for the daily period.

Never choose two random stops independently and assume a path exists.

## 4. Avoiding bad challenges

Reject a candidate when:

- no valid path exists;
- every solution violates a proposed hard constraint;
- the best route is a trivial single edge when the challenge expects a puzzle;
- the task requires an inactive or unverified edge;
- mode diversity is requested but impossible;
- the result is too similar to recent challenges, if repetition tracking is enabled.

Challenge validation should be a testable build-time process, not only a runtime assumption.

## 5. Daily challenge fairness

- Use `Europe/Istanbul` as the initial daily reset timezone.
- Pin the dataset version, ruleset version and generator version.
- Store the challenge seed.
- Do not silently change the daily challenge after publication.
- If an upstream data error invalidates a published challenge, mark it invalid and explain the issue rather than secretly replacing its answer.

Online leaderboard is not part of MVP, but this versioning design preserves a path to fair competition later.

## 6. Free Journey

Free Journey can use a random seed per session. It should still select reachable pairs and show whether costs are exact, estimated or game-balanced. A player should be able to choose a preferred transport-mode subset if the selected subgraph remains connected.

## 7. Scoring philosophy

First evaluate hard constraints. A route that violates a hard condition cannot receive a successful completion score.

Then calculate a transparent score based on a small number of components:

- base completion points;
- route-efficiency bonus;
- transfer-efficiency bonus;
- required-mode bonus;
- time/game-cost budget bonus;
- optional exploration bonus.

Avoid hidden weights. The results UI should explain each component.

## 8. Example scoring model (tuning placeholder)

The values below are provisional game-design parameters, not final balance:

```text
score = completionBase
      + efficiencyBonus
      + transferBonus
      + objectiveBonus
      + explorationBonus
      - softPenalty
```

Suggested first test values:

| Component | Provisional value |
|---|---:|
| Valid completion | 100 |
| Meets all optional objectives | up to +40 |
| Better-than-baseline efficiency | up to +30 |
| Fewer transfers than target | up to +20 |
| Meaningful exploration/required mode | up to +10 |
| Soft inefficiency penalty | up to -30 |

These numbers must be calibrated with test players and should not be treated as committed balance.

## 9. Baseline and optimality language

The engine may compute a baseline route under a specified objective. Distinguish:

- `knownValidRoute`: a valid solution exists.
- `bestKnownRoute`: best route found by a specified algorithm/objective.
- `optimalRoute`: use only when the algorithm and objective guarantee optimality for the relevant search space.

Do not say “fastest” unless the objective represents defensible travel time and the model includes the required operational constraints.

## 10. Tie-breaking and score reproducibility

- Scores are pure functions of route, challenge, dataset version, scoring version and the play context (undo count, D-021). `SCORING_VERSION` versions the score rules apart from `RULESET_VERSION`, which seeds puzzle generation.
- Mastery uses the route score without the planning bonus (`routeScore`), so it depends on the route only.
- Rounding occurs once at a documented stage.
- Equivalent routes have deterministic ordering.
- The result record stores metrics and component breakdown, not only a total score.
