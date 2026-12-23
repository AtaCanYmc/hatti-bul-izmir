export { checkChallengeSolvability, generateSeededChallenge } from "./generator.js";
export { createSeededRng, hashSeed, seededShuffle } from "./prng.js";
export {
  assemblePuzzle,
  benchmarkPuzzleGeneration,
  buildPinnedPuzzle,
  countChoicePoints,
  findBoundedReachableTargets,
  generatePuzzle,
  MIN_CHOICE_POINTS,
  routeMoves,
} from "./puzzleEngine.js";
export { PLANNING_BONUS_CODE, routeScore, scorePlayerRoute, type PlayContext } from "./scoring.js";
export { findConstrainedSolutions, solveChallenge } from "./solver.js";
export { CHALLENGE_GENERATOR_VERSION, RULESET_VERSION, SCORING_VERSION } from "./types.js";
export type {
  BenchmarkReport,
  DifficultyTier,
  GeneratedPuzzle,
  GeneratePuzzleOptions,
  GeneratePuzzleOutcome,
  PuzzleQualityMetrics,
  PinnedPuzzle,
  PuzzleDefinition,
  PuzzleTemplateId,
  RejectionReason,
} from "./puzzleEngine.js";
export type { ConstrainedSearchOptions, ConstrainedSolution } from "./solver.js";
export type {
  Challenge,
  ChallengeBaseline,
  ChallengeMode,
  ChallengeSolvabilityResult,
  GenerateChallengeOptions,
  ScoreBreakdownItem,
  ScoreResult,
} from "./types.js";
