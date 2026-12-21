import type {
  PatternStop,
  TransitRoute,
  TransitSnapshot,
  TransitTransfer,
} from "../transit-schema/index.js";
import type {
  BuildGraphOptions,
  EdgeCost,
  GraphEdge,
  GraphNode,
  RouteEdge,
  SkippedTransferRecord,
  TransferEdge,
  TransportGraph,
} from "./types.js";

function deriveRouteEdgeCost(stop: PatternStop): EdgeCost {
  if (stop.travelTimeFromPrevSec !== null && Number.isFinite(stop.travelTimeFromPrevSec) && stop.travelTimeFromPrevSec > 0) {
    const isOfficial = stop.travelTimeOrigin === "official";
    return {
      value: stop.travelTimeFromPrevSec,
      unit: "seconds",
      basis: isOfficial ? "source_timetable" : "observed_estimate",
      isEstimated: !isOfficial,
    };
  }

  return {
    value: 1,
    unit: "game_points",
    basis: "game_balance",
    isEstimated: true,
  };
}

function deriveTransferEdgeCost(transfer: TransitTransfer): EdgeCost {
  if (transfer.walkTimeSec !== null && Number.isFinite(transfer.walkTimeSec) && transfer.walkTimeSec > 0) {
    const isOfficial = transfer.origin === "official";
    return {
      value: transfer.walkTimeSec,
      unit: "seconds",
      basis: isOfficial ? "source_timetable" : "observed_estimate",
      isEstimated: !isOfficial,
    };
  }

  return {
    value: 1,
    unit: "game_points",
    basis: "game_balance",
    isEstimated: true,
  };
}

/**
 * Builds a deterministic, directed, multi-edge canonical transport graph from a TransitSnapshot.
 * - Creates directed route edges only between consecutive stops in each RoutePattern.
 * - Never infers reverse route edges or proximity-based transfers.
 * - Excludes unverified_manual transfers and inactive stops by default.
 */
export function buildTransportGraph(
  snapshot: TransitSnapshot,
  options: BuildGraphOptions = {},
): TransportGraph {
  const includeUnverifiedTransfers = options.includeUnverifiedTransfers ?? false;
  const includeInactiveStops = options.includeInactiveStops ?? false;

  const nodes = new Map<string, GraphNode>();
  const sortedStops = [...snapshot.stops].sort((a, b) => a.id.localeCompare(b.id));
  for (const stop of sortedStops) {
    if (!includeInactiveStops && !stop.isActive) {
      continue;
    }
    nodes.set(stop.id, { id: stop.id, stop });
  }

  const routeById = new Map<string, TransitRoute>();
  for (const route of snapshot.routes) {
    routeById.set(route.id, route);
  }

  const edges: GraphEdge[] = [];

  const sortedPatterns = [...snapshot.patterns].sort((a, b) => a.id.localeCompare(b.id));
  for (const pattern of sortedPatterns) {
    const route = routeById.get(pattern.routeId);
    if (!route) {
      continue;
    }

    const orderedStops = [...pattern.stops].sort((a, b) => a.sequence - b.sequence);
    for (let i = 0; i < orderedStops.length - 1; i++) {
      const prev = orderedStops[i]!;
      const next = orderedStops[i + 1]!;
      if (!nodes.has(prev.stopId) || !nodes.has(next.stopId)) {
        continue;
      }

      const routeEdge: RouteEdge = {
        id: `route:${pattern.id}:${i}`,
        kind: "route",
        from: prev.stopId,
        to: next.stopId,
        routeId: pattern.routeId,
        patternId: pattern.id,
        mode: route.mode,
        directionId: pattern.directionId,
        sequenceIndex: i,
        distanceMeters: next.distanceFromPrevMeters,
        travelTimeSec: next.travelTimeFromPrevSec,
        cost: deriveRouteEdgeCost(next),
      };
      edges.push(routeEdge);
    }
  }

  const skippedTransfers: SkippedTransferRecord[] = [];
  const sortedTransfers = [...snapshot.transfers].sort((a, b) => a.id.localeCompare(b.id));
  for (const transfer of sortedTransfers) {
    if (!includeUnverifiedTransfers && transfer.verificationStatus === "unverified_manual") {
      skippedTransfers.push({
        transferId: transfer.id,
        reason: "Excluded unverified_manual transfer",
      });
      continue;
    }

    if (transfer.fromStopId === transfer.toStopId) {
      skippedTransfers.push({
        transferId: transfer.id,
        reason: "Self-transfer is not allowed",
      });
      continue;
    }

    if (!nodes.has(transfer.fromStopId) || !nodes.has(transfer.toStopId)) {
      skippedTransfers.push({
        transferId: transfer.id,
        reason: "One or both transfer endpoints are missing or inactive in graph nodes",
      });
      continue;
    }

    const cost = deriveTransferEdgeCost(transfer);
    const forwardEdge: TransferEdge = {
      id: `transfer:${transfer.id}:fwd`,
      kind: "transfer",
      from: transfer.fromStopId,
      to: transfer.toStopId,
      transferId: transfer.id,
      transferType: transfer.transferType,
      verificationStatus: transfer.verificationStatus,
      walkDistanceMeters: transfer.walkDistanceMeters,
      walkTimeSec: transfer.walkTimeSec,
      cost,
    };
    edges.push(forwardEdge);

    if (transfer.bidirectional) {
      const reverseEdge: TransferEdge = {
        id: `transfer:${transfer.id}:rev`,
        kind: "transfer",
        from: transfer.toStopId,
        to: transfer.fromStopId,
        transferId: transfer.id,
        transferType: transfer.transferType,
        verificationStatus: transfer.verificationStatus,
        walkDistanceMeters: transfer.walkDistanceMeters,
        walkTimeSec: transfer.walkTimeSec,
        cost,
      };
      edges.push(reverseEdge);
    }
  }

  edges.sort((a, b) => a.id.localeCompare(b.id));

  const outgoing = new Map<string, GraphEdge[]>();
  const incoming = new Map<string, GraphEdge[]>();
  for (const stopId of nodes.keys()) {
    outgoing.set(stopId, []);
    incoming.set(stopId, []);
  }

  for (const edge of edges) {
    outgoing.get(edge.from)?.push(edge);
    incoming.get(edge.to)?.push(edge);
  }

  return {
    datasetVersion: snapshot.datasetVersion,
    generatedAt: snapshot.generatedAt,
    nodes,
    edges,
    outgoing,
    incoming,
    skippedTransfers,
  };
}
