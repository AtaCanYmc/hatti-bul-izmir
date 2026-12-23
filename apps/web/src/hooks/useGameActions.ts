import { useMemo, useRef, type Dispatch } from "react";
import { soundEngine } from "../audio/soundEngine.js";
import {
  getIstanbulDailyDateKey,
  getProgressiveHint,
  MASTERY_LABELS_TR,
  type CampaignLevel,
  type Challenge,
  type ConstrainedSolution,
  type DifficultyTier,
  type MoveOption,
} from "../domain.js";
import { evaluateAttempt } from "../game/outcome.js";
import { moveAnnouncement, type RouteView } from "../game/selectors.js";
import { drawStory, RECENT_STORY_KEYS, rememberJourney, resolveStory, storyProgress } from "../game/story.js";
import type { GameAction, GameState, GeneratedMode, Outcome, Overlay } from "../game/types.js";
import { lineLabel, stopName, type World } from "../game/world.js";
import { browserStore, readRecentStories, saveRecentStories } from "../persistence/storage.js";
import { copyText } from "../ui/clipboard.js";
import { dailyShareText } from "../ui/share.js";

interface Context {
  world: World;
  state: GameState;
  dispatch: Dispatch<GameAction>;
  challenge: Challenge | null;
  paretoFront: readonly ConstrainedSolution[];
  route: RouteView | null;
}

/** A seed no one has to share or guess; the journey is reproducible from it. */
function freshSeed(): string {
  return [...crypto.getRandomValues(new Uint32Array(2))].map((n) => n.toString(36)).join("-");
}

/**
 * The controller: turns player intent into reducer actions plus the side
 * effects that belong to them (sound, clipboard). The reducer stays pure.
 */
export function useGameActions({ world, state, dispatch, challenge, paretoFront, route }: Context) {
  /** Read on the first story, then kept here so it also works without storage. */
  const recentStories = useRef<string[] | null>(null);
  return useMemo(() => {
    const { screen } = state;
    const attempt = screen.name === "planning" ? screen.attempt : null;

    const start = (action: GameAction) => {
      dispatch(action);
      soundEngine.playStep();
    };

    /** Visiting or missing the story's stop is read out with the move that did it. */
    const storyNews = (option: MoveOption): string => {
      const journey = screen.name === "planning" && screen.task.kind === "story" ? resolveStory(world, screen.task.seed) : null;
      if (!journey || !route || journey.trip.objective.family !== "visit-stop") return "";
      const before = storyProgress(journey, route);
      const stops = option.edges.map((e) => e.to);
      const after = storyProgress(journey, {
        routeStopIds: [...route.routeStopIds, ...stops],
        atDestination: stops.at(-1) === journey.trip.destination.id,
        transfers: route.transfers,
      });
      return after.text === before.text ? "" : `${after.text}.`;
    };

    return {
      startIntro: () => start({ type: "startTask", task: { kind: "intro" } }),
      startDaily: () => start({ type: "startTask", task: { kind: "daily", dateKey: getIstanbulDailyDateKey() } }),
      startGenerated: (mode: GeneratedMode) =>
        start({ type: "startTask", task: { kind: "generated", mode, seedIndex: 0, difficulty: undefined } }),
      startLevel: (level: CampaignLevel) => start({ type: "startTask", task: { kind: "campaign", levelId: level.id } }),
      nextTask: () => start({ type: "nextTask" }),
      startStory: () => {
        const recent = recentStories.current ?? readRecentStories(browserStore(), RECENT_STORY_KEYS);
        const drawn = drawStory(world, freshSeed(), recent);
        // Eight seeds in a row without a trip: about one seed in 2,500 has none.
        if (!drawn) return dispatch({ type: "announce", text: "Hikâye hazırlanamadı. Yeniden dene." });
        recentStories.current = rememberJourney(recent, drawn.journey);
        saveRecentStories(browserStore(), recentStories.current);
        start({ type: "startTask", task: drawn.task });
      },
      retryStory: () => start({ type: "retry" }),
      begin: () => start({ type: "begin" }),
      setDifficulty: (difficulty: DifficultyTier | undefined) => dispatch({ type: "setDifficulty", difficulty }),
      goHome: () => dispatch({ type: "goHome" }),
      openOverlay: (overlay: Exclude<Overlay, "none">) => dispatch({ type: "openOverlay", overlay }),
      openCampaign: () => {
        soundEngine.playStep();
        dispatch({ type: "openOverlay", overlay: "campaign" });
      },
      closeOverlay: () => dispatch({ type: "closeOverlay" }),
      togglePause: () => dispatch({ type: "togglePause" }),
      pause: () => dispatch({ type: "openOverlay", overlay: "pause" }),
      dismissTutorial: () => dispatch({ type: "dismissTutorial" }),

      pick: (option: MoveOption) => {
        if (!attempt) return;
        const first = option.edges[0]!;
        if (option.closed) {
          dispatch({ type: "refuse", text: `${stopName(world, first.to)} bu görevde kapalı.` });
          soundEngine.playInvalid();
          return;
        }
        dispatch({
          type: "move",
          edgeIds: option.edges.map((e) => e.id),
          announcement: [moveAnnouncement(world, option), storyNews(option)].filter(Boolean).join(" "),
        });
        if (first.kind === "transfer") soundEngine.playTransfer();
        else soundEngine.playStep();
      },

      /** A number key with no option behind it (F21). */
      refuseKey: (n: number) => dispatch({ type: "refuse", text: `${n} numaralı seçenek yok.` }),

      undo: () => {
        if (!attempt || attempt.moves.length === 0) return;
        dispatch({ type: "undo" });
        soundEngine.playUndo();
      },

      reset: () => {
        if (!attempt || attempt.moves.length === 0) return;
        const asksConfirm = attempt.moves.flat().length >= 2 && !attempt.confirmReset;
        dispatch({ type: "reset" });
        if (!asksConfirm) soundEngine.playUndo();
      },

      hint: () => {
        if (!attempt || !challenge || !route || attempt.hintsUsed >= 3 || route.atDestination) return;
        const level = (attempt.hintsUsed + 1) as 1 | 2 | 3;
        const text = getProgressiveHint(world.graph, challenge, route.currentStopId, level, route.routeStopIds, {
          lastRouteId: route.lastRouteId,
          routeLabel: (routeId) => lineLabel(world, routeId),
        });
        dispatch({ type: "hint", text });
        soundEngine.playHint();
      },

      /** Returns false when the player is not at the destination yet (the caller shakes the button). */
      finish: (): boolean => {
        if (!attempt || !challenge || !route) return false;
        if (!route.atDestination) {
          soundEngine.playInvalid();
          dispatch({ type: "refuse", text: "Henüz hedef durağa ulaşmadınız." });
          return false;
        }
        const outcome = evaluateAttempt(world, challenge, paretoFront, attempt);
        dispatch({ type: "complete", outcome, announcement: resultAnnouncement(outcome) });
        return true;
      },

      replay: () => dispatch({ type: "replayStart" }),

      share: () => {
        if (screen.name !== "results" || screen.task.kind !== "daily") return;
        const text = dailyShareText(screen.task.dateKey, screen.outcome.score, screen.outcome.mastery);
        void copyText(text).then((copied) => dispatch({ type: "shareCopied", copied }));
      },
    };
  }, [world, state, dispatch, challenge, paretoFront, route]);
}

export type GameActions = ReturnType<typeof useGameActions>;

/** What a screen reader hears on finishing: validity, score, mastery and why. */
function resultAnnouncement({ score, mastery, masteryReason }: Outcome): string {
  const verdict = score.valid ? `${MASTERY_LABELS_TR[mastery]}.` : "Geçersiz rota.";
  return [`Sonuç: ${score.totalScore} puan.`, verdict, masteryReason].filter(Boolean).join(" ");
}
