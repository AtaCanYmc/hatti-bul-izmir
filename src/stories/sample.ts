import { createSeededRng } from "../challenges/prng.js";
import { generateCharacter, type Persona } from "../characters/index.js";
import type { RouteValidationResult } from "../routing/index.js";
import { STORY_CATALOG } from "./catalog.js";
import { planStory, premiseKey } from "./generate.js";
import type { StoryCopy, StoryObjective, StoryPlan, StoryStop, StoryTrip } from "./types.js";
import { validateStory } from "./validate.js";
import { MAX_BRIEF_LENGTH, writeOutcome, writeStory } from "./write.js";

export interface SampledStory {
  seed: string;
  persona: Persona;
  plan: StoryPlan;
  trip: StoryTrip;
  copy: StoryCopy;
  arrived: string;
  broken: string | null;
}

export interface StorySampleReport {
  prefix: string;
  count: number;
  versions: { storyGenerator: string; storyCatalog: string };
  uniqueBriefs: number;
  uniquePremises: number;
  fallbacks: number;
  longestBrief: number;
  /** Consecutive stories with the same situation and rule, before `freshPremise` filters them. */
  repeatedPremiseInARow: number;
  /** How often each entry was used. Every catalog id is listed, unused ones as 0. */
  distribution: Record<"archetype" | "family" | "reason" | "situation" | "timeBand", Record<string, number>>;
}

/**
 * A trip that fits the text, for reading the copy. The stops are random: it is not solved, and it is
 * not a playable puzzle (STORY-04 makes those).
 */
function sampleTrip(plan: StoryPlan, persona: Persona, stops: readonly StoryStop[]): StoryTrip {
  const rng = createSeededRng(`${plan.seed}|story|sample-trip`);
  const any = (pool: readonly StoryStop[]) => pool[Math.floor(rng() * pool.length)]!;
  const reason = STORY_CATALOG.reasons.find((r) => r.id === plan.reasonId)!;
  const situation = STORY_CATALOG.situations.find((s) => s.id === plan.situationId)!;
  const destinations = stops.filter(
    (s) =>
      (situation.destinationModes.length === 0 || situation.destinationModes.includes(s.mode)) &&
      (reason.modes.length === 0 || reason.modes.includes(s.mode)),
  );
  for (let i = 0; i < 100; i++) {
    const objective = ((): StoryObjective => {
      switch (plan.family) {
        case "allowed-modes":
          return { family: plan.family, modes: reason.modes };
        case "closed-stop":
        case "visit-stop":
          return { family: plan.family, stop: any(stops) };
        case "transfer-limit":
          return { family: plan.family, maxTransfers: 1 + Math.floor(rng() * 3) };
        case "faster":
        case "fewer-transfers":
          return { family: plan.family };
      }
    })();
    const trip = { start: any(stops), destination: any(destinations), objective };
    if (validateStory(plan, persona, trip).length === 0) return trip;
  }
  throw new Error(`no sample trip fits ${plan.seed}`);
}

/** A stand-in route result, only so the outcome sentences can be read. */
function sampleResult(trip: StoryTrip, brokenCode: string | null): RouteValidationResult {
  const limit = trip.objective.family === "transfer-limit" ? trip.objective.maxTransfers : 1;
  return {
    valid: brokenCode === null,
    errors: brokenCode === null ? [] : [{ code: brokenCode, message: "" }],
    stopIds: [],
    edges: [],
    totalCost: 24 * 60,
    transferCount: brokenCode === null ? limit : limit + 1,
    usedModes: [],
    hasCycle: false,
  };
}

/** Writes stories for seeds `${prefix}-0` … with random stops, for proofreading and distribution. */
export function sampleStories(count: number, prefix: string, stops: readonly StoryStop[]): { report: StorySampleReport; stories: SampledStory[] } {
  const zero = (entries: readonly { id: string }[]) => Object.fromEntries(entries.map((e) => [e.id, 0]).sort());
  const distribution: StorySampleReport["distribution"] = {
    archetype: zero(STORY_CATALOG.archetypes),
    family: zero(STORY_CATALOG.objectiveFamilies),
    reason: zero(STORY_CATALOG.reasons),
    situation: zero(STORY_CATALOG.situations),
    timeBand: zero(STORY_CATALOG.timeBands),
  };
  const stories: SampledStory[] = [];
  let repeated = 0;
  for (let i = 0; i < count; i++) {
    const seed = `${prefix}-${i}`;
    const { persona } = generateCharacter(seed);
    const plan = planStory(seed, persona);
    const trip = sampleTrip(plan, persona, stops);
    const brokenCode = STORY_CATALOG.objectiveFamilies.find((f) => f.id === plan.family)!.brokenCode;
    const previous = stories.at(-1);
    if (previous && premiseKey(previous.plan) === premiseKey(plan)) repeated++;
    stories.push({
      seed,
      persona,
      plan,
      trip,
      copy: writeStory(plan, persona, trip),
      arrived: writeOutcome(plan, persona, trip, sampleResult(trip, null)),
      broken: brokenCode === null ? null : writeOutcome(plan, persona, trip, sampleResult(trip, brokenCode)),
    });
    distribution.archetype[STORY_CATALOG.situations.find((s) => s.id === plan.situationId)!.archetypeId]!++;
    distribution.family[plan.family]!++;
    distribution.reason[plan.reasonId]!++;
    distribution.situation[plan.situationId]!++;
    distribution.timeBand[plan.timeBandId]!++;
  }
  return {
    report: {
      prefix,
      count,
      versions: { storyGenerator: stories[0]?.plan.storyGeneratorVersion ?? "", storyCatalog: STORY_CATALOG.version },
      uniqueBriefs: new Set(stories.map((s) => s.copy.brief)).size,
      uniquePremises: new Set(stories.map((s) => premiseKey(s.plan))).size,
      fallbacks: stories.filter((s) => s.copy.fallback).length,
      longestBrief: Math.max(0, ...stories.map((s) => s.copy.brief.length)),
      repeatedPremiseInARow: repeated,
      distribution,
    },
    stories,
  };
}

/** The proofreading sheet: every sentence a player could read, as a Markdown page. */
export function proofreadingSheet(stories: readonly SampledStory[]): string {
  const lines = [
    "# STORY-03 proofreading sheet",
    "",
    `Generated by \`make story-sample\`. ${stories.length} stories from seeds \`${stories[0]?.seed ?? ""}\` onwards. The stops are random and the`,
    "trips are not solved: this page is for reading the Turkish, not for judging routes. The numbers in the outcomes are stand-ins.",
    `Briefs are at most ${MAX_BRIEF_LENGTH} characters.`,
  ];
  stories.forEach((s, i) => {
    lines.push(
      "",
      `**${i + 1}. ${s.persona.displayName}, ${s.copy.timeLabel.toLocaleLowerCase("tr")}** (\`${s.plan.situationId}\` + \`${s.plan.reasonId}\`)`,
      "",
      `- ${s.copy.brief}`,
      `- Kural: ${s.copy.ruleLabel}`,
      `- Varınca: ${s.arrived}`,
      ...(s.broken ? [`- Kural bozulunca: ${s.broken}`] : []),
    );
  });
  return `${lines.join("\n")}\n`;
}
