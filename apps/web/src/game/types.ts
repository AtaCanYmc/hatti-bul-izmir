import type { ChallengeMode, DifficultyTier, MasteryTier, ScoreResult } from "../domain.js";

export type GeneratedMode = Exclude<ChallengeMode, "daily" | "story">;

/** What the player is solving. Puzzles are derived from this, never stored. */
export type Task =
  | { kind: "intro" }
  | { kind: "campaign"; levelId: string }
  | { kind: "daily"; dateKey: string }
  | { kind: "generated"; mode: GeneratedMode; seedIndex: number; difficulty: DifficultyTier | undefined }
  /** A story journey. The seed rebuilds it; `identity` tells whether this build still builds the same one. */
  | { kind: "story"; seed: string; identity: string };

export type HintLevel = 0 | 1 | 2 | 3;

/** One attempt at a task. Each move is the chosen edge plus any forced ride along the same line. */
export interface Attempt {
  moves: readonly (readonly string[])[];
  hintsUsed: HintLevel;
  /** Undos, plus resets of a started route: the planning bonus counts them (F27, D-021). */
  undoCount: number;
  hintText: string | null;
  confirmReset: boolean;
}

/** The scored verdict of a finished attempt. */
export interface Outcome {
  score: ScoreResult;
  mastery: MasteryTier;
  tradeoffNote: string;
  masteryReason: string;
}

/** Discriminated screens: each carries exactly the data that screen can show. */
export type Screen =
  | { name: "home" }
  | { name: "briefing"; task: Task }
  | { name: "planning"; task: Task; attempt: Attempt }
  | {
      name: "results";
      task: Task;
      attempt: Attempt;
      outcome: Outcome;
      /** Identifies this completion so side effects (progress, sounds) run exactly once. */
      completionId: number;
      /** Edges shown during "Rotayı Tekrar İzle"; null when not replaying. */
      replayStep: number | null;
      shareStatus: "idle" | "copied" | "failed";
    };

export type ScreenName = Screen["name"];

export type Overlay = "none" | "campaign" | "journal" | "pause" | "about";

export interface GameState {
  screen: Screen;
  overlay: Overlay;
  /** Europe/Istanbul date of the daily task offered on the home screen. */
  todayKey: string;
  /** Text for the polite live region. */
  announcement: string;
  /** A short visible note for refused input (F21); `id` lets a timer clear only its own note. */
  notice: { id: number; text: string } | null;
  tutorialDismissed: boolean;
  /** An unfinished story could not be restored after a reload; the home screen says so until a task starts. */
  storyLost: boolean;
  completions: number;
}

export type GameAction =
  | { type: "startTask"; task: Task }
  | { type: "setDifficulty"; difficulty: DifficultyTier | undefined }
  | { type: "begin" }
  | { type: "move"; edgeIds: readonly string[]; announcement: string }
  | { type: "announce"; text: string }
  | { type: "undo" }
  | { type: "reset" }
  | { type: "hint"; text: string }
  | { type: "complete"; outcome: Outcome; announcement: string }
  | { type: "nextTask" }
  /** Plays the finished story again: same person, trip and rule. */
  | { type: "retry" }
  | { type: "goHome" }
  | { type: "openOverlay"; overlay: Exclude<Overlay, "none"> }
  | { type: "closeOverlay" }
  | { type: "togglePause" }
  | { type: "dismissTutorial" }
  | { type: "setToday"; dateKey: string }
  | { type: "replayStart" }
  | { type: "replayTick" }
  | { type: "shareCopied"; copied: boolean }
  /** Input that cannot be accepted: shown as a note and announced. Only during planning. */
  | { type: "refuse"; text: string }
  | { type: "clearNotice"; id: number };
