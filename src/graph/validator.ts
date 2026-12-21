import type { TransitMode } from "../transit-schema/index.js";
import type {
  ConnectedComponentSummary,
  GraphValidationIssue,
  GraphValidationReport,
  TransportGraph,
} from "./types.js";

const ALL_MODES: readonly TransitMode[] = ["bus", "metro", "tram", "rail", "ferry"];

function createEmptyModeCounts(): Record<TransitMode, { nodes: number; routeEdges: number }> {
  return {
    bus: { nodes: 0, routeEdges: 0 },
    metro: { nodes: 0, routeEdges: 0 },
    tram: { nodes: 0, routeEdges: 0 },
    rail: { nodes: 0, routeEdges: 0 },
    ferry: { nodes: 0, routeEdges: 0 },
  };
}

/**
 * Validates structural invariants of a TransportGraph and computes reachability/connectivity metrics.
 */
export function validateTransportGraph(graph: TransportGraph): GraphValidationReport {
  const errors: GraphValidationIssue[] = [];
  const warnings: GraphValidationIssue[] = [];
  const modeCounts = createEmptyModeCounts();

  for (const node of graph.nodes.values()) {
    if (ALL_MODES.includes(node.stop.mode)) {
      modeCounts[node.stop.mode].nodes += 1;
    }
  }

  const edgeIds = new Set<string>();
  let routeEdgeCount = 0;
  let transferEdgeCount = 0;

  for (const edge of graph.edges) {
    if (edgeIds.has(edge.id)) {
      errors.push({
        code: "DUPLICATE_EDGE_ID",
        entityId: edge.id,
        message: `Duplicate edge ID "${edge.id}"`,
      });
    }
    edgeIds.add(edge.id);

    if (edge.from === edge.to) {
      errors.push({
        code: "SELF_EDGE",
        entityId: edge.id,
        message: `Edge "${edge.id}" connects stop "${edge.from}" to itself`,
      });
    }

    if (!graph.nodes.has(edge.from)) {
      errors.push({
        code: "DANGLING_FROM_NODE",
        entityId: edge.id,
        message: `Edge "${edge.id}" references missing from-node "${edge.from}"`,
      });
    }

    if (!graph.nodes.has(edge.to)) {
      errors.push({
        code: "DANGLING_TO_NODE",
        entityId: edge.id,
        message: `Edge "${edge.id}" references missing to-node "${edge.to}"`,
      });
    }

    if (!Number.isFinite(edge.cost.value) || edge.cost.value < 0) {
      errors.push({
        code: "INVALID_EDGE_COST",
        entityId: edge.id,
        message: `Edge "${edge.id}" has invalid cost value ${String(edge.cost.value)}`,
      });
    }

    if (edge.kind === "route") {
      routeEdgeCount += 1;
      modeCounts[edge.mode].routeEdges += 1;
    } else {
      transferEdgeCount += 1;
    }
  }

  const isolatedStopIds: string[] = [];
  const sourceOnlyStopIds: string[] = [];
  const sinkOnlyStopIds: string[] = [];

  const sortedNodeIds = Array.from(graph.nodes.keys()).sort((a, b) => a.localeCompare(b));
  for (const stopId of sortedNodeIds) {
    const outCount = graph.outgoing.get(stopId)?.length ?? 0;
    const inCount = graph.incoming.get(stopId)?.length ?? 0;

    if (outCount === 0 && inCount === 0) {
      isolatedStopIds.push(stopId);
    } else if (outCount > 0 && inCount === 0) {
      sourceOnlyStopIds.push(stopId);
    } else if (outCount === 0 && inCount > 0) {
      sinkOnlyStopIds.push(stopId);
    }
  }

  if (isolatedStopIds.length > 0) {
    warnings.push({
      code: "ISOLATED_STOPS_PRESENT",
      message: `${isolatedStopIds.length} stop(s) have no incoming or outgoing edges`,
    });
  }

  // Compute weakly connected components deterministically using BFS on undirected projection
  const undirectedNeighbors = new Map<string, Set<string>>();
  for (const stopId of sortedNodeIds) {
    undirectedNeighbors.set(stopId, new Set());
  }
  for (const edge of graph.edges) {
    if (graph.nodes.has(edge.from) && graph.nodes.has(edge.to)) {
      undirectedNeighbors.get(edge.from)!.add(edge.to);
      undirectedNeighbors.get(edge.to)!.add(edge.from);
    }
  }

  const visited = new Set<string>();
  const rawComponents: string[][] = [];

  for (const startId of sortedNodeIds) {
    if (visited.has(startId)) {
      continue;
    }
    const members: string[] = [];
    const queue: string[] = [startId];
    visited.add(startId);

    for (let head = 0; head < queue.length; head++) {
      const current = queue[head]!;
      members.push(current);
      const neighbors = Array.from(undirectedNeighbors.get(current) ?? []).sort((a, b) =>
        a.localeCompare(b),
      );
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    members.sort((a, b) => a.localeCompare(b));
    rawComponents.push(members);
  }

  rawComponents.sort(
    (a, b) => b.length - a.length || (a[0] ?? "").localeCompare(b[0] ?? ""),
  );

  const components: ConnectedComponentSummary[] = rawComponents.map((members, idx) => ({
    id: idx + 1,
    size: members.length,
    sampleStopIds: members.slice(0, 5),
  }));

  if (components.length > 1) {
    warnings.push({
      code: "MULTIPLE_CONNECTED_COMPONENTS",
      message: `Graph has ${components.length} weakly connected components (largest: ${components[0]?.size ?? 0} stops)`,
    });
  }

  return {
    valid: errors.length === 0,
    datasetVersion: graph.datasetVersion,
    nodeCount: graph.nodes.size,
    routeEdgeCount,
    transferEdgeCount,
    modeCounts,
    isolatedStopIds,
    sourceOnlyStopIds,
    sinkOnlyStopIds,
    weaklyConnectedComponents: {
      count: components.length,
      largestSize: components[0]?.size ?? 0,
      components,
    },
    errors,
    warnings,
  };
}
