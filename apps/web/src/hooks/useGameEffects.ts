import { useEffect, useRef, type Dispatch } from "react";
import { soundEngine } from "../audio/soundEngine.js";
import { getIstanbulDailyDateKey, type PlayerProgressState } from "../domain.js";
import { applyCompletion } from "../game/outcome.js";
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
}

/** Gameplay shortcuts: 1–9 pick an option, Ctrl/Cmd+Z undoes, Escape pauses. */
export function useGameKeyboard({ enabled, options, onPick, onUndo, onPause }: KeyboardHandlers) {
  const latest = useRef({ options, onPick, onUndo, onPause });
  useEffect(() => {
    latest.current = { options, onPick, onUndo, onPause };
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
        if (option) {
          e.preventDefault();
          h.onPick(option);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}

