# Routing Engine

The engine in [`src/routing/`](../src/routing) and [`src/graph/`](../src/graph) answers three questions:

1. **Validity:** is this exact sequence of moves possible, and does it obey the task?
2. **Best routes:** what is the best this network allows under the same rules?
3. **Options:** what can the player do next?

A player's route is checked against graph edges, never against the line drawn on the map.

## 1. The graph

A directed graph that may hold several edges between the same two stops. Types and cost bases are described in the [Domain Model](DOMAIN_MODEL.md#3-the-graph).

- A route edge joins neighbouring stops of one pattern, in that pattern's direction. The reverse exists only if the source has a reverse pattern.
- A transfer edge comes from the reviewed registry. Being close is not enough.

`make dataset-build` validates the graph and records its size, isolated stops and connected parts in the bundle. The current one has 307 stops, 422 route edges and 32 transfer edges. 12 stops have no edges because the sources give no usable connection for them.

## 2. Transfers

`countTransfers` counts a change of route between two rides. Staying on the same route adds nothing, and the walk itself is not counted separately.

## 3. Functions

| Function | Use |
|---|---|
| `findReachableStops` | Which stops can be reached (breadth-first search) |
| Shortest path | Cheapest route for one cost (Dijkstra) |
| `validatePlayerRoute` | Checks a submitted route and recomputes its cost and transfers |
| `listMoveOptions`, `extendRide` | The player's next moves, with forced stretches ridden to the next choice (D-016) |
| `findConstrainedSolutions` (`src/challenges/solver.ts`) | Best routes under the task's rules, as a Pareto front of cost against transfers |

## 4. Validation

`validatePlayerRoute` takes edge IDs and the task's constraints. It checks that:

- the start, destination and every edge exist;
- the route starts and ends in the right places and is connected;
- modes, closed stops, required stops and the transfer limit are respected;
- no unverified transfer is used.

It returns every error found, each with a code, so the interface can explain it. Costs and scores passed in from outside are never trusted.

## 5. Costs

Every ride has a cost in seconds with its basis. A transfer carries a game value, not a measured walking time, because no source publishes one. The interface shows times as "~" estimates and never presents a transfer's game value as minutes.

There is no waiting time and no timetable: the game has no clock.

## 6. Determinism

- Edges and options have a stable order.
- Equal costs are decided by fixed rules.
- Routing uses no randomness and no clock.

## 7. Tests

The suites cover one-way segments, parallel services, disconnected parts, unknown IDs, rejected transfers, equal-cost ties, every constraint and repeated runs. All 30 campaign levels are solved both by the solver and through the list the player sees.

## 8. Not built

Timetable-dependent routing and K-shortest paths. Neither has a game rule that needs it.
