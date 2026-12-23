import { createSeededRng, hashSeed } from "../challenges/prng.js";
import { APPEARANCE_CATALOG, PERSONA_CATALOG } from "./catalog.js";
import {
  CHARACTER_GENERATOR_VERSION,
  type Appearance,
  type AppearanceCatalog,
  type CatalogEntry,
  type Character,
  type Persona,
  type PersonaCatalog,
} from "./types.js";

type Rng = () => number;

/** Catalog order is not part of the contract: pools are sorted by immutable id before sampling. */
function byId<T extends CatalogEntry>(pool: readonly T[]): T[] {
  return [...pool].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function pick<T extends CatalogEntry>(rng: Rng, pool: readonly T[]): T {
  const sorted = byId(pool);
  if (sorted.length === 0) throw new Error("cannot sample from an empty catalog pool");
  return sorted[Math.floor(rng() * sorted.length)]!;
}

function pickDistinct<T extends CatalogEntry>(rng: Rng, pool: readonly T[], count: number): T[] {
  const left = byId(pool);
  const out: T[] = [];
  while (out.length < count && left.length > 0) out.push(left.splice(Math.floor(rng() * left.length), 1)[0]!);
  return byId(out);
}

/**
 * Named random streams. Each part of a character draws only from its own stream, so a change to
 * one catalog (say, a new hair style) leaves every other part of every character as it was.
 */
function stream(seed: string, name: "name" | "persona" | "appearance"): Rng {
  return createSeededRng(`${seed}|character|${name}`);
}

function personIdFor(seed: string): string {
  const key = `${seed}|${CHARACTER_GENERATOR_VERSION}`;
  const hex = (n: number) => n.toString(16).padStart(8, "0");
  return `p-${hex(hashSeed(key))}${hex(hashSeed(`${key}#2`))}`;
}

function generatePersona(seed: string, cat: PersonaCatalog): Persona {
  const name = pick(stream(seed, "name"), cat.givenNames);
  const rng = stream(seed, "persona");
  const occupation = pick(rng, cat.occupations);
  const ageBand = pick(rng, cat.ageBands.filter((b) => occupation.ageBandIds.includes(b.id)));
  const context = pick(
    rng,
    cat.contexts.filter((c) => c.occupationKinds.length === 0 || c.occupationKinds.includes(occupation.kind)),
  );
  const dispositions = pickDistinct(rng, cat.dispositions, 2);
  const interests = pickDistinct(rng, cat.interests, 2);
  const preference = pick(rng, cat.routePreferences);
  return {
    personId: personIdFor(seed),
    nameId: name.id,
    displayName: name.label,
    ageBandId: ageBand.id,
    occupationId: occupation.id,
    contextId: context.id,
    dispositionIds: dispositions.map((d) => d.id),
    interestIds: interests.map((i) => i.id),
    routePreferenceId: preference.id,
  };
}

/** How many accessories a portrait wears: none is common, two is rare. */
function accessoryCount(rng: Rng): number {
  const r = rng();
  return r < 0.4 ? 0 : r < 0.85 ? 1 : 2;
}

function generateAppearance(seed: string, cat: AppearanceCatalog): Appearance {
  const rng = stream(seed, "appearance");
  const face = pick(rng, cat.faces);
  const skin = pick(rng, cat.skinTones);
  const hair = pick(rng, cat.hairStyles);
  // Always drawn, so the stream stays aligned whether or not the style shows hair.
  const hairColor = pick(rng, cat.hairColors);
  const eyes = pick(rng, cat.eyes);
  const eyeColor = pick(rng, cat.eyeColors);
  const brows = pick(rng, cat.brows);
  const mouth = pick(rng, cat.mouths);
  const outfit = pick(rng, cat.outfits);
  const outfitColor = pick(rng, cat.outfitColors);

  const worn: (typeof cat.accessories)[number][] = [];
  for (let n = accessoryCount(rng); n > 0; n--) {
    const fits = cat.accessories.filter(
      (a) =>
        !a.excludesHair.includes(hair.id) &&
        !worn.some((w) => w.group === a.group || w.excludes.includes(a.id) || a.excludes.includes(w.id)),
    );
    if (fits.length === 0) break;
    worn.push(pick(rng, fits));
  }
  return {
    faceId: face.id,
    skinToneId: skin.id,
    hairId: hair.id,
    hairColorId: hair.hasHair ? hairColor.id : null,
    eyesId: eyes.id,
    eyeColorId: eyeColor.id,
    browsId: brows.id,
    mouthId: mouth.id,
    outfitId: outfit.id,
    outfitColorId: outfitColor.id,
    accessoryIds: byId(worn).map((a) => a.id),
  };
}

/**
 * The traveller for a seed. Same seed, generator version and catalogs give the same character,
 * byte for byte. Pure: callers that want a fresh traveller pass a fresh seed (the browser adapter
 * makes one from crypto entropy in STORY-05); this module never reads a clock or Math.random.
 */
export function generateCharacter(
  seed: string,
  personaCatalog: PersonaCatalog = PERSONA_CATALOG,
  appearanceCatalog: AppearanceCatalog = APPEARANCE_CATALOG,
): Character {
  return {
    identity: {
      seed,
      characterGeneratorVersion: CHARACTER_GENERATOR_VERSION,
      personaCatalogVersion: personaCatalog.version,
      appearanceCatalogVersion: appearanceCatalog.version,
    },
    persona: generatePersona(seed, personaCatalog),
    appearance: generateAppearance(seed, appearanceCatalog),
  };
}

/** Turkish display labels for a persona, looked up by id; the story copy in STORY-03 builds on these. */
export function describePersona(persona: Persona, cat: PersonaCatalog = PERSONA_CATALOG) {
  const label = (pool: readonly CatalogEntry[], id: string) => pool.find((e) => e.id === id)?.label ?? id;
  return {
    name: persona.displayName,
    ageBand: label(cat.ageBands, persona.ageBandId),
    occupation: label(cat.occupations, persona.occupationId),
    context: label(cat.contexts, persona.contextId),
    dispositions: persona.dispositionIds.map((id) => label(cat.dispositions, id)),
    interests: persona.interestIds.map((id) => label(cat.interests, id)),
    routePreference: label(cat.routePreferences, persona.routePreferenceId),
  };
}
