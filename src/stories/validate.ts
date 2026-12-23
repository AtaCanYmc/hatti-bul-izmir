import { PERSONA_CATALOG, type Persona, type PersonaCatalog } from "../characters/index.js";
import { STORY_CATALOG } from "./catalog.js";
import { familyFits, reasonFits, situationFits } from "./generate.js";
import { placePhrase } from "./turkish.js";
import type { DestinationContext, ObjectiveFamilyId, OriginContext, StoryCatalog, StoryIssue, StoryPlan, StoryTrip } from "./types.js";

/** Longest template, slots included. Finished briefs are measured again in `writeStory`. */
const MAX_TEMPLATE = 110;
const FAMILY_IDS: readonly ObjectiveFamilyId[] = [
  "allowed-modes", "closed-stop", "faster", "fewer-transfers", "transfer-limit", "visit-stop",
];

/** Slots that only one kind of rule can fill. */
const FAMILY_SLOTS: Record<ObjectiveFamilyId, readonly string[]> = {
  "allowed-modes": ["modes"],
  "closed-stop": ["closed", "closed:abl"],
  faster: [],
  "fewer-transfers": [],
  "transfer-limit": ["limit"],
  "visit-stop": ["via:abl", "via:dat", "via:loc", "viaStop"],
};
const BRIEF_SLOTS = ["name", "time", "dest:abl", "dest:dat", "dest:loc"];
const OUTCOME_SLOTS = ["name", "dest:abl", "dest:dat", "dest:loc", "transfers"];

/** Where each persona travel context may lead. */
const CONTEXT_DESTINATIONS: Record<string, readonly DestinationContext[]> = {
  appointment: ["appointment"],
  "commute-to-work": ["work"],
  errand: ["errand"],
  "going-home": ["home"],
  "going-to-class": ["school"],
  "meeting-friend": ["friend"],
  "visiting-family": ["family"],
  "weekend-outing": ["friend", "outing"],
};
const ORIGIN_KIND: Partial<Record<OriginContext, string>> = { work: "work" };
const DESTINATION_KIND: Partial<Record<DestinationContext, string>> = { school: "study", work: "work" };

/**
 * Claims the game cannot support (clock time, lateness, fares, access, crowding) and hints at the
 * answer. Matched on lower-cased text.
 */
const FORBIDDEN: readonly [RegExp, string][] = [
  [/geç kal|gecik|zamanında|vaktinde|yetiş|erken var/, "claims lateness or punctuality"],
  [/\d|saat (?:bir|iki|üç|dört|beş|altı|yedi|sekiz|dokuz|on)\b|son (?:sefer|vapur|tren|otobüs)/, "claims a clock time or number"],
  [/ücret|bilet|indirim/, "claims a fare"],
  [/asansör|engelli|basamak|kalabalık/, "claims access or crowding data"],
  [/en kısa|en hızlı|en iyi yol|üzerinden/, "hints at the best route"],
  [/üniversite|hastane|lise|okul|belediye|cami/, "names an institution"],
];
const MODE_WORDS = /vapur|metro|tramvay|izban|otobüs|raylı/;

function checkText(
  issues: StoryIssue[],
  path: string,
  text: string,
  slots: readonly string[],
  opts: { sentence?: boolean; modesAllowed?: boolean } = {},
): void {
  const add = (message: string): void => {
    issues.push({ path, message });
  };
  if (!text.trim()) return add("missing text");
  if (text.length > MAX_TEMPLATE) add(`longer than ${MAX_TEMPLATE} characters`);
  if (text !== text.trim() || /\s{2}|\s[.,;:]/.test(text)) add("stray whitespace");
  for (const m of text.matchAll(/\{([^}]*)\}/g)) {
    if (!slots.includes(m[1]!)) add(`slot {${m[1]}} cannot be filled here`);
  }
  if (/\{name\} \{(?:dest|via|closed)/.test(text)) add("needs a comma between the name and the stop");
  const plain = text.replace(/\{[^}]*\}/g, "");
  if (/[{}]/.test(plain)) add("unbalanced slot braces");
  if (opts.sentence !== false) {
    if (!/^(?:\{(?:name|closed)\}|\p{Lu})/u.test(text)) add("does not start like a sentence");
    if (!/[^.]\.$/.test(text) || /[.!?]\s/.test(plain)) add("must be exactly one sentence ending in a full stop");
  }
  const lower = plain.toLocaleLowerCase("tr");
  for (const [re, why] of FORBIDDEN) if (re.test(lower)) add(why);
  if (!opts.modesAllowed && MODE_WORDS.test(lower)) add("names a transport mode outside a mode rule");
}

function checkIds(issues: StoryIssue[], path: string, entries: readonly { id: string }[]): Set<string> {
  const ids = new Set<string>();
  if (entries.length === 0) issues.push({ path, message: "pool is empty" });
  for (const e of entries) {
    if (!e.id) issues.push({ path, message: "entry without id" });
    if (ids.has(e.id)) issues.push({ path: `${path}.${e.id}`, message: "duplicate id" });
    ids.add(e.id);
  }
  return ids;
}

/** The content linter: references, slots, wording, and that every rule maps to something the engine checks. */
export function validateStoryCatalog(cat: StoryCatalog, personas: PersonaCatalog = PERSONA_CATALOG): StoryIssue[] {
  const issues: StoryIssue[] = [];
  const refs = (path: string, ids: readonly string[], known: ReadonlySet<string>) => {
    for (const id of ids) if (!known.has(id)) issues.push({ path, message: `unknown id "${id}"` });
  };
  const contexts = new Set(personas.contexts.map((c) => c.id));
  const interests = new Set(personas.interests.map((i) => i.id));
  const preferences = new Set(personas.routePreferences.map((p) => p.id));
  const times = checkIds(issues, "timeBands", cat.timeBands);
  const archetypes = checkIds(issues, "archetypes", cat.archetypes);
  const situations = checkIds(issues, "situations", cat.situations);
  const families = checkIds(issues, "objectiveFamilies", cat.objectiveFamilies);
  checkIds(issues, "reasons", cat.reasons);

  for (const t of cat.timeBands) if (!t.label.trim() || !t.phrase.trim()) issues.push({ path: `timeBands.${t.id}`, message: "missing text" });
  for (const a of cat.archetypes) {
    if (!a.label.trim()) issues.push({ path: `archetypes.${a.id}`, message: "missing text" });
    if (!cat.situations.some((s) => s.archetypeId === a.id)) issues.push({ path: `archetypes.${a.id}`, message: "has no situation" });
  }

  for (const s of cat.situations) {
    const path = `situations.${s.id}`;
    refs(path, [s.archetypeId], archetypes);
    refs(path, s.contextIds, contexts);
    refs(path, s.interestIds, interests);
    refs(path, s.timeBandIds, times);
    if (s.contextIds.length === 0 || s.timeBandIds.length === 0) issues.push({ path, message: "fits no context or time of day" });
    for (const c of s.contextIds) {
      if (!CONTEXT_DESTINATIONS[c]?.includes(s.destination)) issues.push({ path, message: `context "${c}" does not lead to "${s.destination}"` });
    }
    if (s.origin === s.destination) issues.push({ path, message: "starts where it ends" });
    for (const kind of [ORIGIN_KIND[s.origin], DESTINATION_KIND[s.destination]]) {
      if (kind && (s.occupationKinds.length !== 1 || s.occupationKinds[0] !== kind)) issues.push({ path, message: `needs occupation kind "${kind}"` });
    }
    checkText(issues, `${path}.brief`, s.brief, BRIEF_SLOTS);
    for (const slot of ["{name}", "{time}", "{dest:"]) {
      if (!s.brief.includes(slot)) issues.push({ path: `${path}.brief`, message: `does not use ${slot}` });
    }
    checkText(issues, `${path}.arrived`, s.arrived, OUTCOME_SLOTS);
  }

  for (const id of FAMILY_IDS) if (!families.has(id)) issues.push({ path: "objectiveFamilies", message: `missing "${id}"` });
  for (const f of cat.objectiveFamilies) {
    const path = `objectiveFamilies.${f.id}`;
    const hard = f.kind === "hard";
    if (hard !== (f.constraint !== null) || hard !== (f.brokenCode !== null) || hard !== (f.broken !== null)) {
      issues.push({ path, message: "a hard rule needs a constraint, an error code and a broken text; a soft one has none" });
    }
    if (!hard && !preferences.has(f.id)) issues.push({ path, message: "soft rule without a persona preference" });
    if (!hard && !f.ruleLabel.includes("(zorunlu değil)")) issues.push({ path, message: "a preference must say it is not required" });
    const own = FAMILY_SLOTS[f.id] ?? [];
    const modesAllowed = f.id === "allowed-modes";
    checkText(issues, `${path}.ruleLabel`, f.ruleLabel, own, { sentence: false, modesAllowed });
    if (own.length > 0 && !own.some((slot) => f.ruleLabel.includes(`{${slot}}`))) {
      issues.push({ path: `${path}.ruleLabel`, message: "does not state the rule's value" });
    }
    checkText(issues, `${path}.fallbackReason`, f.fallbackReason, [...BRIEF_SLOTS, ...own], { modesAllowed });
    if (f.broken !== null) checkText(issues, `${path}.broken`, f.broken, [...OUTCOME_SLOTS, ...own], { modesAllowed });
    if (cat.reasons.filter((r) => r.family === f.id).length < 2) issues.push({ path, message: "needs at least two reasons" });
  }

  for (const r of cat.reasons) {
    const path = `reasons.${r.id}`;
    refs(path, [r.family], families);
    refs(path, r.archetypeIds, archetypes);
    refs(path, r.excludesSituationIds, situations);
    refs(path, [...r.interestIds, ...r.excludesInterestIds], interests);
    refs(path, r.excludesPreferenceIds, preferences);
    const modesAllowed = r.family === "allowed-modes";
    if (modesAllowed !== r.modes.length > 0) issues.push({ path, message: "exactly the allowed-modes reasons list modes" });
    const own = FAMILY_SLOTS[r.family] ?? [];
    checkText(issues, `${path}.text`, r.text, [...BRIEF_SLOTS, ...own], { modesAllowed });
    if (own.length > 0 && !modesAllowed && !own.some((slot) => r.text.includes(`{${slot}}`))) {
      issues.push({ path: `${path}.text`, message: "does not state the rule's value" });
    }
    // Only here: a route with no timing data gets the situation's sentence instead.
    checkText(issues, `${path}.done`, r.done, [...OUTCOME_SLOTS, "minutes", ...own], { modesAllowed });
    if (r.broken !== null) checkText(issues, `${path}.broken`, r.broken, [...OUTCOME_SLOTS, ...own], { modesAllowed });
  }

  checkText(issues, "fallbackBrief", cat.fallbackBrief, BRIEF_SLOTS);
  checkText(issues, "fallbackArrived", cat.fallbackArrived, OUTCOME_SLOTS);
  checkText(issues, "invalidRoute", cat.invalidRoute, OUTCOME_SLOTS);
  return issues;
}

/** Whether a plan fits its person and a trip fits the plan. STORY-04 rejects a trip on any issue. */
export function validateStory(plan: StoryPlan, persona: Persona, trip: StoryTrip, cat: StoryCatalog = STORY_CATALOG): StoryIssue[] {
  const issues: StoryIssue[] = [];
  const add = (path: string, message: string) => issues.push({ path, message });
  const situation = cat.situations.find((s) => s.id === plan.situationId);
  const reason = cat.reasons.find((r) => r.id === plan.reasonId);
  const family = cat.objectiveFamilies.find((f) => f.id === plan.family);
  if (plan.storyCatalogVersion !== cat.version) add("plan", `made with story catalog ${plan.storyCatalogVersion}`);
  if (!situation || !reason || !family) {
    add("plan", "unknown situation, reason or rule");
    return issues;
  }
  if (!situationFits(situation, persona)) add("situation", "does not fit the person");
  if (!situation.timeBandIds.includes(plan.timeBandId)) add("timeBand", "does not fit the situation");
  if (reason.family !== family.id) add("reason", "explains a different rule");
  if (!familyFits(family, persona)) add("objective", "is a preference the person does not have");
  if (!reasonFits(reason, situation, persona)) add("reason", "does not fit the person or situation");

  const { start, destination, objective } = trip;
  if (start.id === destination.id) add("trip", "starts where it ends");
  if (situation.destinationModes.length > 0 && !situation.destinationModes.includes(destination.mode)) {
    add("destination", "is not the kind of stop the story describes");
  }
  if (objective.family !== plan.family) {
    add("objective", `is "${objective.family}" but the story explains "${plan.family}"`);
    return issues;
  }
  switch (objective.family) {
    case "allowed-modes":
      if ([...objective.modes].sort().join() !== [...reason.modes].sort().join()) add("objective", "allows other modes than the story says");
      break;
    case "transfer-limit":
      if (!Number.isInteger(objective.maxTransfers) || objective.maxTransfers < 1 || objective.maxTransfers > 9) {
        add("objective", "transfer limit must be 1 to 9");
      }
      break;
    case "closed-stop":
    case "visit-stop":
      if (objective.stop.id === start.id || objective.stop.id === destination.id) add("objective", "is about the start or the destination");
      // "Göztepe'ye gidiyor. Önce Göztepe'ye uğrayacak": two stops, one name in the sentence.
      else if (objective.family === "visit-stop" && placePhrase(objective.stop, "dat") === placePhrase(destination, "dat")) {
        add("objective", "reads like the destination");
      }
      break;
    case "faster":
    case "fewer-transfers":
      break;
  }
  return issues;
}
