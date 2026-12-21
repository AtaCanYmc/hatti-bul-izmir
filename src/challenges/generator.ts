import type { TransportGraph } from "../graph/index.js";
import {
  findReachableStops,
  findShortestPath,
  validatePlayerRoute,
} from "../routing/index.js";
import { createSeededRng, seededShuffle } from "./prng.js";
import {
  CHALLENGE_GENERATOR_VERSION,
  RULESET_VERSION,
  type Challenge,
  type ChallengeSolvabilityResult,
  type GenerateChallengeOptions,
} from "./types.js";

/**
 * Verifies that a challenge has at least one valid solution in the given TransportGraph
 * that satisfies all hard constraints.
 */
export function checkChallengeSolvability(
  graph: TransportGraph,
  challenge: Challenge,
): ChallengeSolvabilityResult {
  const path = findShortestPath(graph, challenge.startStopId, challenge.destinationStopId, {
    allowedModes: challenge.constraints.allowedModes,
    forbiddenStopIds: challenge.constraints.forbiddenStopIds,
    allowUnverifiedTransfers: challenge.constraints.allowUnverifiedTransfers,
  });

  if (!path.reachable) {
    return {
      solvable: false,
      reason: `No valid path from "${challenge.startStopId}" to "${challenge.destinationStopId}"`,
    };
  }

  const validation = validatePlayerRoute(
    graph,
    path.edges.map((e) => e.id),
    {
      ...challenge.constraints,
      startStopId: challenge.startStopId,
      targetStopId: challenge.destinationStopId,
    },
  );

  if (!validation.valid) {
    return {
      solvable: false,
      reason: `Baseline path violates hard constraints: ${validation.errors.map((e) => e.code).join(", ")}`,
      baselinePath: path,
    };
  }

  return {
    solvable: true,
    baselinePath: path,
  };
}

/**
 * Deterministically generates a solvable challenge with a reachable start/target pair
 * for a given seed, dataset version, and ruleset version.
 */
export function generateSeededChallenge(
  graph: TransportGraph,
  options: GenerateChallengeOptions,
): Challenge | null {
  const mode = options.mode ?? "free_journey";
  const minEdges = options.minEdges ?? 2;
  const maxEdges = options.maxEdges;
  const compositeSeed = `${graph.datasetVersion}|${RULESET_VERSION}|${CHALLENGE_GENERATOR_VERSION}|${mode}|${options.seed}`;
  const rng = createSeededRng(compositeSeed);

  const sortedNodeIds = Array.from(graph.nodes.keys()).sort((a, b) => a.localeCompare(b));
  const candidateStarts = seededShuffle(sortedNodeIds, rng);

  for (const startStopId of candidateStarts) {
    const reachable = Array.from(
      findReachableStops(graph, startStopId, {
        allowedModes: options.allowedModes,
      }),
    )
      .filter((id) => id !== startStopId)
      .sort((a, b) => a.localeCompare(b));

    if (reachable.length === 0) {
      continue;
    }

    const candidateTargets = seededShuffle(reachable, rng);
    for (const destinationStopId of candidateTargets) {
      const path = findShortestPath(graph, startStopId, destinationStopId, {
        allowedModes: options.allowedModes,
      });

      if (!path.reachable) {
        continue;
      }
      if (path.edges.length < minEdges) {
        continue;
      }
      if (maxEdges !== undefined && path.edges.length > maxEdges) {
        continue;
      }
      if (options.maxTransfers !== undefined && path.transferCount > options.maxTransfers) {
        continue;
      }

      const challenge: Challenge = {
        id: `challenge:${mode}:${graph.datasetVersion}:${options.seed}`,
        mode,
        cityId: "izmir",
        datasetVersion: graph.datasetVersion,
        rulesetVersion: RULESET_VERSION,
        generatorVersion: CHALLENGE_GENERATOR_VERSION,
        seed: options.seed,
        startStopId,
        destinationStopId,
        constraints: {
          ...(options.allowedModes ? { allowedModes: [...options.allowedModes] } : {}),
          ...(options.maxTransfers !== undefined ? { maxTransfers: options.maxTransfers } : {}),
        },
        baseline: {
          totalCost: path.totalCost,
          edgeCount: path.edges.length,
          transferCount: path.transferCount,
        },
      };

      const check = checkChallengeSolvability(graph, challenge);
      if (check.solvable) {
        return challenge;
      }
    }
  }

  return null;
}
