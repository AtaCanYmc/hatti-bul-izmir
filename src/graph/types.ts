import type {
  TransitMode,
  TransitStop,
  TransitTransfer,
  TransferVerificationStatus,
} from "../transit-schema/index.js";

export type EdgeCostBasis =
  | "source_timetable"
  | "source_distance_estimate"
  | "observed_estimate"
  | "game_balance"
  | "unknown";

export interface EdgeCost {
  value: number;
  unit: "seconds" | "game_points";
  basis: EdgeCostBasis;
  isEstimated: boolean;
}

export interface RouteEdge {
  id: string;
  kind: "route";
  from: string;
  to: string;
  routeId: string;
  patternId: string;
  mode: TransitMode;
  directionId: 0 | 1;
  sequenceIndex: number;
  distanceMeters: number | null;
  travelTimeSec: number | null;
  cost: EdgeCost;
}

export interface TransferEdge {
  id: string;
  kind: "transfer";
  from: string;
  to: string;
  transferId: string;
  transferType: TransitTransfer["transferType"];
  verificationStatus: TransferVerificationStatus;
  walkDistanceMeters: number | null;
  walkTimeSec: number | null;
  cost: EdgeCost;
}

export type GraphEdge = RouteEdge | TransferEdge;

export interface GraphNode {
  id: string;
  stop: TransitStop;
}

export interface SkippedTransferRecord {
  transferId: string;
  reason: string;
}

export interface BuildGraphOptions {
  /** Include transfers with verificationStatus === "unverified_manual". Defaults to false. */
  includeUnverifiedTransfers?: boolean;
  /** Include stops where isActive === false. Defaults to false. */
  includeInactiveStops?: boolean;
}

export interface TransportGraph {
  datasetVersion: string;
  generatedAt: string;
  nodes: ReadonlyMap<string, GraphNode>;
  edges: readonly GraphEdge[];
  outgoing: ReadonlyMap<string, readonly GraphEdge[]>;
  incoming: ReadonlyMap<string, readonly GraphEdge[]>;
  skippedTransfers: readonly SkippedTransferRecord[];
}

export interface GraphValidationIssue {
  code: string;
  entityId?: string;
  message: string;
}

export interface ConnectedComponentSummary {
  id: number;
  size: number;
  sampleStopIds: string[];
}

export interface GraphValidationReport {
  valid: boolean;
  datasetVersion: string;
  nodeCount: number;
  routeEdgeCount: number;
  transferEdgeCount: number;
  modeCounts: Record<TransitMode, { nodes: number; routeEdges: number }>;
  isolatedStopIds: string[];
  sourceOnlyStopIds: string[];
  sinkOnlyStopIds: string[];
  weaklyConnectedComponents: {
    count: number;
    largestSize: number;
    components: ConnectedComponentSummary[];
  };
  errors: GraphValidationIssue[];
  warnings: GraphValidationIssue[];
}
