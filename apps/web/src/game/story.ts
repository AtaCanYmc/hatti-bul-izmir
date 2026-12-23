import {
  buildJourney,
  journeyKeys,
  nextJourney,
  placePhrase,
  STORY_CATALOG,
  type GraphEdge,
  type JourneyIdentity,
  type StoryJourney,
  type TransitMode,
} from "../domain.js";
import type { RouteView } from "./selectors.js";
import type { Task } from "./types.js";
import type { World } from "./world.js";

export type StoryTask = Extract<Task, { kind: "story" }>;

/** Off until the maintainer approves the screens (STORY-05 exit, D-030). `?hikaye` previews it. */
const STORY_MODE_PUBLIC = false;

export function isStoryModeOn(search: string): boolean {
  return STORY_MODE_PUBLIC || /[?&]hikaye(?:[=&]|$)/.test(search);
}

/** Journeys whose premise and stops a new story avoids; each adds two keys. */
const RECENT_JOURNEYS = 6;

export function rememberJourney(recentKeys: readonly string[], journey: StoryJourney): string[] {
  return [...recentKeys, ...journeyKeys(journey)].slice(-2 * RECENT_JOURNEYS);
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

/** Every version the journey was built from, as one comparable string. */
function versionsOf({ seed: _seed, ...versions }: JourneyIdentity): string {
  return Object.keys(versions)
    .sort()
    .map((k) => `${k}=${versions[k as keyof typeof versions]}`)
    .join(";");
}

/** A new story, unlike the recent ones where possible. Null when no seed near this one gives a trip. */
export function drawStory(world: World, seed: string, recentKeys: readonly string[]): { task: StoryTask; journey: StoryJourney } | null {
  const journey = nextJourney(world.graph, seed, recentKeys);
  if (!journey) return null;
  journeys(world).set(journey.plan.seed, journey);
  return { task: { kind: "story", seed: journey.plan.seed, versions: versionsOf(journey.identity) }, journey };
}

/** Whether this build still makes the same journey from a saved task. */
export function isCurrentStory(world: World, task: StoryTask): boolean {
  const journey = resolveStory(world, task.seed);
  return journey !== null && versionsOf(journey.identity) === task.versions;
}

/** The stop the story asks to visit, while the route has not been there. */
export function pendingVisitStopId(journey: StoryJourney, routeStopIds: readonly string[]): string | null {
  const o = journey.trip.objective;
  return o.family === "visit-stop" && !routeStopIds.includes(o.stop.id) ? o.stop.id : null;
}

export interface StoryProgress {
  text: string;
  tone: "open" | "done" | "missed";
}

/** Where the story's rule stands on the route so far, in one line. */
export function storyProgress(
  journey: StoryJourney,
  route: Pick<RouteView, "routeStopIds" | "atDestination" | "transfers">,
): StoryProgress {
  const o = journey.trip.objective;
  switch (o.family) {
    case "visit-stop": {
      const place = placePhrase(o.stop, "dat");
      if (!pendingVisitStopId(journey, route.routeStopIds)) return { text: `${place} uğradın`, tone: "done" };
      return route.atDestination ? { text: `${place} uğramadın`, tone: "missed" } : { text: `önce ${place} uğra`, tone: "open" };
    }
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
