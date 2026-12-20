# Routing Engine

## 1. Purpose

The routing engine answers two different questions:

1. **Feasibility:** Is this exact sequence of movements valid in the active transport graph?
2. **Optimization:** What are the best known routes under a defined cost and constraint set?

These must be separate operations. A player's route is validated against real graph edges, not against a route line drawn on the map.

## 2. Graph model

Represent the playable network as a directed, weighted, multi-edge graph:

- Node: stop/platform-level location.
- Route edge: movement between consecutive stops on one route pattern.
- Transfer edge: a verified passenger transfer between stops/platforms.
- Multiple edges may connect the same pair of nodes through different routes or modes.
- Direction is explicit.

Do not collapse everything into one undirected stop graph. A ferry route, rail direction and bus route pattern may have different service semantics.

## 3. Edge types

```ts
export type GraphEdge = RouteEdge | TransferEdge;

export interface RouteEdge {
  id: string;
  kind: "route";
  from: string;
  to: string;
  routeId: string;
  routePatternId: string;
  mode: TransportMode;
  sequenceIndex: number;
  cost: EdgeCost;
}

export interface TransferEdge {
  id: string;
  kind: "transfer";
  from: string;
  to: string;
  transferType: string;
  cost: EdgeCost;
}

export interface EdgeCost {
  value: number;
  unit: "minutes" | "game_points" | "edge_cost";
  basis: "source" | "estimate" | "game_balance";
}
```

The final types should align with `DOMAIN_MODEL.md`; this illustrative code focuses on graph needs.

## 4. Direction and route patterns

A route pattern contains an ordered stop sequence for one direction/service pattern. Build directed edges between adjacent entries. Do not infer a reverse pattern merely because the same stops exist. If the source supplies a separate reverse direction, build that pattern independently.

## 5. Transfers

A transfer is an explicit movement and may have its own cost. Possible classes:

- Same station / same interchange.
- Platform change.
- Walking connection between distinct stops.
- Terminal or pier connection.

A transfer can be directional if the physical or operational path is directional. Proximity is only useful for identifying candidates.

Transfer count should normally increase when a player changes route/service. Whether changing transport mode within the same station counts as a transfer is a game rule and must be explicit. The initial recommendation is to count a change of route/service as a transfer, with a same-route continuation not counting.

## 6. Algorithms

### MVP

- BFS/connected-component analysis for reachability and challenge candidate selection where costs do not matter.
- Dijkstra for a single non-negative cost (for example, game cost or defensible static time estimate).
- Exact route-sequence validation for player submissions.

### Later

- K-shortest loopless path algorithm for alternative routes.
- Multi-criteria or Pareto route search when time, transfers and mode requirements compete.
- Time-dependent shortest path when reliable departure/arrival schedules and service calendars are modeled.

Do not implement a complex multi-criteria algorithm until a concrete game mechanic requires it.

## 7. Cost model

A route objective can combine:

- in-vehicle cost;
- transfer cost;
- waiting cost if schedule data supports it;
- walking cost if verified transfer distances exist;
- game-specific penalties or bonuses.

Never add costs with incompatible units without converting them through an explicit objective function. Keep the raw components available for result explanations.

For MVP, a simple objective may use edge count or a normalized game cost. The UI must call it “game cost” unless the inputs support a real-world time claim.

## 8. Player route validation

Input: ordered list of selected node/edge IDs and selected challenge constraints.

Validation steps:

1. First node equals challenge start.
2. Last node equals challenge destination.
3. Every adjacent pair resolves to a valid directed edge.
4. Each edge belongs to an active route/transfer in the selected dataset.
5. Unverified edges are rejected unless task rules explicitly permit them.
6. Transport-mode restrictions are checked.
7. Transfer count is calculated using the documented transfer policy.
8. Required waypoint and forbidden-node rules are checked.
9. Cost is accumulated using the edge's declared basis.
10. Return structured validation output with errors and metrics.

Do not trust client-provided costs or scores. Recompute from the canonical dataset and game rules.

## 9. Deterministic behavior

- Stable ordering of adjacency lists.
- Stable tie-breaking for equal costs (for example, edge ID lexical order after primary objective).
- Fixed numeric precision/rounding rules.
- Seeded challenge generation.
- No randomness in route validation or scoring.

## 10. Performance

Initial İzmir dataset scale should be manageable in browser memory, but measure actual counts before optimizing. Use adjacency indexes for routing. Avoid scanning all edges for every player click. Precompute connected components and optional shortest-path baselines during dataset generation when appropriate.

## 11. Required tests

- Disconnected graph.
- One-way segment and invalid reverse move.
- Multiple services connecting the same stops.
- Transfer between different modes.
- Transfer candidate rejected when not verified.
- Route loop and repeated nodes.
- Start equals destination.
- Missing stop/edge IDs.
- Equal-cost path tie behavior.
- Challenge constraints over otherwise valid route.
- Deterministic output across repeated runs.
