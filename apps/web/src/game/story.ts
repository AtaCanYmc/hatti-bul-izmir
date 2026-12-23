import {
  buildJourney,
  hashSeed,
  KEYS_PER_JOURNEY,
  journeyKeys,
  nextJourney,
  STORY_CATALOG,
  type GraphEdge,
  type StoryJourney,
  type TransitMode,
} from "../domain.js";
import type { RouteView } from "./selectors.js";
import type { Task } from "./types.js";
import { visitProgress, type RuleProgress } from "./visit.js";
import type { World } from "./world.js";

export type StoryTask = Extract<Task, { kind: "story" }>;

/** Open to every player as a beta (D-034). With `false` only a `?hikaye` address shows the mode; saves stay. */
const STORY_MODE_PUBLIC = true;

const isStoryAddress = (search: string) => /[?&]hikaye(?:[=&]|$)/.test(search);

export function isStoryModeOn(search: string): boolean {
  return STORY_MODE_PUBLIC || isStoryAddress(search);
}

/** A new story avoids the name, premise, reason and stops of the last six journeys. */
export const RECENT_STORY_KEYS = 6 * KEYS_PER_JOURNEY;

export function rememberJourney(recentKeys: readonly string[], journey: StoryJourney): string[] {
  return [...recentKeys, ...journeyKeys(journey)].slice(-RECENT_STORY_KEYS);
}

const journeysByWorld = new WeakMap<World, Map<string, StoryJourney | null>>();

function journeys(world: World): Map<string, StoryJourney | null> {
  let cache = journeysByWorld.get(world);
  if (!cache) journeysByWorld.set(world, (cache = new Map()));
  return cache;
}

/** The journey a seed stands for, built once: every rerender gets the same object. */
export function resolveStory(world: World, seed: string): StoryJourney | null {
  const cache = journeys(world);
  if (!cache.has(seed)) cache.set(seed, buildJourney(world.graph, seed).journey);
  return cache.get(seed)!;
}

/**
 * What makes a journey this one, as one comparable string: every version it was built from, plus a
 * hash of what the player sees and plans (person, portrait parts, wording, trip, rule). The hash
 * catches a change that was released without its version bump.
 */
export function storyIdentity(journey: StoryJourney): string {
  const { identity, character, trip, copy, puzzle } = journey;
  const parts = Object.entries(identity)
    .map(([k, v]) => `${k}=${v}`)
    .sort();
  const content = hashSeed(JSON.stringify([character, trip, copy, puzzle.challenge])).toString(36);
  return [...parts, `content=${content}`].join(";");
}

/** A new story, unlike the recent ones where possible. Null when no seed near this one gives a trip. */
export function drawStory(world: World, seed: string, recentKeys: readonly string[]): { task: StoryTask; journey: StoryJourney } | null {
  const journey = nextJourney(world.graph, seed, recentKeys);
  if (!journey) return null;
  journeys(world).set(journey.plan.seed, journey);
  return { task: { kind: "story", seed: journey.plan.seed, identity: storyIdentity(journey) }, journey };
}

/** A seed as this game writes them; anything else in a save or an address is ignored. */
export const STORY_SEED = /^[\w~-]{1,64}$/;

/** The address parameter that names a journey. */
export const STORY_LINK_PARAM = "yolculuk";

/** What a playtest address asks for: one given journey, told with or without its person (D-032). */
export interface StoryLink {
  seed: string | null;
  /** The same trip and rule without the person: the control condition. */
  plain: boolean;
}

/** `?hikaye&yolculuk=<seed>&sade`. Nothing without `hikaye`. */
export function readStoryLink(search: string): StoryLink {
  if (!isStoryAddress(search)) return { seed: null, plain: false };
  const params = new URLSearchParams(search);
  const seed = params.get(STORY_LINK_PARAM);
  return { seed: seed && STORY_SEED.test(seed) ? seed : null, plain: params.has("sade") };
}

/** The task for a known seed, or null when it gives no trip. */
export function storyTaskFor(world: World, seed: string): StoryTask | null {
  const journey = resolveStory(world, seed);
  return journey && { kind: "story", seed, identity: storyIdentity(journey) };
}

/** Whether this build still makes the same journey from a saved task. */
export function isCurrentStory(world: World, task: StoryTask): boolean {
  const journey = resolveStory(world, task.seed);
  return journey !== null && storyIdentity(journey) === task.identity;
}

/** Where the story's rule stands on the route so far, in one line. */
export function storyProgress(
  journey: StoryJourney,
  route: Pick<RouteView, "routeStopIds" | "atDestination" | "transfers">,
): RuleProgress {
  const o = journey.trip.objective;
  switch (o.family) {
    case "visit-stop":
      return visitProgress(o.stop, route);
    case "transfer-limit": {
      const left = o.maxTransfers - route.transfers;
      if (left < 0) return { text: "aktarma sınırını aştın", tone: "missed" };
      return { text: left === 0 ? "aktarma hakkın kalmadı" : `${left} aktarma hakkın var`, tone: "open" };
    }
    case "closed-stop":
    case "faster":
    case "fewer-transfers":
      return { text: journey.copy.ruleLabel, tone: "open" };
  }
}

/** The mark on an arrived pass: BULUŞTU only when the story is about meeting someone. */
export function arrivalStamp(journey: StoryJourney): string {
  const situation = STORY_CATALOG.situations.find((s) => s.id === journey.plan.situationId);
  return situation && situation.social !== "alone" ? "BULUŞTU" : "VARDI";
}

export interface PassRide {
  mode: TransitMode;
  routeId: string;
}

/** Lines ridden, in order, on the way to the stop to visit and from there to the end. */
export function passRides(edges: readonly GraphEdge[], visitStopId: string | null): { toVisit: PassRide[]; toEnd: PassRide[] } {
  const split = visitStopId ? edges.findIndex((e) => e.to === visitStopId) + 1 : 0;
  const rides = (part: readonly GraphEdge[]) => {
    const out: PassRide[] = [];
    for (const e of part) {
      if (e.kind === "route" && out.at(-1)?.routeId !== e.routeId) out.push({ mode: e.mode as TransitMode, routeId: e.routeId });
    }
    return out;
  };
  return { toVisit: rides(edges.slice(0, split)), toEnd: rides(edges.slice(split)) };
}
