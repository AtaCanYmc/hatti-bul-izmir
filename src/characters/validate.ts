import type {
  AppearanceCatalog,
  CatalogEntry,
  Character,
  CharacterIssue,
  PersonaCatalog,
} from "./types.js";

const HEX = /^#[0-9a-f]{6}$/;

function checkPool(issues: CharacterIssue[], path: string, entries: readonly CatalogEntry[]): Set<string> {
  const ids = new Set<string>();
  if (entries.length === 0) issues.push({ path, message: "pool is empty" });
  for (const e of entries) {
    if (!e.id) issues.push({ path, message: "entry without id" });
    if (!e.label.trim()) issues.push({ path: `${path}.${e.id}`, message: "entry without label" });
    if (ids.has(e.id)) issues.push({ path: `${path}.${e.id}`, message: "duplicate id" });
    ids.add(e.id);
  }
  return ids;
}

function checkRefs(issues: CharacterIssue[], path: string, refs: readonly string[], known: Set<string>): void {
  for (const r of refs) if (!known.has(r)) issues.push({ path, message: `unknown id "${r}"` });
}

/** Structural and reference checks for the persona catalog. */
export function validatePersonaCatalog(cat: PersonaCatalog): CharacterIssue[] {
  const issues: CharacterIssue[] = [];
  checkPool(issues, "givenNames", cat.givenNames);
  const bands = checkPool(issues, "ageBands", cat.ageBands);
  checkPool(issues, "occupations", cat.occupations);
  checkPool(issues, "contexts", cat.contexts);
  if (checkPool(issues, "interests", cat.interests).size < 2) issues.push({ path: "interests", message: "needs at least two entries" });
  if (checkPool(issues, "dispositions", cat.dispositions).size < 2) issues.push({ path: "dispositions", message: "needs at least two entries" });
  checkPool(issues, "routePreferences", cat.routePreferences);

  for (const b of cat.ageBands) {
    if (b.minAge < 18) issues.push({ path: `ageBands.${b.id}`, message: "the cast is adults only" });
    if (b.maxAge !== null && b.maxAge < b.minAge) issues.push({ path: `ageBands.${b.id}`, message: "maxAge below minAge" });
  }
  for (const o of cat.occupations) {
    if (o.ageBandIds.length === 0) issues.push({ path: `occupations.${o.id}`, message: "fits no age band" });
    checkRefs(issues, `occupations.${o.id}.ageBandIds`, o.ageBandIds, bands);
  }
  // Every occupation needs at least one context it can travel for, or sampling would dead-end.
  for (const o of cat.occupations) {
    if (!cat.contexts.some((c) => c.occupationKinds.length === 0 || c.occupationKinds.includes(o.kind))) {
      issues.push({ path: `occupations.${o.id}`, message: "no travel context fits this occupation" });
    }
  }
  return issues;
}

/** Structural, palette and layering checks for the appearance catalog. */
export function validateAppearanceCatalog(cat: AppearanceCatalog): CharacterIssue[] {
  const issues: CharacterIssue[] = [];
  checkPool(issues, "faces", cat.faces);
  checkPool(issues, "skinTones", cat.skinTones);
  const hair = checkPool(issues, "hairStyles", cat.hairStyles);
  checkPool(issues, "hairColors", cat.hairColors);
  checkPool(issues, "eyes", cat.eyes);
  checkPool(issues, "eyeColors", cat.eyeColors);
  checkPool(issues, "brows", cat.brows);
  checkPool(issues, "mouths", cat.mouths);
  checkPool(issues, "outfits", cat.outfits);
  checkPool(issues, "outfitColors", cat.outfitColors);
  const acc = checkPool(issues, "accessories", cat.accessories);

  for (const [path, swatches] of [
    ["skinTones", cat.skinTones],
    ["hairColors", cat.hairColors],
    ["eyeColors", cat.eyeColors],
    ["outfitColors", cat.outfitColors],
  ] as const) {
    for (const s of swatches) if (!HEX.test(s.hex)) issues.push({ path: `${path}.${s.id}`, message: `not a #rrggbb colour: ${s.hex}` });
  }
  if (!cat.hairStyles.some((h) => h.hasHair)) issues.push({ path: "hairStyles", message: "no style with visible hair" });

  const byId = new Map(cat.accessories.map((a) => [a.id, a]));
  for (const a of cat.accessories) {
    checkRefs(issues, `accessories.${a.id}.excludes`, a.excludes, acc);
    checkRefs(issues, `accessories.${a.id}.excludesHair`, a.excludesHair, hair);
    if (a.excludes.includes(a.id)) issues.push({ path: `accessories.${a.id}`, message: "excludes itself" });
    // Exclusions must be mutual, so the result never depends on which accessory was drawn first.
    for (const x of a.excludes) {
      if (byId.get(x) && !byId.get(x)!.excludes.includes(a.id)) {
        issues.push({ path: `accessories.${a.id}.excludes`, message: `"${x}" does not exclude "${a.id}" back` });
      }
    }
  }
  return issues;
}

/** Checks one generated character against the catalogs it claims to come from. */
export function validateCharacter(ch: Character, persona: PersonaCatalog, appearance: AppearanceCatalog): CharacterIssue[] {
  const issues: CharacterIssue[] = [];
  const has = (pool: readonly CatalogEntry[], id: string | null, path: string) => {
    if (id === null || !pool.some((e) => e.id === id)) issues.push({ path, message: `unknown id "${String(id)}"` });
  };
  const p = ch.persona;
  const a = ch.appearance;
  if (ch.identity.personaCatalogVersion !== persona.version) issues.push({ path: "identity", message: "persona catalog version differs" });
  if (ch.identity.appearanceCatalogVersion !== appearance.version) issues.push({ path: "identity", message: "appearance catalog version differs" });

  has(persona.givenNames, p.nameId, "persona.nameId");
  const name = persona.givenNames.find((n) => n.id === p.nameId);
  if (name && name.label !== p.displayName) issues.push({ path: "persona.displayName", message: "does not match the name's label" });
  has(persona.ageBands, p.ageBandId, "persona.ageBandId");
  has(persona.occupations, p.occupationId, "persona.occupationId");
  has(persona.contexts, p.contextId, "persona.contextId");
  has(persona.routePreferences, p.routePreferenceId, "persona.routePreferenceId");
  for (const id of p.interestIds) has(persona.interests, id, "persona.interestIds");
  for (const id of p.dispositionIds) has(persona.dispositions, id, "persona.dispositionIds");
  if (new Set(p.interestIds).size !== 2) issues.push({ path: "persona.interestIds", message: "needs two distinct interests" });
  if (new Set(p.dispositionIds).size !== 2) issues.push({ path: "persona.dispositionIds", message: "needs two distinct dispositions" });

  const occupation = persona.occupations.find((o) => o.id === p.occupationId);
  const context = persona.contexts.find((c) => c.id === p.contextId);
  if (occupation && !occupation.ageBandIds.includes(p.ageBandId)) issues.push({ path: "persona.ageBandId", message: "does not fit the occupation" });
  if (occupation && context && context.occupationKinds.length > 0 && !context.occupationKinds.includes(occupation.kind)) {
    issues.push({ path: "persona.contextId", message: "does not fit the occupation" });
  }

  has(appearance.faces, a.faceId, "appearance.faceId");
  has(appearance.skinTones, a.skinToneId, "appearance.skinToneId");
  has(appearance.hairStyles, a.hairId, "appearance.hairId");
  has(appearance.eyes, a.eyesId, "appearance.eyesId");
  has(appearance.eyeColors, a.eyeColorId, "appearance.eyeColorId");
  has(appearance.brows, a.browsId, "appearance.browsId");
  has(appearance.mouths, a.mouthId, "appearance.mouthId");
  has(appearance.outfits, a.outfitId, "appearance.outfitId");
  has(appearance.outfitColors, a.outfitColorId, "appearance.outfitColorId");
  const style = appearance.hairStyles.find((h) => h.id === a.hairId);
  if (style?.hasHair) has(appearance.hairColors, a.hairColorId, "appearance.hairColorId");
  else if (a.hairColorId !== null) issues.push({ path: "appearance.hairColorId", message: "set for a style with no visible hair" });

  const worn = a.accessoryIds.map((id) => appearance.accessories.find((x) => x.id === id));
  const groups = new Set<string>();
  worn.forEach((x, i) => {
    if (!x) return issues.push({ path: "appearance.accessoryIds", message: `unknown id "${a.accessoryIds[i]}"` });
    if (groups.has(x.group)) issues.push({ path: "appearance.accessoryIds", message: `two accessories in group ${x.group}` });
    groups.add(x.group);
    if (x.excludesHair.includes(a.hairId)) issues.push({ path: "appearance.accessoryIds", message: `${x.id} cannot be drawn over ${a.hairId}` });
    for (const y of a.accessoryIds) if (x.excludes.includes(y)) issues.push({ path: "appearance.accessoryIds", message: `${x.id} cannot be worn with ${y}` });
  });
  if ([...a.accessoryIds].sort().join() !== a.accessoryIds.join()) issues.push({ path: "appearance.accessoryIds", message: "not sorted" });
  return issues;
}
