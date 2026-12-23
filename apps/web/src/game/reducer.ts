import { difficultyChoices } from "./puzzle.js";
import type { Attempt, GameAction, GameState, Screen, Task } from "./types.js";

export const EMPTY_ATTEMPT: Attempt = { moves: [], hintsUsed: 0, undoCount: 0, hintText: null, confirmReset: false };

/** A fresh game on the home screen, back in a route restored after a reload, or on a linked story's brief. */
export function createInitialState(
  todayKey: string,
  resume: Extract<Screen, { name: "planning" | "briefing" }> | null = null,
  storyLost = false,
): GameState {
  return {
    screen: resume ?? { name: "home" },
    overlay: "none",
    todayKey,
    announcement: "",
    notice: null,
    tutorialDismissed: false,
    storyLost,
    completions: 0,
  };
}

function edgeCount(attempt: Attempt): number {
  return attempt.moves.reduce((sum, m) => sum + m.length, 0);
}

function toBriefing(state: GameState, task: Task): GameState {
  return {
    ...state,
    screen: { name: "briefing", task },
    overlay: "none",
    announcement: "",
    notice: null,
    todayKey: task.kind === "daily" ? task.dateKey : state.todayKey,
    tutorialDismissed: task.kind === "intro" ? false : state.tutorialDismissed,
    storyLost: false,
  };
}

/** Applies `update` only while planning; every other screen ignores attempt actions. */
function inPlanning(
  state: GameState,
  update: (screen: Extract<Screen, { name: "planning" }>) => GameState,
): GameState {
  return state.screen.name === "planning" ? update(state.screen) : state;
}

function withAttempt(
  state: GameState,
  screen: Extract<Screen, { name: "planning" }>,
  attempt: Attempt,
  announcement = state.announcement,
): GameState {
  // Any change to the route makes an earlier refusal note stale.
  return { ...state, screen: { ...screen, attempt }, announcement, notice: null };
}

/**
 * Pure game state machine. Invalid transitions (finishing twice, moving on the
 * result screen, a fourth hint, pausing outside play) return the state unchanged.
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "startTask":
      return toBriefing(state, action.task);

    case "setDifficulty": {
      const { screen } = state;
      if (screen.name !== "briefing" || screen.task.kind !== "generated") return state;
      if (!difficultyChoices(screen.task.mode).includes(action.difficulty)) return state;
      return toBriefing(state, { ...screen.task, difficulty: action.difficulty });
    }

    case "begin":
      if (state.screen.name !== "briefing") return state;
      return { ...state, screen: { name: "planning", task: state.screen.task, attempt: EMPTY_ATTEMPT } };

    case "move":
      return inPlanning(state, (screen) =>
        withAttempt(
          state,
          screen,
          { ...screen.attempt, moves: [...screen.attempt.moves, action.edgeIds], confirmReset: false, hintText: null },
          action.announcement,
        ),
      );

    case "announce":
      return { ...state, announcement: action.text };

    case "refuse":
      if (state.screen.name !== "planning") return state;
      return { ...state, announcement: action.text, notice: { id: (state.notice?.id ?? 0) + 1, text: action.text } };

    case "clearNotice":
      return state.notice?.id === action.id ? { ...state, notice: null } : state;

    case "undo":
      return inPlanning(state, (screen) => {
        if (screen.attempt.moves.length === 0) return state;
        return withAttempt(
          state,
          screen,
          {
            ...screen.attempt,
            moves: screen.attempt.moves.slice(0, -1),
            undoCount: screen.attempt.undoCount + 1,
            confirmReset: false,
            hintText: null,
          },
          "Son adım geri alındı.",
        );
      });

    case "reset":
      return inPlanning(state, (screen) => {
        const { attempt } = screen;
        if (attempt.moves.length === 0) return state;
        if (edgeCount(attempt) >= 2 && !attempt.confirmReset) {
          return withAttempt(state, screen, { ...attempt, confirmReset: true });
        }
        return withAttempt(
          state,
          screen,
          { ...attempt, moves: [], undoCount: attempt.undoCount + 1, confirmReset: false, hintText: null },
          "Rota sıfırlandı.",
        );
      });

    case "hint":
      return inPlanning(state, (screen) => {
        const { attempt } = screen;
        if (attempt.hintsUsed >= 3) return state;
        const hintsUsed = (attempt.hintsUsed + 1) as Attempt["hintsUsed"];
        return withAttempt(state, screen, { ...attempt, hintsUsed, hintText: action.text }, action.text);
      });

    case "complete":
      return inPlanning(state, (screen) => {
        const completionId = state.completions + 1;
        return {
          ...state,
          completions: completionId,
          overlay: "none",
          announcement: action.announcement,
          notice: null,
          screen: {
            name: "results",
            task: screen.task,
            attempt: screen.attempt,
            outcome: action.outcome,
            completionId,
            replayStep: null,
            shareStatus: "idle",
          },
        };
      });

    case "nextTask": {
      const { screen } = state;
      if (screen.name !== "results" || screen.task.kind !== "generated") return state;
      return toBriefing(state, { ...screen.task, seedIndex: screen.task.seedIndex + 1 });
    }

    case "retry": {
      const { screen } = state;
      if (screen.name !== "results" || screen.task.kind !== "story") return state;
      return { ...toBriefing(state, screen.task), screen: { name: "planning", task: screen.task, attempt: EMPTY_ATTEMPT } };
    }

    // Leaving play also clears the live region, so no stale "… durağına geçildi." remains.
    case "goHome":
      return { ...state, screen: { name: "home" }, overlay: "none", announcement: "", notice: null };

    case "openOverlay":
      if (action.overlay === "pause" && state.screen.name !== "planning") return state;
      return { ...state, overlay: action.overlay };

    case "closeOverlay":
      return state.overlay === "none" ? state : { ...state, overlay: "none" };

    case "togglePause":
      if (state.screen.name !== "planning") return state;
      if (state.overlay === "pause") return { ...state, overlay: "none" };
      return state.overlay === "none" ? { ...state, overlay: "pause" } : state;

    case "dismissTutorial":
      return state.tutorialDismissed ? state : { ...state, tutorialDismissed: true };

    case "setToday":
      return state.todayKey === action.dateKey ? state : { ...state, todayKey: action.dateKey };

    case "replayStart": {
      const { screen } = state;
      if (screen.name !== "results" || edgeCount(screen.attempt) === 0) return state;
      return { ...state, screen: { ...screen, replayStep: 0 } };
    }

    case "replayTick": {
      const { screen } = state;
      if (screen.name !== "results" || screen.replayStep === null) return state;
      const next = screen.replayStep + 1;
      return { ...state, screen: { ...screen, replayStep: next >= edgeCount(screen.attempt) ? null : next } };
    }

    case "shareCopied": {
      const { screen } = state;
      if (screen.name !== "results") return state;
      // Visible on the button or as a note, and read out either way (F22).
      return {
        ...state,
        screen: { ...screen, shareStatus: action.copied ? "copied" : "failed" },
        announcement: action.copied ? "Sonuç panoya kopyalandı." : "Sonuç kopyalanamadı.",
      };
    }
  }
}
