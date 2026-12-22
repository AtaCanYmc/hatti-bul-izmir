import type { GraphEdge } from "../graph/index.js";
import type { TransitMode } from "../transit-schema/index.js";

export interface RouteFilterOptions {
  allowedModes?: readonly TransitMode[];
  forbiddenStopIds?: readonly string[];
  allowUnverifiedTransfers?: boolean;
}

export interface ShortestPathResult {
  reachable: boolean;
  startStopId: string;
  targetStopId: string;
  stopIds: string[];
  edges: GraphEdge[];
  totalCost: number;
  transferCount: number;
}

export interface RouteConstraintSet {
  startStopId: string;
  targetStopId: string;
  allowedModes?: readonly TransitMode[];
  forbiddenStopIds?: readonly string[];
  requiredStopIds?: readonly string[];
  maxTransfers?: number;
  allowUnverifiedTransfers?: boolean;
}

export interface RouteValidationError {
  code: string;
  message: string;
  edgeIndex?: number;
  /** Stop the error is about, for player-facing messages. */
  stopId?: string;
}

export interface RouteValidationResult {
  valid: boolean;
  errors: RouteValidationError[];
  stopIds: string[];
  edges: GraphEdge[];
  totalCost: number;
  transferCount: number;
  usedModes: TransitMode[];
  hasCycle: boolean;
}
