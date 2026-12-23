export { APPEARANCE_CATALOG, PERSONA_CATALOG } from "./catalog.js";
export { describePersona, generateCharacter } from "./generate.js";
export { sampleCharacters } from "./sample.js";
export type { CharacterSampleReport } from "./sample.js";
export {
  APPEARANCE_CATALOG_VERSION,
  CHARACTER_GENERATOR_VERSION,
  PERSONA_CATALOG_VERSION,
} from "./types.js";
export type {
  Accessory,
  AgeBand,
  Appearance,
  AppearanceCatalog,
  CatalogEntry,
  Character,
  CharacterIdentity,
  CharacterIssue,
  HairStyle,
  Occupation,
  OccupationKind,
  Persona,
  PersonaCatalog,
  RoutePreference,
  Swatch,
  TravelContext,
} from "./types.js";
export { validateAppearanceCatalog, validateCharacter, validatePersonaCatalog } from "./validate.js";
