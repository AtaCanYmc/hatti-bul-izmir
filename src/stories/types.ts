import type { RouteConstraintSet, RouteValidationError } from "../routing/index.js";
import type { OccupationKind } from "../characters/index.js";
import type { TransitMode } from "../transit-schema/index.js";

/**
 * Story premises and Turkish copy for İzmir'in Bir Günü (STORY-03, D-028). Pure data and text: a
 * story explains a rule the solver already checks, and never invents one. Choosing the stops and
 * proving the trip solvable is STORY-04's job.
 */

/** How a premise is drawn from the catalog. Bump when the sampling procedure changes. */
export const STORY_GENERATOR_VERSION = "1.0.0" as const;
/** Bump when an entry or its wording changes. */
export const STORY_CATALOG_VERSION = "1.0.0" as const;

export type TimeBandId = "morning" | "midday" | "afternoon" | "evening";
export type OriginContext = "home" | "work" | "out";
export type DestinationContext = "appointment" | "errand" | "family" | "friend" | "home" | "outing" | "school" | "work";
export type SocialContext = "alone" | "classmates" | "family" | "friend";

export type ObjectiveFamilyId =
  | "allowed-modes"
  | "closed-stop"
  | "faster"
  | "fewer-transfers"
  | "transfer-limit"
  | "visit-stop";

/** A stop as the copy needs it. The mode tells apart stops that share a name. */
export interface StoryStop {
  id: string;
  name: string;
  mode: TransitMode;
}

/** What the player must (or would like to) do, with its parameters. The source of truth, never the text. */
export type StoryObjective =
  | { family: "allowed-modes"; modes: readonly TransitMode[] }
  | { family: "closed-stop"; stop: StoryStop }
  | { family: "faster" }
  | { family: "fewer-transfers" }
  | { family: "transfer-limit"; maxTransfers: number }
  | { family: "visit-stop"; stop: StoryStop };

export interface ObjectiveFamily {
  id: ObjectiveFamilyId;
  /** Hard rules decide validity. Soft ones name the existing mastery tradeoff and never fail a route. */
  kind: "hard" | "soft";
  /** The engine constraint a hard rule becomes; null for soft ones. */
  constraint: Exclude<keyof RouteConstraintSet, "startStopId" | "targetStopId"> | null;
  /** The validator's error code when the hard rule is broken; null for soft ones. */
  brokenCode: RouteValidationError["code"] | null;
  /** The unambiguous rule, shown apart from the story. */
  ruleLabel: string;
  /** Plain copy for when a story text cannot be used. */
  fallbackReason: string;
  /** Shown when this rule was broken; null for soft ones. */
  broken: string | null;
}

export interface TimeBand {
  id: TimeBandId;
  label: string;
  /** Inside a sentence. Scene-setting only: never a clock or a timetable (S-D04). */
  phrase: string;
}

export interface Archetype {
  id: string;
  label: string;
}

/** The first sentence: why this person is going there. */
export interface Situation {
  id: string;
  archetypeId: string;
  /** Persona travel contexts it fits (STORY-01 catalog ids). */
  contextIds: readonly string[];
  /** Occupation kinds it fits; empty means any. */
  occupationKinds: readonly OccupationKind[];
  /** Persona interests of which one is needed; empty means none. */
  interestIds: readonly string[];
  origin: OriginContext;
  destination: DestinationContext;
  social: SocialContext;
  timeBandIds: readonly TimeBandId[];
  /** Modes the destination stop must have for the text to be true; empty means any. */
  destinationModes: readonly TransitMode[];
  brief: string;
  /** One sentence for a valid route. */
  arrived: string;
}

/** The second sentence: why the rule matters to this person. */
export interface Reason {
  id: string;
  family: ObjectiveFamilyId;
  /** For `allowed-modes`: the modes the sentence allows. Empty for every other family. */
  modes: readonly TransitMode[];
  /** Situations it fits by archetype; empty means any. */
  archetypeIds: readonly string[];
  excludesSituationIds: readonly string[];
  /** Interests of which one is needed; empty means none. */
  interestIds: readonly string[];
  excludesInterestIds: readonly string[];
  excludesPreferenceIds: readonly string[];
  text: string;
  /** One sentence for a valid route. */
  done: string;
  /** Replaces the family's `broken` sentence; null keeps it. */
  broken: string | null;
}

export interface StoryCatalog {
  version: string;
  timeBands: readonly TimeBand[];
  archetypes: readonly Archetype[];
  situations: readonly Situation[];
  objectiveFamilies: readonly ObjectiveFamily[];
  reasons: readonly Reason[];
  /** First sentence of the fallback copy. */
  fallbackBrief: string;
  fallbackArrived: string;
  /** For a route that is invalid for a reason other than the story's own rule. */
  invalidRoute: string;
}

/** The premise for a seed, before any stop is chosen. */
export interface StoryPlan {
  seed: string;
  storyGeneratorVersion: string;
  storyCatalogVersion: string;
  situationId: string;
  timeBandId: TimeBandId;
  family: ObjectiveFamilyId;
  reasonId: string;
}

export interface StoryTrip {
  start: StoryStop;
  destination: StoryStop;
  objective: StoryObjective;
}

export interface StoryCopy {
  timeLabel: string;
  /** One or two sentences of fiction. */
  brief: string;
  /** The rule in plain words, or a preference marked as not required. */
  ruleLabel: string;
  ruleKind: "hard" | "soft";
  /** True when the plain fallback copy was used. */
  fallback: boolean;
}

/** What happened, from the route validator's result. */
export type StoryOutcome = "arrived" | "rule-broken" | "invalid-route";

export interface StoryIssue {
  path: string;
  message: string;
}
