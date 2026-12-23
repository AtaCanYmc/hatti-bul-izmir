import { placePhrase, type Challenge, type StoryStop } from "../domain.js";
import type { RouteView } from "./selectors.js";
import type { World } from "./world.js";

/** Where a rule stands on the route so far, in one line. */
export interface RuleProgress {
  text: string;
  tone: "open" | "done" | "missed";
}

/** The stops a task makes the player pass, in every mode. */
export function requiredStops(world: World, challenge: Challenge): StoryStop[] {
  return (challenge.constraints.requiredStopIds ?? []).flatMap((id) => {
    const stop = world.graph.nodes.get(id)?.stop;
    return stop ? [{ id, name: stop.name, mode: stop.mode }] : [];
  });
}

/** The first required stop the route has not been to; the map marks it. */
export function pendingVisitStopId(challenge: Challenge, routeStopIds: readonly string[]): string | null {
  return challenge.constraints.requiredStopIds?.find((id) => !routeStopIds.includes(id)) ?? null;
}

export function visitProgress(stop: StoryStop, route: Pick<RouteView, "routeStopIds" | "atDestination">): RuleProgress {
  const place = placePhrase(stop, "dat");
  if (route.routeStopIds.includes(stop.id)) return { text: `${place} uğradın`, tone: "done" };
  return route.atDestination ? { text: `${place} uğramadın`, tone: "missed" } : { text: `önce ${place} uğra`, tone: "open" };
}
