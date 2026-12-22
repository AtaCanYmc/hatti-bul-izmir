import type { GraphEdge, TransportGraph } from "../graph/index.js";

export interface RideStopRules {
  /** Stops already on the player's route: never offered again (a revisit is always penalized; undo exists). */
  visitedStopIds: ReadonlySet<string>;
  /** Stops where a ride always ends so the player decides there (destination, waypoints). */
  haltStopIds: ReadonlySet<string>;
  /** Closed stops: offered but marked closed, never entered by a ride. */
  closedStopIds?: ReadonlySet<string>;
}

export interface MoveOption {
  /** First edge is the player's choice; the rest is the forced ride along the same line. */
  edges: GraphEdge[];
  /** The first edge enters a closed stop. */
  closed: boolean;
}

const MAX_RIDE_EDGES = 80;

/**
 * Distinct next steps from a stop, skipping stops already on the route. Pattern copies of one
 * line (same route, same target stop) collapse into the faster one; different lines stay separate.
 */
function distinctSteps(
  graph: TransportGraph,
  at: string,
  visited: ReadonlySet<string>,
): GraphEdge[] {
  const byKey = new Map<string, GraphEdge>();
  for (const edge of graph.outgoing.get(at) ?? []) {
    if (visited.has(edge.to)) continue;
    const key = edge.kind === "route" ? `${edge.routeId}>${edge.to}` : `transfer>${edge.to}`;
    const seen = byKey.get(key);
    if (!seen || edge.cost.value < seen.cost.value) byKey.set(key, edge);
  }
  return [...byKey.values()];
}

/**
 * Extends a chosen route edge along the same line while the player has no real choice:
 * exactly one onward step, on the same route, into an open stop. Transfers, branch points,
 * closed stops and halt stops end the ride, so every edge returned is one the player
 * would have had to pick anyway; scoring sees the same edge list.
 */
export function extendRide(graph: TransportGraph, firstEdge: GraphEdge, rules: RideStopRules): GraphEdge[] {
  const ride = [firstEdge];
  if (firstEdge.kind !== "route") return ride;
  const onRide = new Set([...rules.visitedStopIds, firstEdge.from, firstEdge.to]);
  let last = firstEdge;
  while (ride.length < MAX_RIDE_EDGES) {
    if (rules.haltStopIds.has(last.to) || rules.closedStopIds?.has(last.to)) break;
    const steps = distinctSteps(graph, last.to, onRide);
    if (steps.length !== 1) break;
    const next = steps[0]!;
    if (next.kind !== "route" || next.routeId !== last.routeId || rules.closedStopIds?.has(next.to)) break;
    ride.push(next);
    onRide.add(next.to);
    last = next;
  }
  return ride;
}

/** The choices shown to the player at `atStopId`, in graph order, each already extended into a ride. */
export function listMoveOptions(
  graph: TransportGraph,
  atStopId: string,
  rules: RideStopRules,
): MoveOption[] {
  const visited = new Set([...rules.visitedStopIds, atStopId]);
  return distinctSteps(graph, atStopId, visited).map((edge) => {
    const closed = rules.closedStopIds?.has(edge.to) ?? false;
    return { edges: closed ? [edge] : extendRide(graph, edge, { ...rules, visitedStopIds: visited }), closed };
  });
}
