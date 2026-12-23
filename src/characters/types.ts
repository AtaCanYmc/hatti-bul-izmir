/**
 * Fictional travellers for İzmir'in Bir Günü (STORY-01, D-026). Pure data and contracts: no
 * rendering, no browser, no network. Persona and appearance come from separate catalogs and
 * separate random streams, so an appearance change never reshuffles who a person is, and nothing
 * about a person is inferred from how they look.
 */

/** How characters are drawn from the catalogs. Bump when the sampling procedure changes. */
export const CHARACTER_GENERATOR_VERSION = "1.0.0" as const;
/** Bump when an entry is added, removed or changed in the persona catalog. */
export const PERSONA_CATALOG_VERSION = "1.0.0" as const;
/** Bump when a part is added, removed or changed in the appearance catalog. */
export const APPEARANCE_CATALOG_VERSION = "1.0.0" as const;

/** Every catalog entry has an immutable id; labels are Turkish display copy. */
export interface CatalogEntry {
  id: string;
  label: string;
}

export type OccupationKind = "work" | "study" | "retired";

export interface AgeBand extends CatalogEntry {
  /** Inclusive lower bound; an adult cast only (S-D06). */
  minAge: number;
  /** Inclusive upper bound, or null for an open band. */
  maxAge: number | null;
}

export interface Occupation extends CatalogEntry {
  kind: OccupationKind;
  /** Age bands this occupation fits. A plausibility rule, never a demographic one. */
  ageBandIds: readonly string[];
}

/** Why the person is travelling today; the story template (STORY-03) builds on it. */
export interface TravelContext extends CatalogEntry {
  /** Occupation kinds the context fits; empty means any. */
  occupationKinds: readonly OccupationKind[];
}

/**
 * A route preference the story can mention. `soft` ones map to the existing mastery tradeoff
 * (fewer transfers or faster); `narrative` ones only colour the copy and never become a rule.
 */
export interface RoutePreference extends CatalogEntry {
  kind: "soft" | "narrative";
}

export interface PersonaCatalog {
  version: string;
  givenNames: readonly CatalogEntry[];
  ageBands: readonly AgeBand[];
  occupations: readonly Occupation[];
  contexts: readonly TravelContext[];
  interests: readonly CatalogEntry[];
  dispositions: readonly CatalogEntry[];
  routePreferences: readonly RoutePreference[];
}

/** A colour swatch for the portrait renderer (STORY-02). */
export interface Swatch extends CatalogEntry {
  hex: string;
}

export interface HairStyle extends CatalogEntry {
  /** False for styles with no visible hair, so a hair colour is not drawn. */
  hasHair: boolean;
}

export interface Accessory extends CatalogEntry {
  /** At most one accessory per group (one pair of glasses, one thing on the head). */
  group: "eyewear" | "head" | "ears";
  /** Accessory ids this one cannot be worn with (layering, e.g. a headscarf covers the ears). */
  excludes: readonly string[];
  /** Hair styles this one cannot be drawn over. */
  excludesHair: readonly string[];
}

export interface AppearanceCatalog {
  version: string;
  faces: readonly CatalogEntry[];
  skinTones: readonly Swatch[];
  hairStyles: readonly HairStyle[];
  hairColors: readonly Swatch[];
  eyes: readonly CatalogEntry[];
  eyeColors: readonly Swatch[];
  brows: readonly CatalogEntry[];
  mouths: readonly CatalogEntry[];
  outfits: readonly CatalogEntry[];
  outfitColors: readonly Swatch[];
  accessories: readonly Accessory[];
}

export interface Appearance {
  faceId: string;
  skinToneId: string;
  hairId: string;
  /** Null when the hair style shows no hair. */
  hairColorId: string | null;
  eyesId: string;
  eyeColorId: string;
  browsId: string;
  mouthId: string;
  outfitId: string;
  outfitColorId: string;
  /** Sorted by id, at most one per group. */
  accessoryIds: readonly string[];
}

export interface Persona {
  personId: string;
  /** The given name id; the display name is its label. */
  nameId: string;
  displayName: string;
  ageBandId: string;
  occupationId: string;
  contextId: string;
  /** Two distinct dispositions, sorted by id. */
  dispositionIds: readonly string[];
  /** Two distinct interests, sorted by id. */
  interestIds: readonly string[];
  routePreferenceId: string;
}

export interface CharacterIdentity {
  seed: string;
  characterGeneratorVersion: string;
  personaCatalogVersion: string;
  appearanceCatalogVersion: string;
}

export interface Character {
  identity: CharacterIdentity;
  persona: Persona;
  appearance: Appearance;
}

/** A problem found by a validator; empty lists mean valid. */
export interface CharacterIssue {
  path: string;
  message: string;
}
