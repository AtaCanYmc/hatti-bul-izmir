import type { GraphEdge, TransportGraph } from "../graph/index.js";
import type { RouteConstraintSet } from "../routing/index.js";
import type { TransitMode } from "../transit-schema/index.js";

export interface ConstrainedSolution {
  stopIds: string[];
  edges: GraphEdge[];
  totalCost: number;
  transferCount: number;
  usedModes: TransitMode[];
}

export interface ConstrainedSearchOptions {
  maxSolutions?: number;
  maxExpansions?: number;
}

interface SearchNode {
  stopId: string;
  lastRouteId: string | null;
  transfers: number;
  waypointMask: number;
  cost: number;
  edge: GraphEdge | null;
  parent: SearchNode | null;
  depth: number;
  key: string;
}

function compareNodes(a: SearchNode, b: SearchNode): number {
  if (a.cost !== b.cost) return a.cost - b.cost;
  if (a.transfers !== b.transfers) return a.transfers - b.transfers;
  return a.key.localeCompare(b.key);
}

class MinHeap {
  private items: SearchNode[] = [];

  public get size(): number {
    return this.items.length;
  }

  public push(node: SearchNode): void {
    this.items.push(node);
    let idx = this.items.length - 1;
    while (idx > 0) {
      const parentIdx = (idx - 1) >> 1;
      if (compareNodes(this.items[idx]!, this.items[parentIdx]!) >= 0) break;
      const tmp = this.items[idx]!;
      this.items[idx] = this.items[parentIdx]!;
      this.items[parentIdx] = tmp;
      idx = parentIdx;
    }
  }

  public pop(): SearchNode | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0]!;
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      let idx = 0;
      const len = this.items.length;
      while (true) {
        const left = idx * 2 + 1;
        const right = left + 1;
        let smallest = idx;
        if (left < len && compareNodes(this.items[left]!, this.items[smallest]!) < 0) {
          smallest = left;
        }
        if (right < len && compareNodes(this.items[right]!, this.items[smallest]!) < 0) {
          smallest = right;
        }
        if (smallest === idx) break;
        const tmp = this.items[idx]!;
        this.items[idx] = this.items[smallest]!;
        this.items[smallest] = tmp;
        idx = smallest;
      }
    }
    return top;
  }
}

function hasVisited(node: SearchNode | null, stopId: string): boolean {
  let cur = node;
  while (cur !== null) {
    if (cur.stopId === stopId) return true;
    cur = cur.parent;
  }
  return false;
}

function reconstructEdges(node: SearchNode): GraphEdge[] {
  const edges: GraphEdge[] = [];
  let cur: SearchNode | null = node;
  while (cur !== null && cur.edge !== null) {
    edges.push(cur.edge);
    cur = cur.parent;
  }
  edges.reverse();
  return edges;
}

/**
 * Constraint-aware state-space solver using a binary min-heap and parent-pointer path tracking.
 * Supports allowedModes, forbiddenStopIds, allowUnverifiedTransfers, maxTransfers, and requiredStopIds.
 */
export function findConstrainedSolutions(
  graph: TransportGraph,
  constraints: RouteConstraintSet,
  options: ConstrainedSearchOptions = {},
): { solutions: ConstrainedSolution[]; paretoFront: ConstrainedSolution[] } {
  const maxSolutions = options.maxSolutions ?? 4;
  const maxExpansions = options.maxExpansions ?? 4000;

  const forbidden = new Set(constraints.forbiddenStopIds ?? []);
  const allowedModes = constraints.allowedModes ? new Set(constraints.allowedModes) : null;
  const allowUnverified = constraints.allowUnverifiedTransfers ?? false;
  const maxTransfers = constraints.maxTransfers ?? 8;
  const requiredStops = constraints.requiredStopIds ?? [];
  const fullMask = requiredStops.length > 0 ? (1 << requiredStops.length) - 1 : 0;

  if (
    !graph.nodes.has(constraints.startStopId) ||
    !graph.nodes.has(constraints.targetStopId) ||
    forbidden.has(constraints.startStopId) ||
    forbidden.has(constraints.targetStopId)
  ) {
    return { solutions: [], paretoFront: [] };
  }

  const reqIndex = new Map<string, number>();
  requiredStops.forEach((id, idx) => reqIndex.set(id, idx));

  const initMask = reqIndex.has(constraints.startStopId)
    ? 1 << reqIndex.get(constraints.startStopId)!
    : 0;

  const heap = new MinHeap();
  heap.push({
    stopId: constraints.startStopId,
    lastRouteId: null,
    transfers: 0,
    waypointMask: initMask,
    cost: 0,
    edge: null,
    parent: null,
    depth: 0,
    key: "",
  });

  const settledCountByState = new Map<string, number>();
  const solutions: ConstrainedSolution[] = [];
  const seenEdgeSignatures = new Set<string>();
  let expansions = 0;

  while (heap.size > 0 && solutions.length < maxSolutions && expansions < maxExpansions) {
    const cur = heap.pop()!;
    expansions += 1;

    if (cur.stopId === constraints.targetStopId && cur.waypointMask === fullMask) {
      const edges = reconstructEdges(cur);
      const sig = edges.map((e) => e.id).join("|");
      if (!seenEdgeSignatures.has(sig)) {
        seenEdgeSignatures.add(sig);
        const usedModes = Array.from(
          new Set(
            edges
              .filter((e): e is Extract<GraphEdge, { kind: "route" }> => e.kind === "route")
              .map((e) => e.mode),
          ),
        ).sort((a, b) => a.localeCompare(b));

        solutions.push({
          stopIds: [constraints.startStopId, ...edges.map((e) => e.to)],
          edges,
          totalCost: cur.cost,
          transferCount: cur.transfers,
          usedModes,
        });
      }
      continue;
    }

    const stateId = `${cur.stopId}|${cur.lastRouteId ?? ""}|${cur.transfers}|${cur.waypointMask}`;
    const settledCount = settledCountByState.get(stateId) ?? 0;
    if (settledCount >= maxSolutions) {
      continue;
    }
    settledCountByState.set(stateId, settledCount + 1);

    const outEdges = graph.outgoing.get(cur.stopId) ?? [];
    for (const edge of outEdges) {
      if (forbidden.has(edge.to) || hasVisited(cur, edge.to)) {
        continue;
      }
      if (edge.kind === "route" && allowedModes && !allowedModes.has(edge.mode)) {
        continue;
      }
      if (
        edge.kind === "transfer" &&
        !allowUnverified &&
        edge.verificationStatus === "unverified_manual"
      ) {
        continue;
      }

      let nextTransfers = cur.transfers;
      let nextLastRoute = cur.lastRouteId;
      if (edge.kind === "route") {
        if (cur.lastRouteId !== null && edge.routeId !== cur.lastRouteId) {
          nextTransfers += 1;
        }
        nextLastRoute = edge.routeId;
      }

      if (nextTransfers > maxTransfers) {
        continue;
      }

      const nextMask = reqIndex.has(edge.to)
        ? cur.waypointMask | (1 << reqIndex.get(edge.to)!)
        : cur.waypointMask;
      const nextCost = cur.cost + edge.cost.value;
      const nextStateId = `${edge.to}|${nextLastRoute ?? ""}|${nextTransfers}|${nextMask}`;
      if ((settledCountByState.get(nextStateId) ?? 0) >= maxSolutions) {
        continue;
      }

      heap.push({
        stopId: edge.to,
        lastRouteId: nextLastRoute,
        transfers: nextTransfers,
        waypointMask: nextMask,
        cost: nextCost,
        edge,
        parent: cur,
        depth: cur.depth + 1,
        key: cur.key ? `${cur.key}|${edge.id}` : edge.id,
      });
    }
  }

  const paretoFront = solutions.filter(
    (cand) =>
      !solutions.some(
        (other) =>
          other !== cand &&
          other.totalCost <= cand.totalCost &&
          other.transferCount <= cand.transferCount &&
          (other.totalCost < cand.totalCost || other.transferCount < cand.transferCount),
      ),
  );

  return { solutions, paretoFront };
}

/**
 * Solves a challenge under all of its constraints (modes, waypoints, closures,
 * transfer limit). `reference` is the route the generator used for
 * `challenge.baseline`, so the drawn reference always matches the scored one.
 */
export function solveChallenge(
  graph: TransportGraph,
  challenge: {
    startStopId: string;
    destinationStopId: string;
    constraints: Omit<RouteConstraintSet, "startStopId" | "targetStopId">;
  },
): { reference: ConstrainedSolution | null; paretoFront: ConstrainedSolution[] } {
  const { solutions, paretoFront } = findConstrainedSolutions(graph, {
    ...challenge.constraints,
    startStopId: challenge.startStopId,
    targetStopId: challenge.destinationStopId,
  });
  return { reference: solutions[0] ?? null, paretoFront };
}
