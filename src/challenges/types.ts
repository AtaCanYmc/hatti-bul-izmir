import type {
  RouteConstraintSet,
  RouteValidationResult,
  ShortestPathResult,
} from "../routing/index.js";
import type { TransitMode } from "../transit-schema/index.js";

export const RULESET_VERSION = "1.0.0" as const;
export const CHALLENGE_GENERATOR_VERSION = "3.0.0" as const;
/**
 * Version of the score rules, apart from RULESET_VERSION (which seeds puzzle generation and must not
 * change with scoring). 2.0.0 adds the planning bonus for finishing without undo (F27, D-021).
 */
export const SCORING_VERSION = "2.0.0" as const;

export type ChallengeMode = "daily" | "free_journey" | "scenario" | "story";

export interface ChallengeBaseline {
  totalCost: number;
  edgeCount: number;
  transferCount: number;
}

export interface Challenge {
  id: string;
  mode: ChallengeMode;
  cityId: "izmir";
  datasetVersion: string;
  rulesetVersion: string;
  generatorVersion: string;
  seed: string;
  startStopId: string;
  destinationStopId: string;
  constraints: Omit<RouteConstraintSet, "startStopId" | "targetStopId">;
  baseline: ChallengeBaseline;
}

export interface GenerateChallengeOptions {
  seed: string;
  mode?: ChallengeMode;
  minEdges?: number;
  maxEdges?: number;
  allowedModes?: readonly TransitMode[];
  maxTransfers?: number;
}

export interface ChallengeSolvabilityResult {
  solvable: boolean;
  reason?: string;
  baselinePath?: ShortestPathResult;
}

export interface ScoreBreakdownItem {
  code: string;
  label: string;
  points: number;
  explanation: string;
}

export interface ScoreResult {
  valid: boolean;
  totalScore: number;
  rulesetVersion: string;
  scoringVersion: string;
  datasetVersion: string;
  challengeId: string;
  seed: string;
  breakdown: ScoreBreakdownItem[];
  validation: RouteValidationResult;
}
