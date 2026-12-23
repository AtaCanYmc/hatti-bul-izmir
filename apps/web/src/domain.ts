/**
 * The web app's only door into the framework-free domain core (`/src`).
 * ESLint enforces that every other web module imports domain code from here.
 */
export {
  ACHIEVEMENTS,
  buildDailyPuzzle,
  buildIntroPuzzle,
  buildIzmirCampaign,
  evaluateMasteryTier,
  explainMasteryTr,
  explainParetoTradeoffTr,
  formatShareableDailyResult,
  getIstanbulDailyDateKey,
  getProgressiveHint,
  isCampaignLevelUnlocked,
  LEGACY_V1_STORAGE_KEY,
  MASTERY_LABELS_TR,
  parseProgressState,
  recordCampaignAttempt,
  recordDailyAttempt,
  recordJourneyCompletion,
  STORAGE_KEY,
} from "../../../src/campaign/index.js";
export type {
  CampaignChapter,
  CampaignChapterId,
  CampaignLevel,
  MasteryTier,
  PlayerProgressState,
} from "../../../src/campaign/index.js";
export { generatePuzzle, hashSeed, scorePlayerRoute, solveChallenge } from "../../../src/challenges/index.js";
export type {
  Challenge,
  ChallengeMode,
  ConstrainedSolution,
  DifficultyTier,
  GeneratedPuzzle,
  ScoreResult,
} from "../../../src/challenges/index.js";
export {
  buildJourney,
  journeyKeys,
  KEYS_PER_JOURNEY,
  nextJourney,
  placePhrase,
  STORY_CATALOG,
  storyOutcome,
  writeOutcome,
} from "../../../src/stories/index.js";
export type { JourneyIdentity, StoryJourney, StoryStop } from "../../../src/stories/index.js";
export { APPEARANCE_CATALOG, generateCharacter } from "../../../src/characters/index.js";
export type { Appearance, AppearanceCatalog, Character } from "../../../src/characters/index.js";
export { buildTransportGraph } from "../../../src/graph/index.js";
export type { GraphEdge, TransportGraph } from "../../../src/graph/index.js";
export { countTransfers, listMoveOptions } from "../../../src/routing/index.js";
export type { MoveOption, RouteValidationError } from "../../../src/routing/index.js";
export type { TransitMode, TransitSnapshot } from "../../../src/transit-schema/index.js";
