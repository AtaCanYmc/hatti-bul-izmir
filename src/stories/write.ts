import { createSeededRng } from "../challenges/prng.js";
import type { Persona } from "../characters/index.js";
import type { RouteValidationResult } from "../routing/index.js";
import { STORY_CATALOG } from "./catalog.js";
import { modeList, numberWord, placePhrase, stopPhrase, transferPhrase, type TurkishCase } from "./turkish.js";
import type { StoryCatalog, StoryCopy, StoryObjective, StoryOutcome, StoryPlan, StoryTrip } from "./types.js";
import { validateStory } from "./validate.js";

/** Longest brief the travel pass has room for; anything longer uses the shorter fallback copy. */
export const MAX_BRIEF_LENGTH = 200;

/** Facts from the played route. */
type RouteFacts = Pick<RouteValidationResult, "edges" | "totalCost" | "transferCount">;

/** Whether the route's cost is a time. Some walks have no timing data and count one game point instead. */
const isTimed = (facts: RouteFacts) => facts.edges.every((e) => e.cost.unit === "seconds");

const CASES: readonly string[] = ["abl", "dat", "loc"];

/** Fills one slot, or returns null when the trip has nothing to put there. */
function slotValue(slot: string, persona: Persona, time: string, trip: StoryTrip, facts?: RouteFacts): string | null {
  const o: StoryObjective = trip.objective;
  const [key, kase] = slot.split(":");
  if (kase !== undefined && !CASES.includes(kase)) return null;
  const c = kase as TurkishCase | undefined;
  switch (key) {
    case "name":
      return c ? null : persona.displayName;
    case "time":
      return c ? null : time;
    case "dest":
      return c ? placePhrase(trip.destination, c) : null;
    case "via":
      return c && o.family === "visit-stop" ? placePhrase(o.stop, c) : null;
    case "viaStop":
      return !c && o.family === "visit-stop" ? stopPhrase(o.stop) : null;
    case "closed":
      return o.family === "closed-stop" ? stopPhrase(o.stop, c ?? "nom") : null;
    case "limit":
      return !c && o.family === "transfer-limit" ? numberWord(o.maxTransfers) : null;
    case "modes":
      return !c && o.family === "allowed-modes" ? modeList(o.modes) : null;
    case "transfers":
      return !c && facts ? transferPhrase(facts.transferCount) : null;
    case "minutes":
      return !c && facts && isTimed(facts) ? String(Math.max(1, Math.round(facts.totalCost / 60))) : null;
    default:
      return null;
  }
}

function fill(template: string, persona: Persona, time: string, trip: StoryTrip, facts?: RouteFacts): string {
  return template.replace(/\{([^}]*)\}/g, (_, slot: string) => {
    const value = slotValue(slot, persona, time, trip, facts);
    if (value === null) throw new Error(`story template has no value for {${slot}}: "${template}"`);
    return value;
  });
}

/** Looks the plan up and refuses a trip that does not match it: a story never advertises another rule. */
function resolve(plan: StoryPlan, persona: Persona, trip: StoryTrip, cat: StoryCatalog) {
  const issues = validateStory(plan, persona, trip, cat);
  if (issues.length > 0) throw new Error(`story ${plan.seed}: ${issues[0]!.path} ${issues[0]!.message}`);
  return {
    situation: cat.situations.find((s) => s.id === plan.situationId)!,
    reason: cat.reasons.find((r) => r.id === plan.reasonId)!,
    family: cat.objectiveFamilies.find((f) => f.id === plan.family)!,
    time: cat.timeBands.find((t) => t.id === plan.timeBandId)!,
  };
}

/** The brief and the rule. Throws when the trip does not fit the plan; long texts use the fallback. */
export function writeStory(plan: StoryPlan, persona: Persona, trip: StoryTrip, cat: StoryCatalog = STORY_CATALOG): StoryCopy {
  const { situation, reason, family, time } = resolve(plan, persona, trip, cat);
  const text = (t: string) => fill(t, persona, time.phrase, trip);
  const full = `${text(situation.brief)} ${text(reason.text)}`;
  const fallback = full.length > MAX_BRIEF_LENGTH;
  return {
    timeLabel: time.label,
    brief: fallback ? `${text(cat.fallbackBrief)} ${text(family.fallbackReason)}` : full,
    ruleLabel: text(family.ruleLabel),
    ruleKind: family.kind,
    fallback,
  };
}

/** What the validator's result means for this story. The first two are the only ones that name its rule. */
export function storyOutcome(plan: StoryPlan, result: RouteValidationResult, cat: StoryCatalog = STORY_CATALOG): StoryOutcome {
  if (result.valid) return "arrived";
  const code = cat.objectiveFamilies.find((f) => f.id === plan.family)?.brokenCode;
  return code && result.errors.some((e) => e.code === code) ? "rule-broken" : "invalid-route";
}

/** One sentence about what the played route really did. */
export function writeOutcome(
  plan: StoryPlan,
  persona: Persona,
  trip: StoryTrip,
  result: RouteValidationResult,
  cat: StoryCatalog = STORY_CATALOG,
): string {
  const { situation, reason, family, time } = resolve(plan, persona, trip, cat);
  const text = (t: string) => fill(t, persona, time.phrase, trip, result);
  switch (storyOutcome(plan, result, cat)) {
    case "arrived": {
      if (writeStory(plan, persona, trip, cat).fallback) return text(cat.fallbackArrived);
      const useReason = createSeededRng(`${plan.seed}|story|outcome`)() < 0.5 && (isTimed(result) || !reason.done.includes("{minutes}"));
      return text(useReason ? reason.done : situation.arrived);
    }
    case "rule-broken":
      return text(reason.broken ?? family.broken ?? cat.invalidRoute);
    case "invalid-route":
      return text(cat.invalidRoute);
  }
}
