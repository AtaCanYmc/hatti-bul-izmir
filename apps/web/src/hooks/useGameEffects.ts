import { useEffect, useRef, type Dispatch } from "react";
import { soundEngine } from "../audio/soundEngine.js";
import { getIstanbulDailyDateKey, type PlayerProgressState } from "../domain.js";
import { applyCompletion } from "../game/outcome.js";
import { STORY_LINK_PARAM } from "../game/story.js";
import type { GameAction, GameState } from "../game/types.js";
import type { MoveOption } from "../domain.js";

/**
 * Runs the side effects of a completion exactly once per completionId:
 * progress recording, the intro flag and the result sound. Re-renders,
 * StrictMode double effects and repeated "complete" dispatches cannot
 * record a result twice.
 */
export function useCompletionEffects(
  state: GameState,
  simulatedDisruption: boolean,
  progress: PlayerProgressState,
  commitProgress: (next: PlayerProgressState) => void,
  markIntroDone: () => void,
) {
  const handled = useRef(0);
  const { screen } = state;
  const completionId = screen.name === "results" ? screen.completionId : 0;

  useEffect(() => {
    if (screen.name !== "results" || completionId <= handled.current) return;
    handled.current = completionId;
    const { outcome, task } = screen;
    const next = applyCompletion(progress, task, outcome, simulatedDisruption);
    if (next !== progress) commitProgress(next);
    if (task.kind === "intro" && outcome.score.valid) markIntroDone();
    if (!outcome.score.valid) soundEngine.playInvalid();
    else if (outcome.mastery === 3) soundEngine.playMastery();
    else soundEngine.playComplete();
    // Only a new completion triggers this; progress is read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completionId]);
}

/** Steps "Rotayı Tekrar İzle" forward with a click per edge. */
export function useReplayTimer(state: GameState, dispatch: Dispatch<GameAction>) {
  const step = state.screen.name === "results" ? state.screen.replayStep : null;
  useEffect(() => {
    if (step === null) return;
    const timer = window.setTimeout(() => {
      soundEngine.playStep();
      dispatch({ type: "replayTick" });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [step, dispatch]);
}

/**
 * Keeps the daily date current across Istanbul midnight. It only refreshes
 * on the home screen, so a running daily task never swaps under the player.
 */
export function useDailyDateRefresh(onHome: boolean, dispatch: Dispatch<GameAction>) {
  useEffect(() => {
    if (!onHome) return;
    const refresh = () => dispatch({ type: "setToday", dateKey: getIstanbulDailyDateKey() });
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [onHome, dispatch]);
}

interface KeyboardHandlers {
  enabled: boolean;
  options: readonly MoveOption[];
  onPick: (option: MoveOption) => void;
  onUndo: () => void;
  onPause: () => void;
  onRefuse: (digit: number) => void;
}

/** Gameplay shortcuts: 1–9 pick an option (or say there is none), Ctrl/Cmd+Z undoes, Escape pauses. */
export function useGameKeyboard({ enabled, options, onPick, onUndo, onPause, onRefuse }: KeyboardHandlers) {
  const latest = useRef({ options, onPick, onUndo, onPause, onRefuse });
  useEffect(() => {
    latest.current = { options, onPick, onUndo, onPause, onRefuse };
  });

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const h = latest.current;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        h.onUndo();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        h.onPause();
        return;
      }
      if (e.key >= "1" && e.key <= "9") {
        const option = h.options[Number(e.key) - 1];
        e.preventDefault();
        if (option) h.onPick(option);
        else h.onRefuse(Number(e.key));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}


const PLAY_ENTRY = { hattiBulPlay: true };
const onPlayEntry = () => (window.history.state as typeof PLAY_ENTRY | null)?.hattiBulPlay === true;

/**
 * Browser and Android Back during play opens the pause menu instead of
 * leaving the game (F11). Play adds one history entry with the same URL; Back
 * lands on the entry below it, so the entry is pushed again and the menu
 * opens. The entry is reused, never stacked, so at most one extra Back is
 * needed to leave from the home screen.
 */
export function useBackOpensPause(inPlay: boolean, onBack: () => void) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });

  useEffect(() => {
    if (!inPlay) return;
    if (!onPlayEntry()) window.history.pushState(PLAY_ENTRY, "");
    const onPop = () => {
      if (onPlayEntry()) return;
      window.history.pushState(PLAY_ENTRY, "");
      latest.current();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [inPlay]);
}

/**
 * Takes a playtest link's journey out of the address once the player has left
 * it, so a reload resumes what they play now (D-032). Back can land on an
 * entry that still has it, and play's extra entry copies the address it is
 * pushed from, so every step through history is cleaned too.
 */
export function useForgetStoryLink(left: boolean) {
  useEffect(() => {
    if (!left) return;
    const forget = () => {
      const url = new URL(window.location.href);
      if (!url.searchParams.has(STORY_LINK_PARAM)) return;
      url.searchParams.delete(STORY_LINK_PARAM);
      window.history.replaceState(window.history.state, "", url);
    };
    forget();
    window.addEventListener("popstate", forget);
    return () => window.removeEventListener("popstate", forget);
  }, [left]);
}

/** Clears a refusal note after a moment; a newer note restarts the clock. */
export function useNoticeTimer(notice: GameState["notice"], dispatch: Dispatch<GameAction>) {
  const id = notice?.id;
  useEffect(() => {
    if (id === undefined) return;
    const timer = window.setTimeout(() => dispatch({ type: "clearNotice", id }), 2600);
    return () => window.clearTimeout(timer);
  }, [id, dispatch]);
}
