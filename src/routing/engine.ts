import type { GraphEdge, TransportGraph } from "../graph/index.js";
import type { TransitMode } from "../transit-schema/index.js";
import type {
  RouteConstraintSet,
  RouteFilterOptions,
  RouteValidationError,
  RouteValidationResult,
  ShortestPathResult,
} from "./types.js";

function isEdgeAllowed(
  edge: GraphEdge,
  allowedModesSet: ReadonlySet<TransitMode> | null,
  forbiddenStopsSet: ReadonlySet<string>,
  allowUnverifiedTransfers: boolean,
): boolean {
  if (forbiddenStopsSet.has(edge.from) || forbiddenStopsSet.has(edge.to)) {
    return false;
  }
  if (edge.kind === "route") {
    if (allowedModesSet && !allowedModesSet.has(edge.mode)) {
      return false;
    }
    return true;
  }
  if (!allowUnverifiedTransfers && edge.verificationStatus === "unverified_manual") {
    return false;
  }
  return true;
}

/**
 * Deterministic transfer counting policy:
 * Counts a change of routeId between consecutive in-vehicle route legs as 1 transfer.
 * Same-route continuation counts as 0 transfers; explicit transfer edges between legs do not double-count.
 */
export function countTransfers(edges: readonly GraphEdge[]): number {
  let transfers = 0;
  let lastRouteId: string | null = null;

  for (const edge of edges) {
    if (edge.kind === "route") {
      if (lastRouteId !== null && edge.routeId !== lastRouteId) {
        transfers += 1;
      }
      lastRouteId = edge.routeId;
    }
  }

  return transfers;
}

/**
 * Deterministic BFS reachability from startStopId under optional mode/stop/transfer filters.
 */
export function findReachableStops(
  graph: TransportGraph,
  startStopId: string,
  options: RouteFilterOptions = {},
): Set<string> {
  const forbidden = new Set(options.forbiddenStopIds ?? []);
  const allowedModes = options.allowedModes ? new Set(options.allowedModes) : null;
  const allowUnverified = options.allowUnverifiedTransfers ?? false;

  const visited = new Set<string>();
  if (!graph.nodes.has(startStopId) || forbidden.has(startStopId)) {
    return visited;
  }

  visited.add(startStopId);
  const queue: string[] = [startStopId];

  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]!;
    const outEdges = graph.outgoing.get(current) ?? [];
    for (const edge of outEdges) {
      if (!isEdgeAllowed(edge, allowedModes, forbidden, allowUnverified)) {
        continue;
      }
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }

  return visited;
}

/**
 * Deterministic Dijkstra shortest-path baseline with lexical edge-ID tie-breaking.
 */
export function findShortestPath(
  graph: TransportGraph,
  startStopId: string,
  targetStopId: string,
  options: RouteFilterOptions = {},
): ShortestPathResult {
  const forbidden = new Set(options.forbiddenStopIds ?? []);
  const allowedModes = options.allowedModes ? new Set(options.allowedModes) : null;
  const allowUnverified = options.allowUnverifiedTransfers ?? false;

  const unreachable: ShortestPathResult = {
    reachable: false,
    startStopId,
    targetStopId,
    stopIds: [],
    edges: [],
    totalCost: Infinity,
    transferCount: 0,
  };

  if (
    !graph.nodes.has(startStopId) ||
    !graph.nodes.has(targetStopId) ||
    forbidden.has(startStopId) ||
    forbidden.has(targetStopId)
  ) {
    return unreachable;
  }

  if (startStopId === targetStopId) {
    return {
      reachable: true,
      startStopId,
      targetStopId,
      stopIds: [startStopId],
      edges: [],
      totalCost: 0,
      transferCount: 0,
    };
  }

  const dist = new Map<string, number>([[startStopId, 0]]);
  const pathKey = new Map<string, string>([[startStopId, ""]]);
  const prevEdge = new Map<string, GraphEdge>();
  const settled = new Set<string>();

  while (true) {
    let current: string | null = null;
    let bestDist = Infinity;
    let bestKey = "";

    for (const [nodeId, d] of dist.entries()) {
      if (settled.has(nodeId)) {
        continue;
      }
      const key = pathKey.get(nodeId) ?? "";
      if (
        d < bestDist ||
        (d === bestDist && (current === null || key.localeCompare(bestKey) < 0))
      ) {
        bestDist = d;
        bestKey = key;
        current = nodeId;
      }
    }

    if (current === null || !Number.isFinite(bestDist)) {
      break;
    }

    settled.add(current);
    if (current === targetStopId) {
      break;
    }

    const outEdges = graph.outgoing.get(current) ?? [];
    for (const edge of outEdges) {
      if (!isEdgeAllowed(edge, allowedModes, forbidden, allowUnverified)) {
        continue;
      }
      if (settled.has(edge.to)) {
        continue;
      }
      const candidateDist = bestDist + edge.cost.value;
      const candidateKey = bestKey ? `${bestKey}|${edge.id}` : edge.id;
      const existingDist = dist.get(edge.to) ?? Infinity;
      const existingKey = pathKey.get(edge.to) ?? "";

      if (
        candidateDist < existingDist ||
        (candidateDist === existingDist && candidateKey.localeCompare(existingKey) < 0)
      ) {
        dist.set(edge.to, candidateDist);
        pathKey.set(edge.to, candidateKey);
        prevEdge.set(edge.to, edge);
      }
    }
  }

  if (!settled.has(targetStopId)) {
    return unreachable;
  }

  const edges: GraphEdge[] = [];
  let cursor = targetStopId;
  while (cursor !== startStopId) {
    const edge = prevEdge.get(cursor);
    if (!edge) {
      return unreachable;
    }
    edges.push(edge);
    cursor = edge.from;
  }
  edges.reverse();

  const stopIds = [startStopId, ...edges.map((e) => e.to)];
  return {
    reachable: true,
    startStopId,
    targetStopId,
    stopIds,
    edges,
    totalCost: dist.get(targetStopId) ?? 0,
    transferCount: countTransfers(edges),
  };
}

/**
 * Validates a player-submitted sequence of edge IDs against the canonical TransportGraph
 * and challenge constraints. Recomputes all costs and transfers from the graph.
 */
export function validatePlayerRoute(
  graph: TransportGraph,
  edgeIds: readonly string[],
  constraints: RouteConstraintSet,
): RouteValidationResult {
  const errors: RouteValidationError[] = [];
  const forbidden = new Set(constraints.forbiddenStopIds ?? []);
  const allowedModes = constraints.allowedModes ? new Set(constraints.allowedModes) : null;
  const allowUnverified = constraints.allowUnverifiedTransfers ?? false;

  const edgeById = new Map<string, GraphEdge>();
  for (const edge of graph.edges) {
    edgeById.set(edge.id, edge);
  }

  if (!graph.nodes.has(constraints.startStopId)) {
    errors.push({
      code: "UNKNOWN_START_STOP",
      message: `Start stop "${constraints.startStopId}" does not exist in graph`,
    });
  }
  if (!graph.nodes.has(constraints.targetStopId)) {
    errors.push({
      code: "UNKNOWN_TARGET_STOP",
      message: `Target stop "${constraints.targetStopId}" does not exist in graph`,
    });
  }

  const resolvedEdges: GraphEdge[] = [];
  for (let i = 0; i < edgeIds.length; i++) {
    const edgeId = edgeIds[i]!;
    const edge = edgeById.get(edgeId);
    if (!edge) {
      errors.push({
        code: "UNKNOWN_EDGE_ID",
        message: `Edge "${edgeId}" does not exist in graph`,
        edgeIndex: i,
      });
      continue;
    }
    resolvedEdges.push(edge);

    if (edge.kind === "route" && allowedModes && !allowedModes.has(edge.mode)) {
      errors.push({
        code: "DISALLOWED_MODE",
        message: `Mode "${edge.mode}" on edge "${edge.id}" is not allowed by challenge constraints`,
        edgeIndex: i,
      });
    }
    if (
      edge.kind === "transfer" &&
      !allowUnverified &&
      edge.verificationStatus === "unverified_manual"
    ) {
      errors.push({
        code: "UNVERIFIED_TRANSFER_REJECTED",
        message: `Transfer edge "${edge.id}" is unverified_manual and not allowed`,
        edgeIndex: i,
      });
    }
  }

  const stopIds: string[] = [];
  if (resolvedEdges.length === 0) {
    if (graph.nodes.has(constraints.startStopId)) {
      stopIds.push(constraints.startStopId);
    }
    if (edgeIds.length === 0 && constraints.startStopId !== constraints.targetStopId) {
      errors.push({
        code: "EMPTY_ROUTE",
        message: `Route is empty but start "${constraints.startStopId}" differs from target "${constraints.targetStopId}"`,
      });
    }
  } else {
    const first = resolvedEdges[0]!;
    if (first.from !== constraints.startStopId) {
      errors.push({
        code: "INVALID_START_STOP",
        message: `Route starts at "${first.from}" instead of "${constraints.startStopId}"`,
        edgeIndex: 0,
      });
    }
    stopIds.push(first.from);

    for (let i = 0; i < resolvedEdges.length; i++) {
      const edge = resolvedEdges[i]!;
      if (i > 0) {
        const prev = resolvedEdges[i - 1]!;
        if (edge.from !== prev.to) {
          errors.push({
            code: "DISCONNECTED_ROUTE",
            message: `Edge "${edge.id}" starts at "${edge.from}" but previous edge ended at "${prev.to}"`,
            edgeIndex: i,
          });
        }
      }
      stopIds.push(edge.to);
    }

    const last = resolvedEdges[resolvedEdges.length - 1]!;
    if (last.to !== constraints.targetStopId) {
      errors.push({
        code: "INVALID_TARGET_STOP",
        message: `Route ends at "${last.to}" instead of "${constraints.targetStopId}"`,
        edgeIndex: resolvedEdges.length - 1,
      });
    }
  }

  const visitedStops = new Set<string>();
  let hasCycle = false;
  for (const stopId of stopIds) {
    if (visitedStops.has(stopId)) {
      hasCycle = true;
    }
    visitedStops.add(stopId);
    if (forbidden.has(stopId)) {
      errors.push({
        code: "FORBIDDEN_STOP_VISITED",
        message: `Route visits forbidden stop "${stopId}"`,
        stopId,
      });
    }
  }

  for (const reqStop of constraints.requiredStopIds ?? []) {
    if (!visitedStops.has(reqStop)) {
      errors.push({
        code: "MISSING_REQUIRED_STOP",
        message: `Route does not visit required stop "${reqStop}"`,
        stopId: reqStop,
      });
    }
  }

  const transferCount = countTransfers(resolvedEdges);
  if (constraints.maxTransfers !== undefined && transferCount > constraints.maxTransfers) {
    errors.push({
      code: "MAX_TRANSFERS_EXCEEDED",
      message: `Route has ${transferCount} transfer(s), exceeding maxTransfers (${constraints.maxTransfers})`,
    });
  }

  const totalCost = resolvedEdges.reduce((sum, e) => sum + e.cost.value, 0);
  const usedModes = Array.from(
    new Set(
      resolvedEdges
        .filter((e): e is Extract<GraphEdge, { kind: "route" }> => e.kind === "route")
        .map((e) => e.mode),
    ),
  ).sort((a, b) => a.localeCompare(b));

  return {
    valid: errors.length === 0,
    errors,
    stopIds,
    edges: resolvedEdges,
    totalCost,
    transferCount,
    usedModes,
    hasCycle,
  };
}
