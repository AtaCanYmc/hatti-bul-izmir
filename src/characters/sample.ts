import { APPEARANCE_CATALOG, PERSONA_CATALOG } from "./catalog.js";
import { generateCharacter } from "./generate.js";
import { CHARACTER_GENERATOR_VERSION, type AppearanceCatalog, type PersonaCatalog } from "./types.js";
import { validateCharacter } from "./validate.js";

export interface CharacterSampleReport {
  prefix: string;
  count: number;
  versions: { generator: string; personaCatalog: string; appearanceCatalog: string };
  invalid: number;
  firstIssues: string[];
  uniquePersonIds: number;
  uniquePersonas: number;
  uniqueAppearances: number;
  /** For each field, how often each id was drawn. Every catalog id is listed, unused ones as 0. */
  distribution: Record<string, Record<string, number>>;
}

/** Draws `count` characters from seeds `${prefix}-0` … and reports validity, variety and coverage. */
export function sampleCharacters(
  count: number,
  prefix: string,
  persona: PersonaCatalog = PERSONA_CATALOG,
  appearance: AppearanceCatalog = APPEARANCE_CATALOG,
): CharacterSampleReport {
  const dist: Record<string, Record<string, number>> = {};
  const seed = (field: string, ids: readonly string[]) => {
    dist[field] = Object.fromEntries([...ids].sort().map((id) => [id, 0]));
  };
  seed("name", persona.givenNames.map((e) => e.id));
  seed("ageBand", persona.ageBands.map((e) => e.id));
  seed("occupation", persona.occupations.map((e) => e.id));
  seed("context", persona.contexts.map((e) => e.id));
  seed("disposition", persona.dispositions.map((e) => e.id));
  seed("interest", persona.interests.map((e) => e.id));
  seed("routePreference", persona.routePreferences.map((e) => e.id));
  seed("face", appearance.faces.map((e) => e.id));
  seed("skinTone", appearance.skinTones.map((e) => e.id));
  seed("hair", appearance.hairStyles.map((e) => e.id));
  seed("hairColor", [...appearance.hairColors.map((e) => e.id), "none"]);
  seed("eyes", appearance.eyes.map((e) => e.id));
  seed("eyeColor", appearance.eyeColors.map((e) => e.id));
  seed("brows", appearance.brows.map((e) => e.id));
  seed("mouth", appearance.mouths.map((e) => e.id));
  seed("outfit", appearance.outfits.map((e) => e.id));
  seed("outfitColor", appearance.outfitColors.map((e) => e.id));
  seed("accessory", [...appearance.accessories.map((e) => e.id), "none"]);
  seed("accessoryCount", ["0", "1", "2"]);
  const bump = (field: string, id: string) => {
    dist[field]![id] = (dist[field]![id] ?? 0) + 1;
  };

  let invalid = 0;
  const firstIssues: string[] = [];
  const ids = new Set<string>();
  const personas = new Set<string>();
  const appearances = new Set<string>();
  for (let i = 0; i < count; i++) {
    const ch = generateCharacter(`${prefix}-${i}`, persona, appearance);
    const issues = validateCharacter(ch, persona, appearance);
    if (issues.length > 0) {
      invalid++;
      if (firstIssues.length < 5) firstIssues.push(`${ch.identity.seed}: ${issues[0]!.path} ${issues[0]!.message}`);
    }
    const p = ch.persona;
    const a = ch.appearance;
    ids.add(p.personId);
    // A persona is the same person whatever their id: compare everything but personId.
    personas.add(JSON.stringify({ ...p, personId: "" }));
    appearances.add(JSON.stringify(a));
    bump("name", p.nameId);
    bump("ageBand", p.ageBandId);
    bump("occupation", p.occupationId);
    bump("context", p.contextId);
    p.dispositionIds.forEach((d) => bump("disposition", d));
    p.interestIds.forEach((x) => bump("interest", x));
    bump("routePreference", p.routePreferenceId);
    bump("face", a.faceId);
    bump("skinTone", a.skinToneId);
    bump("hair", a.hairId);
    bump("hairColor", a.hairColorId ?? "none");
    bump("eyes", a.eyesId);
    bump("eyeColor", a.eyeColorId);
    bump("brows", a.browsId);
    bump("mouth", a.mouthId);
    bump("outfit", a.outfitId);
    bump("outfitColor", a.outfitColorId);
    if (a.accessoryIds.length === 0) bump("accessory", "none");
    a.accessoryIds.forEach((x) => bump("accessory", x));
    bump("accessoryCount", String(a.accessoryIds.length));
  }
  return {
    prefix,
    count,
    versions: { generator: CHARACTER_GENERATOR_VERSION, personaCatalog: persona.version, appearanceCatalog: appearance.version },
    invalid,
    firstIssues,
    uniquePersonIds: ids.size,
    uniquePersonas: personas.size,
    uniqueAppearances: appearances.size,
    distribution: dist,
  };
}
