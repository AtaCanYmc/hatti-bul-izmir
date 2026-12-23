import { useCallback, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { MapFilters } from "./components/MapFilters.js";
import { PanelHeader } from "./components/PanelHeader.js";
import { TransitMap } from "./map/TransitMap.js";
import { IZMIR_SNAPSHOT } from "./data/izmir.js";
import { AboutDialog } from "./dialogs/AboutDialog.js";
import { CampaignDialog } from "./dialogs/CampaignDialog.js";
import { JournalDialog } from "./dialogs/JournalDialog.js";
import { PauseDialog } from "./dialogs/PauseDialog.js";
import { getIstanbulDailyDateKey, solveChallenge, type ConstrainedSolution, type GraphEdge } from "./domain.js";
import { resolvePuzzle, taskKey } from "./game/puzzle.js";
import { createInitialState, gameReducer } from "./game/reducer.js";
import { isStoryModeOn, readStoryLink, resolveStory, storyProgress, storyTaskFor } from "./game/story.js";
import {
  selectAttempt,
  selectCanUseKeys,
  selectDisplayedEdgeIds,
  selectModeLabel,
  selectNextLevel,
  selectRoute,
  selectTask,
  selectTaskLabel,
} from "./game/selectors.js";
import type { Attempt } from "./game/types.js";
import { pendingVisitStopId, requiredStops, visitProgress } from "./game/visit.js";
import { createWorld, stopName } from "./game/world.js";
import { useGameActions } from "./hooks/useGameActions.js";
import {
  useBackOpensPause,
  useCompletionEffects,
  useDailyDateRefresh,
  useForgetStoryLink,
  useGameKeyboard,
  useNoticeTimer,
  useReplayTimer,
} from "./hooks/useGameEffects.js";
import { loadPlaySession, usePlaySession } from "./hooks/usePlaySession.js";
import { useMapPreferences } from "./hooks/useMapPreferences.js";
import { useProgress } from "./hooks/useProgress.js";
import { useViewFocus } from "./hooks/useViewFocus.js";
import { BriefingScreen } from "./screens/BriefingScreen.js";
import { HomeScreen } from "./screens/HomeScreen.js";
import { PlanningScreen } from "./screens/PlanningScreen.js";
import { ResultsScreen } from "./screens/ResultsScreen.js";
import { StoryBriefingScreen } from "./screens/StoryBriefingScreen.js";
import { modeLabel } from "./ui/copy.js";

const WORLD = createWorld(IZMIR_SNAPSHOT);
const STORY_MODE = isStoryModeOn(window.location.search);
const STORY_LINK = readStoryLink(window.location.search);
const NO_MOVES: Attempt["moves"] = [];
const NO_FRONT: readonly ConstrainedSolution[] = [];
const NO_EDGES: readonly string[] = [];
const NO_RIDES: readonly (readonly GraphEdge[])[] = [];

/** Composition root: wires state, derived puzzle data, side effects and screens. */
export function App() {
  const world = WORLD;
  const [state, dispatch] = useReducer(gameReducer, undefined, () => {
    const today = getIstanbulDailyDateKey();
    const { screen, storyLost } = loadPlaySession(world, today);
    const linked = STORY_LINK.seed ? storyTaskFor(world, STORY_LINK.seed) : null;
    // A linked journey opens on its brief, unless this is a reload in the middle of it.
    if (linked && !(screen?.task.kind === "story" && screen.task.seed === linked.seed)) {
      return createInitialState(today, { name: "briefing", task: linked });
    }
    return createInitialState(today, screen, storyLost);
  });
  const { progress, introDone, commitProgress, markIntroDone } = useProgress();
  const [hover, setHover] = useState<{ stopId: string | null; viewKey: string }>({ stopId: null, viewKey: "" });
  const { screen, overlay } = state;

  // Derived from the task alone: same task object, same puzzle, solution and route.
  const task = selectTask(screen);
  const puzzle = useMemo(() => (task ? resolvePuzzle(world, task) : null), [world, task]);
  const challenge = puzzle?.challenge ?? null;
  const journey = task?.kind === "story" ? resolveStory(world, task.seed) : null;
  const solved = useMemo(() => (challenge ? solveChallenge(world.graph, challenge) : null), [world, challenge]);
  const moves = selectAttempt(screen)?.moves ?? NO_MOVES;
  const route = useMemo(() => (challenge ? selectRoute(world, challenge, moves) : null), [world, challenge, moves]);

  const map = useMapPreferences(world, challenge);
  const actions = useGameActions({
    world,
    state,
    dispatch,
    challenge,
    paretoFront: solved?.paretoFront ?? NO_FRONT,
    route,
  });

  useCompletionEffects(state, Boolean(puzzle?.simulatedDisruption), progress, commitProgress, markIntroDone);
  useReplayTimer(state, dispatch);
  useDailyDateRefresh(screen.name === "home", dispatch);
  useGameKeyboard({
    enabled: selectCanUseKeys(state),
    options: route?.moveOptions ?? [],
    onPick: actions.pick,
    onUndo: actions.undo,
    onPause: actions.togglePause,
    onRefuse: actions.refuseKey,
  });
  useBackOpensPause(screen.name === "planning", actions.pause);
  usePlaySession(screen);
  useForgetStoryLink(task?.kind !== "story" || task.seed !== STORY_LINK.seed);
  useNoticeTimer(state.notice, dispatch);

  // One key per view: screen, task and route length. Hover and focus belong to the view they happened in.
  const viewKey = `${screen.name}:${task ? taskKey(task) : ""}:${moves.length}`;
  useViewFocus(viewKey);
  // Each screen opens at its top: briefing, planning and the result never inherit the last scroll (F19).
  const panelRef = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
  }, [screen.name, task]);
  // A hover from the previous view (the row left the DOM before mouseleave) never reaches the next map (F07).
  const hoveredStopId = hover.viewKey === viewKey ? hover.stopId : null;
  const setHoveredStopId = useCallback((stopId: string | null) => setHover({ stopId, viewKey }), [viewKey]);
  // While a dialog is open, everything behind it is inert: no focus, no clicks, hidden from screen readers.
  const behindDialog = overlay !== "none";

  const displayedEdgeIds = useMemo(() => selectDisplayedEdgeIds(screen), [screen]);
  const baselineEdgeIds = useMemo(
    () => (screen.name === "results" ? (solved?.reference?.edges.map((e) => e.id) ?? NO_EDGES) : NO_EDGES),
    [screen.name, solved],
  );
  const nextRides = useMemo(
    () => (screen.name === "planning" && route ? route.moveOptions.map((o) => o.edges) : NO_RIDES),
    [screen.name, route],
  );
  const selectFromMap = useCallback(
    (edgeId: string) => {
      const option = route?.moveOptions.find((o) => o.edges[0]!.id === edgeId);
      if (option) actions.pick(option);
    },
    [route, actions],
  );

  const startName = challenge ? stopName(world, challenge.startStopId) : "";
  const destName = challenge ? stopName(world, challenge.destinationStopId) : "";
  const stopLabel = (id: string) => {
    const mode = modeLabel(world.graph.nodes.get(id)?.stop.mode);
    return mode ? `${stopName(world, id)} (${mode})` : stopName(world, id);
  };
  const closedLabels = route ? [...route.closedStopIds].map(stopLabel) : [];
  const required = challenge ? requiredStops(world, challenge) : [];

  return (
    <div className="korfez-shell">
      <div className="sr-only" aria-live="polite">
        {state.announcement}
      </div>
      {/* Visible twin of a refusal; the live region above already reads it out. */}
      {state.notice && screen.name === "planning" && (
        <div key={state.notice.id} className="game-notice" aria-hidden="true">
          {state.notice.text}
        </div>
      )}

      {/* Full-bleed MapLibre KÖRFEZ board */}
      <div className="map-stage" inert={behindDialog}>
        <TransitMap
          graph={world.graph}
          screen={screen.name}
          startStopId={challenge?.startStopId ?? ""}
          destinationStopId={challenge?.destinationStopId ?? ""}
          visitStopId={challenge && route ? pendingVisitStopId(challenge, route.routeStopIds) : null}
          currentStopId={route?.currentStopId ?? ""}
          selectedEdgeIds={displayedEdgeIds}
          baselineEdgeIds={baselineEdgeIds}
          nextRides={nextRides}
          hoveredStopId={hoveredStopId}
          visibleModes={map.visibleModes}
          onHoverStop={setHoveredStopId}
          onSelectEdge={selectFromMap}
        />
        {screen.name !== "home" && (
          <MapFilters
            visibleModes={map.visibleModes}
            onToggleMode={map.toggleMode}
            muted={map.muted}
            onToggleMute={map.toggleMute}
          />
        )}
        <div className="map-credits">
          Veri: {world.graph.datasetVersion} · Kıyı:{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
            © OpenStreetMap
          </a>{" "}
          · Bağımsız prototip
        </div>
      </div>

      {screen.name === "home" && (
        <HomeScreen
          inert={behindDialog}
          progress={progress}
          levelCount={world.levels.length}
          todayKey={state.todayKey}
          introDone={introDone}
          storyMode={STORY_MODE}
          storyLost={state.storyLost}
          muted={map.muted}
          onToggleMute={map.toggleMute}
          actions={actions}
        />
      )}

      {screen.name !== "home" && puzzle && challenge && route && (
        <aside ref={panelRef} className="play-panel" aria-label="Görev paneli" inert={behindDialog}>
          <PanelHeader
            modeLabel={selectModeLabel(screen.task)}
            taskLabel={selectTaskLabel(world, screen.task)}
            menuLabel={screen.name === "planning" ? "Duraklat" : "Ana menüye dön"}
            onMenu={screen.name === "planning" ? actions.togglePause : actions.goHome}
          />
          {screen.name === "briefing" && journey && (
            <StoryBriefingScreen key={journey.plan.seed} journey={journey} plain={STORY_LINK.plain} actions={actions} />
          )}
          {screen.name === "briefing" && !journey && (
            <BriefingScreen
              task={screen.task}
              puzzle={puzzle}
              kicker={screen.task.kind === "campaign" ? selectTaskLabel(world, screen.task) : "Görev"}
              startName={startName}
              destName={destName}
              closedLabels={closedLabels}
              requiredLabels={required.map((stop) => stopLabel(stop.id))}
              actions={actions}
            />
          )}
          {screen.name === "planning" && (
            <PlanningScreen
              world={world}
              attempt={screen.attempt}
              route={route}
              startName={startName}
              destName={destName}
              closedLabels={closedLabels}
              visits={required.map((stop) => visitProgress(stop, route))}
              story={journey && { name: STORY_LINK.plain ? null : journey.character.persona.displayName, progress: storyProgress(journey, route) }}
              tutorialDismissed={state.tutorialDismissed}
              hoveredStopId={hoveredStopId}
              onHoverStop={setHoveredStopId}
              actions={actions}
            />
          )}
          {screen.name === "results" && (
            <ResultsScreen
              key={screen.completionId}
              world={world}
              screen={screen}
              challenge={challenge}
              journey={journey}
              plain={STORY_LINK.plain}
              nextLevel={selectNextLevel(world, screen.task)}
              actions={actions}
            />
          )}
        </aside>
      )}

      {overlay === "journal" && <JournalDialog progress={progress} storyMode={STORY_MODE} onClose={actions.closeOverlay} />}
      {overlay === "campaign" && (
        <CampaignDialog world={world} progress={progress} onStartLevel={actions.startLevel} onClose={actions.closeOverlay} />
      )}
      {overlay === "pause" && (
        <PauseDialog
          onResume={actions.closeOverlay}
          onAbout={() => actions.openOverlay("about")}
          onQuit={actions.goHome}
        />
      )}
      {overlay === "about" && <AboutDialog world={world} storyMode={STORY_MODE} onClose={actions.closeOverlay} />}
    </div>
  );
}
