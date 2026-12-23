import type { GraphEdge, TransportGraph } from "../graph/index.js";
import { listMoveOptions, type MoveOption } from "../routing/index.js";
import type { TransitMode } from "../transit-schema/index.js";
import { createSeededRng, seededShuffle } from "./prng.js";
import { findConstrainedSolutions, type ConstrainedSolution } from "./solver.js";
import {
  CHALLENGE_GENERATOR_VERSION,
  RULESET_VERSION,
  type Challenge,
  type ChallengeMode,
} from "./types.js";

export type PuzzleTemplateId =
  | "direct_commute"
  | "multimodal_tradeoff"
  | "waypoint_detour"
  | "simulated_disruption";

export type DifficultyTier = "easy" | "medium" | "hard";

export type RejectionReason =
  | "no_solution"
  | "length_out_of_bounds"
  | "not_multimodal"
  | "no_alternative_route"
  | "no_removable_stop"
  | "difficulty_mismatch"
  | "constrained_unsolvable"
  | "too_few_choices";

export interface PuzzleQualityMetrics {
  decisionPoints: number;
  /**
   * Moves along the best route where the player sees at least two open options, counted the way
   * the game offers them (a forced stretch of one line is one move).
   */
  choicePoints: number;
  alternativeRouteCount: number;
  paretoTradeoffCount: number;
  transferComplexity: number;
  modeCount: number;
  qualityScore: number;
}

export interface GeneratedPuzzle {
  challenge: Challenge;
  templateId: PuzzleTemplateId;
  requestedDifficulty?: DifficultyTier;
  difficulty: DifficultyTier;
  difficultyBasis: "heuristic";
  simulatedDisruption: boolean;
  quality: PuzzleQualityMetrics;
  paretoFront: ConstrainedSolution[];
  attemptsUsed: number;
  fallbackUsed: boolean;
}

export interface GeneratePuzzleOptions {
  seed: string;
  mode?: ChallengeMode;
  templateId?: PuzzleTemplateId;
  requestedDifficulty?: DifficultyTier;
  allowedModes?: readonly TransitMode[];
  minEdges?: number;
  maxEdges?: number;
  maxAttempts?: number;
}

export interface GeneratePuzzleOutcome {
  ok: boolean;
  puzzle: GeneratedPuzzle | null;
  failureReason?: string;
  rejections: Partial<Record<RejectionReason, number>>;
}

export interface BenchmarkReport {
  prefix: string;
  seedCount: number;
  succeeded: number;
  failed: number;
  solvabilityRate: number;
  fallbackCount: number;
  fallbackRate: number;
  fallbackByTemplate: Record<PuzzleTemplateId, number>;
  rejectionsByReason: Partial<Record<RejectionReason, number>>;
  uniqueSignatures: number;
  trivialCount: number;
  /** Puzzles whose best route offers no real choice at any move. */
  zeroChoiceCount: number;
  /** Puzzles below MIN_CHOICE_POINTS. */
  belowMinChoiceCount: number;
  avgChoicePoints: number;
  avgAttempts: number;
  elapsedMs: number;
  latencyMs: {
    mean: number;
    median: number;
    p95: number;
    p99: number;
    max: number;
  };
  byDifficulty: Record<DifficultyTier, number>;
  byTemplate: Record<PuzzleTemplateId, number>;
  avgRouteLength: number;
  avgTransfers: number;
  avgAlternativeRoutes: number;
  avgQualityScore: number;
}

/** Generated puzzles (generator 3.0.0+) give at least this many real choices along the best route (D-020). */
export const MIN_CHOICE_POINTS = 2;

type RouteTask = Pick<PuzzleDefinition, "startStopId" | "destinationStopId" | "constraints">;

export interface RouteMove {
  /** Index in the route of the move's first edge. */
  at: number;
  /** The open options the game offers there. */
  open: MoveOption[];
}

/**
 * Splits a route into the moves a player makes. Rides follow the game's own rules: a stretch of one
 * line runs to the next stop with a choice, and the destination, waypoints and closed stops always
 * stop it.
 */
export function routeMoves(graph: TransportGraph, def: RouteTask, route: readonly GraphEdge[]): RouteMove[] {
  const rules = {
    haltStopIds: new Set([def.destinationStopId, ...(def.constraints.requiredStopIds ?? [])]),
    closedStopIds: new Set(def.constraints.forbiddenStopIds ?? []),
  };
  const visited = new Set([def.startStopId]);
  const moves: RouteMove[] = [];
  for (let i = 0; i < route.length; ) {
    const step = route[i]!;
    const options = listMoveOptions(graph, step.from, { ...rules, visitedStopIds: visited });
    moves.push({ at: i, open: options.filter((o) => !o.closed) });
    const taken = options.find((o) => {
      const e = o.edges[0]!;
      return e.kind === step.kind && e.to === step.to && (e.kind === "transfer" || (step.kind === "route" && e.routeId === step.routeId));
    });
    // The best route is always playable move by move; if a ride diverges, count the rest one edge at a time.
    const length = taken && taken.edges.every((e, k) => e.to === route[i + k]?.to) ? taken.edges.length : 1;
    for (let k = 0; k < length; k++) visited.add(route[i + k]!.to);
    i += length;
  }
  return moves;
}

/** Counts the moves along a route where the game offers at least two open options. */
export function countChoicePoints(graph: TransportGraph, def: RouteTask, route: readonly GraphEdge[]): number {
  return routeMoves(graph, def, route).filter((m) => m.open.length >= 2).length;
}

function evaluateQuality(
  graph: TransportGraph,
  baseline: ConstrainedSolution,
  solutions: readonly ConstrainedSolution[],
  paretoFront: readonly ConstrainedSolution[],
  choicePoints: number,
): PuzzleQualityMetrics {
  const decisionPoints = baseline.stopIds.filter(
    (id) => (graph.outgoing.get(id)?.length ?? 0) >= 2,
  ).length;
  const transferComplexity = baseline.transferCount;
  const modeCount = baseline.usedModes.length;
  const alternativeRouteCount = solutions.length;
  const paretoTradeoffCount = paretoFront.length;

  const qualityScore = Math.min(
    100,
    Math.round(
      Math.min(30, decisionPoints * 6) +
        Math.min(25, transferComplexity * 12) +
        Math.min(20, modeCount * 10) +
        Math.min(15, alternativeRouteCount * 5) +
        Math.min(10, paretoTradeoffCount * 5),
    ),
  );

  return {
    decisionPoints,
    choicePoints,
    alternativeRouteCount,
    paretoTradeoffCount,
    transferComplexity,
    modeCount,
    qualityScore,
  };
}

function classifyDifficulty(
  quality: PuzzleQualityMetrics,
  hasWaypoint: boolean,
  hasDisruption: boolean,
): DifficultyTier {
  // Calibrated heuristic: balances decision depth, transfers, mode diversity, and active constraints
  const score =
    quality.transferComplexity * 2 +
    (quality.modeCount >= 2 ? 1.5 : 0) +
    (quality.decisionPoints >= 5 ? 1 : 0) +
    (hasWaypoint ? 1.5 : 0) +
    (hasDisruption ? 2.5 : 0);

  if (score >= 5.5) return "hard";
  if (score >= 2.5) return "medium";
  return "easy";
}

function findHubAdjacentStops(graph: TransportGraph, maxHops = 5): Set<string> {
  const hubs = new Set<string>();
  for (const edge of graph.edges) {
    if (edge.kind === "transfer") {
      hubs.add(edge.from);
      hubs.add(edge.to);
    }
  }
  const dist = new Map<string, number>();
  const queue: string[] = [];
  for (const h of hubs) {
    dist.set(h, 0);
    queue.push(h);
  }
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]!;
    const d = dist.get(cur)!;
    if (d >= maxHops) continue;
    for (const edge of graph.incoming.get(cur) ?? []) {
      if (edge.kind === "transfer" && edge.verificationStatus === "unverified_manual") continue;
      if (!dist.has(edge.from)) {
        dist.set(edge.from, d + 1);
        queue.push(edge.from);
      }
    }
  }
  return new Set(dist.keys());
}

/** Stops between `minEdges` and `maxEdges` steps away, sorted by id. */
export function findBoundedReachableTargets(
  graph: TransportGraph,
  startStopId: string,
  minEdges: number,
  maxEdges: number,
  allowedModes?: readonly TransitMode[],
): string[] {
  const allowedSet = allowedModes ? new Set(allowedModes) : null;
  const dist = new Map<string, number>([[startStopId, 0]]);
  const queue: string[] = [startStopId];
  const targets: string[] = [];

  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]!;
    const d = dist.get(cur)!;
    if (d >= maxEdges) continue;
    for (const edge of graph.outgoing.get(cur) ?? []) {
      if (edge.kind === "route" && allowedSet && !allowedSet.has(edge.mode)) continue;
      if (edge.kind === "transfer" && edge.verificationStatus === "unverified_manual") continue;
      if (!dist.has(edge.to)) {
        const nd = d + 1;
        dist.set(edge.to, nd);
        if (nd >= minEdges && nd <= maxEdges) {
          targets.push(edge.to);
        }
        queue.push(edge.to);
      }
    }
  }
  return targets.sort((a, b) => a.localeCompare(b));
}

/**
 * Topology-aware, deterministic, bounded puzzle generator (v2.0.0).
 * Uses hub-connected candidate pools for multimodal & disruption templates to minimize fallback
 * without weakening any constraint or validation rule.
 */
/** A puzzle's identity: everything a player sees as "this task", independent of edge costs. */
export interface PuzzleDefinition {
  seed: string;
  mode: ChallengeMode;
  templateId: PuzzleTemplateId;
  requestedDifficulty?: DifficultyTier;
  startStopId: string;
  destinationStopId: string;
  constraints: Challenge["constraints"];
  simulatedDisruption: boolean;
}

/**
 * Solves a fixed puzzle definition on the given graph: baseline, quality, Pareto front and
 * difficulty come from the graph's current costs. Returns null when it has no solution.
 */
export function assemblePuzzle(graph: TransportGraph, def: PuzzleDefinition): GeneratedPuzzle | null {
  const constrained = findConstrainedSolutions(
    graph,
    { ...def.constraints, startStopId: def.startStopId, targetStopId: def.destinationStopId },
    { maxSolutions: 4, maxExpansions: 3000 },
  );
  const best = constrained.solutions[0];
  if (!best) return null;

  const choicePoints = countChoicePoints(graph, def, best.edges);
  const quality = evaluateQuality(graph, best, constrained.solutions, constrained.paretoFront, choicePoints);
  const difficulty = classifyDifficulty(
    quality,
    Boolean(def.constraints.requiredStopIds?.length),
    def.simulatedDisruption,
  );
  const challenge: Challenge = {
    id: `puzzle:${def.mode}:${def.templateId}:${graph.datasetVersion}:${def.seed}`,
    mode: def.mode,
    cityId: "izmir",
    datasetVersion: graph.datasetVersion,
    rulesetVersion: RULESET_VERSION,
    generatorVersion: CHALLENGE_GENERATOR_VERSION,
    seed: def.seed,
    startStopId: def.startStopId,
    destinationStopId: def.destinationStopId,
    constraints: def.constraints,
    baseline: {
      totalCost: best.totalCost,
      edgeCount: best.edges.length,
      transferCount: best.transferCount,
    },
  };
  return {
    challenge,
    templateId: def.templateId,
    ...(def.requestedDifficulty ? { requestedDifficulty: def.requestedDifficulty } : {}),
    difficulty,
    difficultyBasis: "heuristic",
    simulatedDisruption: def.simulatedDisruption,
    quality,
    paretoFront: constrained.paretoFront,
    attemptsUsed: 0,
    fallbackUsed: false,
  };
}

/**
 * Rebuilds a pinned puzzle (D-019) on the current graph. Its identity (stops, rules) and its
 * difficulty label stay as pinned; best route, baseline and Pareto front follow current costs.
 */
export type PinnedPuzzle = Omit<PuzzleDefinition, "requestedDifficulty"> & { difficulty: DifficultyTier };

export function buildPinnedPuzzle(graph: TransportGraph, pin: PinnedPuzzle): GeneratedPuzzle | null {
  const { difficulty, ...def } = pin;
  const puzzle = assemblePuzzle(graph, def);
  return puzzle ? { ...puzzle, difficulty } : null;
}

export function generatePuzzle(
  graph: TransportGraph,
  options: GeneratePuzzleOptions,
): GeneratePuzzleOutcome {
  const mode = options.mode ?? "daily";
  const minEdges = options.minEdges ?? 2;
  const maxEdges = options.maxEdges ?? 14;
  const maxAttempts = options.maxAttempts ?? 40;
  const rejections: Partial<Record<RejectionReason, number>> = {};

  const recordRejection = (reason: RejectionReason) => {
    rejections[reason] = (rejections[reason] ?? 0) + 1;
  };

  const templates: readonly PuzzleTemplateId[] = [
    "direct_commute",
    "multimodal_tradeoff",
    "waypoint_detour",
    "simulated_disruption",
  ];
  const compositeSeed = `${graph.datasetVersion}|${RULESET_VERSION}|${CHALLENGE_GENERATOR_VERSION}|${mode}|${options.templateId ?? "auto"}|${options.requestedDifficulty ?? "auto"}|${options.seed}`;
  const rng = createSeededRng(compositeSeed);

  const templateId =
    options.templateId ??
    (options.requestedDifficulty === "easy"
      ? "direct_commute"
      : options.requestedDifficulty === "hard"
        ? rng() < 0.5
          ? "simulated_disruption"
          : "waypoint_detour"
        : templates[Math.floor(rng() * templates.length)]!);

  const eligibleStarts = Array.from(graph.nodes.keys())
    .filter((id) => (graph.outgoing.get(id)?.length ?? 0) > 0)
    .sort((a, b) => a.localeCompare(b));

  if (eligibleStarts.length < 2) {
    return {
      ok: false,
      puzzle: null,
      failureReason: "Graph has fewer than 2 navigable stops",
      rejections,
    };
  }

  const hubNearStops = findHubAdjacentStops(graph, 6);
  const hubStarts = eligibleStarts.filter((id) => hubNearStops.has(id));

  let attempts = 0;
  // The attempts a stage may use; the last-resort pass gets a longer one.
  let budget = maxAttempts;

  const tryBuild = (
    activeTemplate: PuzzleTemplateId,
    fallbackUsed: boolean,
    enforceDifficulty: boolean,
  ): GeneratedPuzzle | null => {
    const needsHubTopology =
      activeTemplate === "multimodal_tradeoff" || activeTemplate === "simulated_disruption";
    const startPool = needsHubTopology && hubStarts.length >= 2 ? hubStarts : eligibleStarts;
    const shuffledStarts = seededShuffle(startPool, rng);

    for (const startStopId of shuffledStarts) {
      if (attempts >= budget) break;
      const startMode = graph.nodes.get(startStopId)?.stop.mode;
      const reachable = findBoundedReachableTargets(
        graph,
        startStopId,
        minEdges,
        maxEdges,
        options.allowedModes,
      );
      if (reachable.length === 0) continue;

      // For multimodal & disruption templates, prioritize cross-mode or hub-connected targets
      const prioritizedTargets = needsHubTopology
        ? [
            ...seededShuffle(
              reachable.filter((id) => graph.nodes.get(id)?.stop.mode !== startMode),
              rng,
            ),
            ...seededShuffle(
              reachable.filter((id) => graph.nodes.get(id)?.stop.mode === startMode),
              rng,
            ),
          ]
        : seededShuffle(reachable, rng);

      for (const destinationStopId of prioritizedTargets) {
        if (attempts >= budget) break;
        attempts += 1;

        const baseSearch = findConstrainedSolutions(
          graph,
          {
            startStopId,
            targetStopId: destinationStopId,
            allowedModes: options.allowedModes,
          },
          { maxSolutions: 3, maxExpansions: 2500 },
        );

        const baseBest = baseSearch.solutions[0];
        if (!baseBest) {
          recordRejection("no_solution");
          continue;
        }
        if (baseBest.edges.length < minEdges || baseBest.edges.length > maxEdges) {
          recordRejection("length_out_of_bounds");
          continue;
        }

        let maxTransfers: number | undefined;
        let requiredStopIds: string[] | undefined;
        let forbiddenStopIds: string[] | undefined;
        let simulatedDisruption = false;

        if (activeTemplate === "direct_commute") {
          maxTransfers = Math.max(1, baseBest.transferCount);
        } else if (activeTemplate === "multimodal_tradeoff") {
          if (baseBest.usedModes.length < 2 && baseBest.transferCount < 1) {
            recordRejection("not_multimodal");
            continue;
          }
          maxTransfers = baseBest.transferCount + 1;
        } else if (activeTemplate === "waypoint_detour") {
          if (baseBest.stopIds.length < 3) {
            recordRejection("length_out_of_bounds");
            continue;
          }
          const midStop = baseBest.stopIds[Math.floor(baseBest.stopIds.length / 2)]!;
          requiredStopIds = [midStop];
        } else if (activeTemplate === "simulated_disruption") {
          if (baseSearch.solutions.length < 2) {
            recordRejection("no_alternative_route");
            continue;
          }
          let removable: string | undefined;
          for (let s = 1; s < baseSearch.solutions.length; s++) {
            const altSet = new Set(baseSearch.solutions[s]!.stopIds);
            const candidate = baseBest.stopIds.find(
              (id) => id !== startStopId && id !== destinationStopId && !altSet.has(id),
            );
            if (candidate) {
              removable = candidate;
              break;
            }
          }
          if (!removable) {
            recordRejection("no_removable_stop");
            continue;
          }
          forbiddenStopIds = [removable];
          simulatedDisruption = true;
        }

        const puzzle = assemblePuzzle(graph, {
          seed: options.seed,
          mode,
          templateId: activeTemplate,
          ...(options.requestedDifficulty ? { requestedDifficulty: options.requestedDifficulty } : {}),
          startStopId,
          destinationStopId,
          constraints: {
            ...(options.allowedModes ? { allowedModes: [...options.allowedModes] } : {}),
            ...(maxTransfers !== undefined ? { maxTransfers } : {}),
            ...(requiredStopIds ? { requiredStopIds } : {}),
            ...(forbiddenStopIds ? { forbiddenStopIds } : {}),
          },
          simulatedDisruption,
        });
        if (!puzzle) {
          recordRejection("constrained_unsolvable");
          continue;
        }
        if (puzzle.quality.choicePoints < MIN_CHOICE_POINTS) {
          recordRejection("too_few_choices");
          continue;
        }

        if (
          enforceDifficulty &&
          options.requestedDifficulty &&
          puzzle.difficulty !== options.requestedDifficulty
        ) {
          recordRejection("difficulty_mismatch");
          continue;
        }

        return { ...puzzle, attemptsUsed: attempts, fallbackUsed };
      }
    }
    return null;
  };

  const primary = tryBuild(templateId, false, Boolean(options.requestedDifficulty));
  if (primary) {
    return { ok: true, puzzle: primary, rejections };
  }

  // Deterministic fallback to direct_commute if strict template/difficulty exhausted attempts
  attempts = 0;
  const fallback = tryBuild("direct_commute", true, false);
  if (fallback) {
    return { ok: true, puzzle: fallback, rejections };
  }

  // Many short trips offer no real choice (MIN_CHOICE_POINTS), so a seed can exhaust both stages
  // on them. A last, longer direct_commute pass keeps every seed solvable.
  attempts = 0;
  budget = 3 * maxAttempts;
  const lastResort = tryBuild("direct_commute", true, false);
  if (lastResort) {
    return { ok: true, puzzle: lastResort, rejections };
  }

  return {
    ok: false,
    puzzle: null,
    failureReason: `No solvable puzzle found within ${maxAttempts} attempts (template: ${templateId})`,
    rejections,
  };
}

function percentile(sorted: readonly number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor(sorted.length * p));
  return sorted[idx]!;
}

/**
 * Offline statistical benchmark across N deterministic seeds with fallback & rejection diagnostics.
 */
export function benchmarkPuzzleGeneration(
  graph: TransportGraph,
  seedCount: number,
  prefix = "bench",
): BenchmarkReport {
  const tStart = performance.now();
  const latencies: number[] = [];
  let succeeded = 0;
  let failed = 0;
  let fallbackCount = 0;
  let trivialCount = 0;
  let zeroChoiceCount = 0;
  let belowMinChoiceCount = 0;
  let totalChoicePoints = 0;
  let totalAttempts = 0;
  let totalRouteLength = 0;
  let totalTransfers = 0;
  let totalAltRoutes = 0;
  let totalQuality = 0;
  const signatures = new Set<string>();

  const byDifficulty: Record<DifficultyTier, number> = { easy: 0, medium: 0, hard: 0 };
  const byTemplate: Record<PuzzleTemplateId, number> = {
    direct_commute: 0,
    multimodal_tradeoff: 0,
    waypoint_detour: 0,
    simulated_disruption: 0,
  };
  const fallbackByTemplate: Record<PuzzleTemplateId, number> = {
    direct_commute: 0,
    multimodal_tradeoff: 0,
    waypoint_detour: 0,
    simulated_disruption: 0,
  };
  const rejectionsByReason: Partial<Record<RejectionReason, number>> = {};

  for (let i = 0; i < seedCount; i++) {
    const t0 = performance.now();
    const out = generatePuzzle(graph, {
      seed: `${prefix}-${i}`,
      mode: "daily",
      maxAttempts: 24,
    });
    latencies.push(performance.now() - t0);

    for (const [reason, count] of Object.entries(out.rejections)) {
      const r = reason as RejectionReason;
      rejectionsByReason[r] = (rejectionsByReason[r] ?? 0) + (count ?? 0);
    }

    if (out.ok && out.puzzle) {
      const p = out.puzzle;
      succeeded += 1;
      if (p.fallbackUsed) {
        fallbackCount += 1;
        fallbackByTemplate[p.templateId] += 1;
      }
      if (p.challenge.baseline.edgeCount < 2) trivialCount += 1;
      if (p.quality.choicePoints === 0) zeroChoiceCount += 1;
      if (p.quality.choicePoints < MIN_CHOICE_POINTS) belowMinChoiceCount += 1;
      totalChoicePoints += p.quality.choicePoints;
      totalAttempts += p.attemptsUsed;
      totalRouteLength += p.challenge.baseline.edgeCount;
      totalTransfers += p.challenge.baseline.transferCount;
      totalAltRoutes += p.quality.alternativeRouteCount;
      totalQuality += p.quality.qualityScore;
      byDifficulty[p.difficulty] += 1;
      byTemplate[p.templateId] += 1;
      signatures.add(
        `${p.challenge.startStopId}|${p.challenge.destinationStopId}|${p.templateId}|${JSON.stringify(p.challenge.constraints)}`,
      );
    } else {
      failed += 1;
    }
  }

  const elapsedMs = performance.now() - tStart;
  latencies.sort((a, b) => a - b);
  const mean = latencies.length > 0 ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0;

  return {
    prefix,
    seedCount,
    succeeded,
    failed,
    solvabilityRate: seedCount > 0 ? succeeded / seedCount : 0,
    fallbackCount,
    fallbackRate: succeeded > 0 ? fallbackCount / succeeded : 0,
    fallbackByTemplate,
    rejectionsByReason,
    uniqueSignatures: signatures.size,
    trivialCount,
    zeroChoiceCount,
    belowMinChoiceCount,
    avgChoicePoints: succeeded > 0 ? totalChoicePoints / succeeded : 0,
    avgAttempts: succeeded > 0 ? totalAttempts / succeeded : 0,
    elapsedMs,
    latencyMs: {
      mean,
      median: percentile(latencies, 0.5),
      p95: percentile(latencies, 0.95),
      p99: percentile(latencies, 0.99),
      max: latencies[latencies.length - 1] ?? 0,
    },
    byDifficulty,
    byTemplate,
    avgRouteLength: succeeded > 0 ? totalRouteLength / succeeded : 0,
    avgTransfers: succeeded > 0 ? totalTransfers / succeeded : 0,
    avgAlternativeRoutes: succeeded > 0 ? totalAltRoutes / succeeded : 0,
    avgQualityScore: succeeded > 0 ? totalQuality / succeeded : 0,
  };
}
