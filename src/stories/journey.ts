import {
  assemblePuzzle,
  CHALLENGE_GENERATOR_VERSION,
  createSeededRng,
  findBoundedReachableTargets,
  findConstrainedSolutions,
  MIN_CHOICE_POINTS,
  routeMoves,
  RULESET_VERSION,
  SCORING_VERSION,
  type ConstrainedSolution,
  type GeneratedPuzzle,
  type PuzzleTemplateId,
} from "../challenges/index.js";
import { generateCharacter, type Character, type CharacterIdentity, type Persona } from "../characters/index.js";
import type { GraphEdge, TransportGraph } from "../graph/index.js";
import { findShortestPath, validatePlayerRoute, type RouteConstraintSet } from "../routing/index.js";
import { STORY_CATALOG } from "./catalog.js";
import { planStory, premiseKey } from "./generate.js";
import { stopPhrase } from "./turkish.js";
import type { ObjectiveFamilyId, StoryCopy, StoryObjective, StoryPlan, StoryStop, StoryTrip } from "./types.js";
import { validateStory } from "./validate.js";
import { writeStory } from "./write.js";

/** How stops are chosen for a premise. Bump when the same seed would give another trip. */
export const JOURNEY_GENERATOR_VERSION = "1.1.0" as const;

/** Length of the fastest trip before the story's rule applies, in network steps. */
const MIN_EDGES = 3;
const MAX_EDGES = 16;
/** A rule may make the trip at most this much slower than the fastest one. */
const MAX_DETOUR = 2.5;
/** Start and destination pairs tried for one premise before it counts as failed. */
const MAX_ATTEMPTS = 120;
/** Stops tried for a closed or visited stop on one pair. */
const STOP_TRIES = 3;

export type JourneyRejection =
  | "no_route"
  | "rule_does_not_matter"
  | "story_mismatch"
  | "unsolvable_with_rule"
  | "detour_too_long"
  | "too_few_choices"
  | "single_way_through"
  | "no_tradeoff";

/** Everything needed to rebuild the journey, or to tell that it cannot be rebuilt. */
export interface JourneyIdentity extends CharacterIdentity {
  storyGeneratorVersion: string;
  storyCatalogVersion: string;
  journeyGeneratorVersion: string;
  datasetVersion: string;
  challengeGeneratorVersion: string;
  rulesetVersion: string;
  scoringVersion: string;
}

export interface StoryJourney {
  identity: JourneyIdentity;
  character: Character;
  plan: StoryPlan;
  trip: StoryTrip;
  puzzle: GeneratedPuzzle;
  copy: StoryCopy;
}

export interface JourneyOutcome {
  /** Null when no trip fits the seed's premise. The rule is never swapped to make one fit. */
  journey: StoryJourney | null;
  attempts: number;
  rejections: Partial<Record<JourneyRejection, number>>;
}

/** The engine constraint a story's rule becomes. Soft preferences add none: mastery already weighs them. */
export function objectiveConstraints(o: StoryObjective): Omit<RouteConstraintSet, "startStopId" | "targetStopId"> {
  switch (o.family) {
    case "closed-stop":
      return { forbiddenStopIds: [o.stop.id] };
    case "transfer-limit":
      return { maxTransfers: o.maxTransfers };
    case "visit-stop":
      return { requiredStopIds: [o.stop.id] };
    case "faster":
    case "fewer-transfers":
      return {};
  }
}

const TEMPLATE: Record<ObjectiveFamilyId, PuzzleTemplateId> = {
  "closed-stop": "simulated_disruption",
  faster: "multimodal_tradeoff",
  "fewer-transfers": "multimodal_tradeoff",
  "transfer-limit": "multimodal_tradeoff",
  "visit-stop": "waypoint_detour",
};

interface StopPools {
  byId: ReadonlyMap<string, StoryStop>;
  starts: readonly string[];
  /** Stops a rule may name: no other stop has the same name and mode, so the player can tell which it is. */
  nameable: ReadonlySet<string>;
}

const poolsByGraph = new WeakMap<TransportGraph, StopPools>();

function stopPools(graph: TransportGraph): StopPools {
  const known = poolsByGraph.get(graph);
  if (known) return known;
  const stops = [...graph.nodes.values()].map((n): StoryStop => ({ id: n.stop.id, name: n.stop.name, mode: n.stop.mode }));
  const uses = new Map<string, number>();
  for (const s of stops) uses.set(stopPhrase(s), (uses.get(stopPhrase(s)) ?? 0) + 1);
  const pools: StopPools = {
    byId: new Map(stops.map((s) => [s.id, s])),
    starts: stops.map((s) => s.id).filter((id) => (graph.outgoing.get(id)?.length ?? 0) > 0).sort(),
    nameable: new Set(stops.filter((s) => uses.get(stopPhrase(s)) === 1).map((s) => s.id)),
  };
  poolsByGraph.set(graph, pools);
  return pools;
}

/**
 * Objectives for a pair of stops where the rule changes the answer: the fastest route breaks every
 * hard one. A rule the player would keep by accident is not worth a story.
 */
function candidateObjectives(
  plan: StoryPlan,
  fastest: ConstrainedSolution,
  reachable: readonly string[],
  pools: StopPools,
  rng: () => number,
): StoryObjective[] {
  const drawStops = (ids: readonly string[]): StoryStop[] => {
    const left = ids.filter((id) => pools.nameable.has(id));
    const out: StoryStop[] = [];
    while (out.length < STOP_TRIES && left.length > 0) out.push(pools.byId.get(left.splice(Math.floor(rng() * left.length), 1)[0]!)!);
    return out;
  };
  switch (plan.family) {
    case "closed-stop":
      return drawStops(fastest.stopIds.slice(1, -1)).map((stop) => ({ family: "closed-stop", stop }));
    case "transfer-limit":
      return fastest.transferCount >= 2 ? [{ family: plan.family, maxTransfers: fastest.transferCount - 1 }] : [];
    case "visit-stop":
      return drawStops(reachable.filter((id) => !fastest.stopIds.includes(id))).map((stop) => ({ family: "visit-stop", stop }));
    // A preference needs two routes to prefer between; `hasTradeoff` looks for the second one.
    case "faster":
    case "fewer-transfers":
      return fastest.transferCount >= 1 ? [{ family: plan.family }] : [];
  }
}

/**
 * Whether giving up the fastest route saves a transfer, within the detour limit. The puzzle's Pareto
 * front cannot tell: its few entries are often copies of one route with the same time and transfers.
 */
function hasTradeoff(graph: TransportGraph, trip: StoryTrip, fastest: ConstrainedSolution): boolean {
  const calmer = findConstrainedSolutions(
    graph,
    { startStopId: trip.start.id, targetStopId: trip.destination.id, maxTransfers: fastest.transferCount - 1 },
    { maxSolutions: 1, maxExpansions: 3000 },
  ).solutions[0];
  return calmer !== undefined && calmer.totalCost <= fastest.totalCost * MAX_DETOUR;
}

/**
 * A cheap test before the full search, which is slowest when there is nothing to find. For a stop to
 * visit it asks for one fastest leg to it and one onwards that shares no stop, so it can turn down a
 * trip that a cleverer first leg would allow; it never lets an impossible one through unsolved.
 */
function looksSolvable(graph: TransportGraph, trip: StoryTrip): boolean {
  const { start, destination, objective: o } = trip;
  if (o.family === "closed-stop") return findShortestPath(graph, start.id, destination.id, { forbiddenStopIds: [o.stop.id] }).reachable;
  if (o.family !== "visit-stop") return true;
  const toStop = findShortestPath(graph, start.id, o.stop.id, { forbiddenStopIds: [destination.id] });
  return toStop.reachable && findShortestPath(graph, o.stop.id, destination.id, { forbiddenStopIds: toStop.stopIds.slice(0, -1) }).reachable;
}

/**
 * The open options at each choice point of the best route, and how many of them can still finish the
 * task by the game's own validator. Two open options are no choice when one is a dead end.
 */
export function viableOptions(graph: TransportGraph, puzzle: GeneratedPuzzle): { open: number; viable: number }[] {
  const { constraints, startStopId, destinationStopId: targetStopId } = puzzle.challenge;
  const { requiredStopIds = [], forbiddenStopIds = [] } = constraints;
  const task = { ...constraints, startStopId, targetStopId };
  const route = puzzle.paretoFront[0]!.edges;
  return routeMoves(graph, puzzle.challenge, route)
    .filter((m) => m.open.length >= 2)
    .map(({ at, open }) => {
      const viable = open.filter((option) => {
        const soFar = [...route.slice(0, at), ...option.edges];
        const seen = new Set([startStopId, ...soFar.map((e) => e.to)]);
        const here = soFar[soFar.length - 1]!.to;
        const finishes = (rest: readonly GraphEdge[]) => validatePlayerRoute(graph, [...soFar, ...rest].map((e) => e.id), task).valid;
        if (here === targetStopId) return finishes([]);
        const missing = requiredStopIds.filter((id) => !seen.has(id));
        seen.delete(here);
        return findConstrainedSolutions(
          graph,
          { ...task, startStopId: here, requiredStopIds: missing, forbiddenStopIds: [...forbiddenStopIds, ...seen] },
          { maxSolutions: 4, maxExpansions: 3000 },
        ).solutions.some((s) => finishes(s.edges));
      }).length;
      return { open: open.length, viable };
    });
}

/**
 * The journey for a seed: its traveller, its premise, and a trip on this graph where the premise's
 * rule holds, matters and leaves real choices. Deterministic and bounded.
 */
export function buildJourney(graph: TransportGraph, seed: string): JourneyOutcome {
  const character = generateCharacter(seed);
  const plan = planStory(seed, character.persona);
  const rejections: JourneyOutcome["rejections"] = {};
  const reject = (reason: JourneyRejection) => {
    rejections[reason] = (rejections[reason] ?? 0) + 1;
  };
  const pools = stopPools(graph);
  // Its own stream, so a change to the cast or the wording moves no stop.
  const rng = createSeededRng(`${seed}|story|trip`);
  const situation = STORY_CATALOG.situations.find((s) => s.id === plan.situationId)!;

  for (let attempts = 1; attempts <= MAX_ATTEMPTS && pools.starts.length > 0; attempts++) {
    const start = pools.byId.get(pools.starts[Math.floor(rng() * pools.starts.length)]!)!;
    const reachable = findBoundedReachableTargets(graph, start.id, MIN_EDGES, MAX_EDGES);
    const targets = reachable.filter(
      (id) => situation.destinationModes.length === 0 || situation.destinationModes.includes(pools.byId.get(id)!.mode),
    );
    const target = targets[Math.floor(rng() * targets.length)];
    const fastest =
      target === undefined
        ? undefined
        : findConstrainedSolutions(graph, { startStopId: start.id, targetStopId: target }, { maxSolutions: 1, maxExpansions: 3000 }).solutions[0];
    if (target === undefined || !fastest) {
      reject("no_route");
      continue;
    }
    const destination = pools.byId.get(target)!;
    const objectives = candidateObjectives(plan, fastest, reachable, pools, rng);
    if (objectives.length === 0) reject("rule_does_not_matter");

    for (const objective of objectives) {
      const trip: StoryTrip = { start, destination, objective };
      if (validateStory(plan, character.persona, trip).length > 0) {
        reject("story_mismatch");
        continue;
      }
      if (!looksSolvable(graph, trip)) {
        reject("unsolvable_with_rule");
        continue;
      }
      if ((plan.family === "faster" || plan.family === "fewer-transfers") && !hasTradeoff(graph, trip, fastest)) {
        reject("no_tradeoff");
        continue;
      }
      const puzzle = assemblePuzzle(graph, {
        seed,
        mode: "story",
        templateId: TEMPLATE[plan.family],
        startStopId: start.id,
        destinationStopId: destination.id,
        constraints: objectiveConstraints(objective),
        simulatedDisruption: objective.family === "closed-stop",
      });
      if (!puzzle) reject("unsolvable_with_rule");
      else if (puzzle.challenge.baseline.totalCost > fastest.totalCost * MAX_DETOUR) reject("detour_too_long");
      else if (puzzle.quality.choicePoints < MIN_CHOICE_POINTS) reject("too_few_choices");
      else if (!viableOptions(graph, puzzle).some((m) => m.viable >= 2)) reject("single_way_through");
      else {
        const journey: StoryJourney = {
          identity: {
            ...character.identity,
            storyGeneratorVersion: plan.storyGeneratorVersion,
            storyCatalogVersion: plan.storyCatalogVersion,
            journeyGeneratorVersion: JOURNEY_GENERATOR_VERSION,
            datasetVersion: graph.datasetVersion,
            challengeGeneratorVersion: CHALLENGE_GENERATOR_VERSION,
            rulesetVersion: RULESET_VERSION,
            scoringVersion: SCORING_VERSION,
          },
          character,
          plan,
          trip,
          puzzle: { ...puzzle, attemptsUsed: attempts },
          copy: writeStory(plan, character.persona, trip),
        };
        return { journey, attempts, rejections };
      }
    }
  }
  return { journey: null, attempts: MAX_ATTEMPTS, rejections };
}

/** What a player would notice repeating about the person and the text. Known before any trip is solved. */
function themeKeys(persona: Persona, plan: StoryPlan): string[] {
  return [premiseKey(plan), `name|${persona.nameId}`, `reason|${plan.reasonId}`];
}

/** Everything a player would notice repeating: the theme, and the trip in either direction. */
export function journeyKeys(journey: StoryJourney): string[] {
  const ends = [journey.trip.start.id, journey.trip.destination.id].sort();
  return [...themeKeys(journey.character.persona, journey.plan), ends.join(">")];
}

/** Keys `journeyKeys` gives per journey, for callers that keep the last few journeys. */
export const KEYS_PER_JOURNEY = 4;

/**
 * A new journey that repeats nothing in `recentKeys`. Tries `seed`, then `seed~1`, `seed~2` …; each
 * is a different person, story and trip, so a seed with no trip is skipped, never bent to fit. The
 * returned journey's own seed rebuilds it with `buildJourney`. If every try repeats something, the
 * first one that works is used; null only when none does.
 */
export function nextJourney(graph: TransportGraph, seed: string, recentKeys: readonly string[], maxTries = 24): StoryJourney | null {
  const seeds = Array.from({ length: maxTries }, (_, i) => (i === 0 ? seed : `${seed}~${i}`));
  const repeats = (keys: readonly string[]) => keys.some((k) => recentKeys.includes(k));
  for (const s of seeds) {
    const { persona } = generateCharacter(s);
    // Turned down before solving: most repeats cost no search.
    if (repeats(themeKeys(persona, planStory(s, persona)))) continue;
    const { journey } = buildJourney(graph, s);
    if (journey && !repeats(journeyKeys(journey))) return journey;
  }
  for (const s of seeds) {
    const { journey } = buildJourney(graph, s);
    if (journey) return journey;
  }
  return null;
}
