import { createSeededRng } from "../challenges/prng.js";
import { PERSONA_CATALOG, type Persona } from "../characters/index.js";
import { STORY_CATALOG } from "./catalog.js";
import {
  STORY_GENERATOR_VERSION,
  type ObjectiveFamily,
  type Reason,
  type Situation,
  type StoryCatalog,
  type StoryPlan,
} from "./types.js";

/** Catalog order is not part of the contract: pools are sorted by immutable id before sampling. */
function pick<T extends { id: string }>(rng: () => number, pool: readonly T[]): T {
  if (pool.length === 0) throw new Error("cannot sample from an empty story pool");
  const sorted = [...pool].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return sorted[Math.floor(rng() * sorted.length)]!;
}

const needsOne = (needed: readonly string[], has: readonly string[]) =>
  needed.length === 0 || needed.some((id) => has.includes(id));

export function situationFits(s: Situation, persona: Persona): boolean {
  const kind = PERSONA_CATALOG.occupations.find((o) => o.id === persona.occupationId)?.kind;
  return (
    s.contextIds.includes(persona.contextId) &&
    (s.occupationKinds.length === 0 || (kind !== undefined && s.occupationKinds.includes(kind))) &&
    needsOne(s.interestIds, persona.interestIds)
  );
}

/** A soft preference is told only about someone who has it, so a story never contradicts its person. */
export function familyFits(f: ObjectiveFamily, persona: Persona): boolean {
  return f.kind === "hard" || persona.routePreferenceId === f.id;
}

export function reasonFits(r: Reason, s: Situation, persona: Persona): boolean {
  return (
    (r.archetypeIds.length === 0 || r.archetypeIds.includes(s.archetypeId)) &&
    !r.excludesSituationIds.includes(s.id) &&
    needsOne(r.interestIds, persona.interestIds) &&
    !r.excludesInterestIds.some((id) => persona.interestIds.includes(id)) &&
    !r.excludesPreferenceIds.includes(persona.routePreferenceId)
  );
}

/**
 * The premise for a seed and its traveller: situation, time of day, rule and reason. It draws from its
 * own random stream and reads only the persona, so a new hair style never changes a story.
 */
export function planStory(seed: string, persona: Persona, cat: StoryCatalog = STORY_CATALOG): StoryPlan {
  const rng = createSeededRng(`${seed}|story|plan`);
  const situation = pick(rng, cat.situations.filter((s) => situationFits(s, persona)));
  const timeBand = pick(rng, cat.timeBands.filter((t) => situation.timeBandIds.includes(t.id)));
  const reasons = cat.reasons.filter((r) => reasonFits(r, situation, persona));
  const family = pick(
    rng,
    cat.objectiveFamilies.filter((f) => familyFits(f, persona) && reasons.some((r) => r.family === f.id)),
  );
  const reason = pick(rng, reasons.filter((r) => r.family === family.id));
  return {
    seed,
    storyGeneratorVersion: STORY_GENERATOR_VERSION,
    storyCatalogVersion: cat.version,
    situationId: situation.id,
    timeBandId: timeBand.id,
    family: family.id,
    reasonId: reason.id,
  };
}

/** What makes two stories feel the same, whoever they are about: the situation and the rule. */
export function premiseKey(plan: StoryPlan): string {
  return `${plan.situationId}|${plan.family}`;
}
