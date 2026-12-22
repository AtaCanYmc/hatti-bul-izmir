import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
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
  STORAGE_KEY,
  type CampaignChapterId,
  type CampaignLevel,
  type MasteryTier,
  type PlayerProgressState,
} from "../../../src/campaign/index.js";
import {
  solveChallenge,
  generatePuzzle,
  scorePlayerRoute,
  type ChallengeMode,
  type DifficultyTier,
  type ScoreResult,
} from "../../../src/challenges/index.js";
import { buildTransportGraph } from "../../../src/graph/index.js";
import { countTransfers, listMoveOptions, type RouteValidationError } from "../../../src/routing/index.js";
import type { TransitMode, TransitSnapshot } from "../../../src/transit-schema/index.js";
import { soundEngine } from "./audio/soundEngine.js";
import { TransitMap, type ScreenMode } from "./components/TransitMap.js";
import izmirBundleRaw from "./data/izmirBundle.json";

const IZMIR_SNAPSHOT = (izmirBundleRaw as { snapshot: TransitSnapshot }).snapshot;
/** Line names, shown only when two lines lead to the same next stop. */
const ROUTE_SHORT_NAMES = new Map(IZMIR_SNAPSHOT.routes.map((r) => [r.id, r.shortName]));

/**
 * Unbounded deterministic seed sequence per mode. The first tasks keep the
 * seeds earlier builds used ("serbest-1", "senaryo-korfez-1", ...). Daily
 * tasks are not seeded here: they always come from the Istanbul date.
 */
const SEED_PREFIX: Record<Exclude<ChallengeMode, "daily">, string> = {
  free_journey: "serbest",
  scenario: "senaryo-korfez",
};

const MODE_LABELS: Record<ChallengeMode, string> = {
  daily: "Günün Görevi",
  free_journey: "Serbest Yolculuk",
  scenario: "Kesinti Görevi",
};

const INTRO_STORAGE_KEY = "hatti-bul-izmir:intro-done";

function readIntroDone(): boolean {
  try {
    return window.localStorage.getItem(INTRO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

/** Game time as players read it: whole minutes, never "0". */
function formatMinutes(seconds: number): string {
  return `~${Math.max(1, Math.round(seconds / 60))} dk`;
}

const DIFFICULTY_TR: Record<DifficultyTier, string> = {
  easy: "Kolay",
  medium: "Orta",
  hard: "Zor",
};

/** Player-facing Turkish reason for a broken rule; never shows raw IDs. */
function describeRuleErrorTr(error: RouteValidationError, stopName: (id: string) => string): string {
  switch (error.code) {
    case "FORBIDDEN_STOP_VISITED":
      return `${error.stopId ? stopName(error.stopId) : "Kapalı bir durak"} bu görevde kapalı.`;
    case "MISSING_REQUIRED_STOP":
      return `${error.stopId ? stopName(error.stopId) : "Zorunlu durak"} durağına uğramadın.`;
    case "MAX_TRANSFERS_EXCEEDED":
      return "Aktarma sınırı aşıldı.";
    case "DISALLOWED_MODE":
      return "Bu görevde kullanılamayan bir ulaşım türü seçildi.";
    case "INVALID_TARGET_STOP":
      return "Rota hedef durakta bitmedi.";
    default:
      return "Rota görevin kurallarına uymadı.";
  }
}

function formatBreakdownTr(code: string, points: number, fallbackLabel: string, fallbackExp: string) {
  if (code === "COMPLETION_BASE") {
    return { label: "Geçerli tamamlama", explanation: "Başlangıçtan hedefe geçerli rota tamamlandı." };
  }
  if (code === "EFFICIENCY_BONUS") {
    return {
      label: "Süre",
      explanation:
        points >= 30
          ? "En iyi rotanın süresini yakaladın ya da geçtin."
          : points > 0
            ? "En iyi rotanın süresine yakın kaldın."
            : "En iyi rotadan epey uzun sürdü.",
    };
  }
  if (code === "TRANSFER_BONUS") {
    return {
      label: "Aktarma",
      explanation:
        points >= 20
          ? "En iyi rota kadar ya da daha az aktarma yaptın."
          : points > 0
            ? "En iyi rotadan 1 fazla aktarma yaptın."
            : "En iyi rotadan birkaçtan fazla aktarma yaptın.",
    };
  }
  if (code === "CYCLE_PENALTY") {
    return { label: "Aynı durağa dönüş", explanation: "Rota aynı durağa birden fazla kez uğradı." };
  }
  if (code === "HARD_CONSTRAINT_FAILED") {
    return { label: "Kurallara uymadı", explanation: fallbackExp };
  }
  return { label: fallbackLabel, explanation: fallbackExp };
}

function ModeTag({ mode, isTransfer = false }: { mode?: TransitMode; isTransfer?: boolean }) {
  if (isTransfer) {
    return (
      <span className="mode-tag mode-tag-transfer" aria-hidden="true">
        A
      </span>
    );
  }
  switch (mode) {
    case "metro":
      return (
        <span className="mode-tag mode-tag-metro" aria-hidden="true">
          M
        </span>
      );
    case "rail":
      return (
        <span className="mode-tag mode-tag-rail" aria-hidden="true">
          İ
        </span>
      );
    case "ferry":
      return (
        <span className="mode-tag mode-tag-ferry" aria-hidden="true">
          V
        </span>
      );
    case "bus":
      return (
        <span className="mode-tag mode-tag-bus" aria-hidden="true">
          O
        </span>
      );
    default:
      return (
        <span className="mode-tag mode-tag-tram" aria-hidden="true">
          T
        </span>
      );
  }
}

const FILTER_MODES: readonly { mode: TransitMode; label: string }[] = [
  { mode: "metro", label: "Metro" },
  { mode: "rail", label: "İZBAN" },
  { mode: "tram", label: "Tramvay" },
  { mode: "ferry", label: "Vapur" },
  { mode: "bus", label: "Otobüs" },
];

const FOCUSABLE = 'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal behaviour: move focus into the dialog, keep Tab inside it,
 * close on Escape and return focus to the element that opened it.
 */
function useModalFocus(ref: RefObject<HTMLDivElement | null>, open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const root = ref.current;
    if (!root) return;
    const opener = document.activeElement as HTMLElement | null;
    root.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    root.addEventListener("keydown", onKeyDown);
    return () => {
      root.removeEventListener("keydown", onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [ref, open]);
}

export function App() {
  const graph = useMemo(() => buildTransportGraph(IZMIR_SNAPSHOT), []);
  const edgeById = useMemo(() => new Map(graph.edges.map((e) => [e.id, e])), [graph]);
  const campaign = useMemo(() => buildIzmirCampaign(graph), [graph]);
  const allCampaignLevels = useMemo(
    () => campaign.chapters.flatMap((c) => c.levels),
    [campaign],
  );
  const allCampaignLevelIds = useMemo(
    () => allCampaignLevels.map((l) => l.id),
    [allCampaignLevels],
  );
  const [todayKey, setTodayKey] = useState(() => getIstanbulDailyDateKey());

  const [progress, setProgress] = useState<PlayerProgressState>(() => {
    try {
      const rawV2 = window.localStorage.getItem(STORAGE_KEY);
      if (rawV2) return parseProgressState(rawV2).state;
      const rawV1 = window.localStorage.getItem(LEGACY_V1_STORAGE_KEY);
      return parseProgressState(rawV1).state;
    } catch {
      return parseProgressState(null).state;
    }
  });
  const [showCampaign, setShowCampaign] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState<CampaignChapterId>("konak");
  const [activeCampaignLevel, setActiveCampaignLevel] = useState<CampaignLevel | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [activeHintText, setActiveHintText] = useState<string | null>(null);
  const [lastMastery, setLastMastery] = useState<MasteryTier>(0);
  const [lastTradeoffNote, setLastTradeoffNote] = useState("");
  const [lastMasteryReason, setLastMasteryReason] = useState("");

  const [screen, setScreen] = useState<ScreenMode>("home");
  // Multi-tap guard (M14 F12): result actions start disabled for a moment, so the 2nd/3rd tap of a
  // burst on "Rotayı bitir" cannot hit the buttons that appear in its place.
  const [resultsLocked, setResultsLocked] = useState(false);
  useEffect(() => {
    if (screen !== "results") return;
    setResultsLocked(true);
    const timer = window.setTimeout(() => setResultsLocked(false), 350);
    return () => window.clearTimeout(timer);
  }, [screen]);
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>("daily");
  const [requestedDifficulty, setRequestedDifficulty] = useState<DifficultyTier | undefined>(undefined);
  const [seedIndex, setSeedIndex] = useState(0);
  // One entry per player choice: the chosen edge plus any forced ride along the same line.
  const [moves, setMoves] = useState<string[][]>([]);
  const selectedEdgeIds = useMemo(() => moves.flat(), [moves]);
  const [introActive, setIntroActive] = useState(false);
  const [introDone, setIntroDone] = useState(readIntroDone);
  const [scoreResult, setScoreResult] = useState<ScoreResult | null>(null);
  const [hoveredStopId, setHoveredStopId] = useState<string | null>(null);
  const [visibleModes, setVisibleModes] = useState<Set<TransitMode>>(
    () => new Set<TransitMode>(["metro", "rail", "tram", "ferry"]),
  );
  const [muted, setMuted] = useState(false);
  const [showAbout, setShowAbout] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [tutorialDismissed, setTutorialDismissed] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [replayCount, setReplayCount] = useState<number | null>(null);
  const [invalidPulse, setInvalidPulse] = useState(false);

  const journalRef = useRef<HTMLDivElement | null>(null);
  const campaignRef = useRef<HTMLDivElement | null>(null);
  const pauseRef = useRef<HTMLDivElement | null>(null);
  const aboutRef = useRef<HTMLDivElement | null>(null);
  useModalFocus(journalRef, showJournal, () => setShowJournal(false));
  useModalFocus(campaignRef, showCampaign, () => setShowCampaign(false));
  useModalFocus(pauseRef, showPause, () => setShowPause(false));
  useModalFocus(aboutRef, showAbout, () => setShowAbout(false));

  const seed = challengeMode === "daily" ? "" : `${SEED_PREFIX[challengeMode]}-${seedIndex + 1}`;

  // Keep the daily date current across Istanbul midnight. It only refreshes
  // outside play, so a running daily task never swaps under the player.
  useEffect(() => {
    if (screen !== "home") return;
    const refresh = () => setTodayKey(getIstanbulDailyDateKey());
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [screen]);

  const puzzleOutcome = useMemo(() => {
    if (activeCampaignLevel) {
      return {
        ok: true,
        puzzle: {
          challenge: activeCampaignLevel.challenge,
          templateId: activeCampaignLevel.templateId,
          difficulty: activeCampaignLevel.difficulty,
          difficultyBasis: "heuristic" as const,
          simulatedDisruption: activeCampaignLevel.simulatedDisruption,
          quality: {
            decisionPoints: 0,
            alternativeRouteCount: 1,
            paretoTradeoffCount: 1,
            transferComplexity: activeCampaignLevel.challenge.baseline.transferCount,
            modeCount: 1,
            qualityScore: 0,
          },
          paretoFront: [],
          attemptsUsed: 1,
          fallbackUsed: false,
        },
        rejections: {},
      };
    }
    if (introActive) {
      const introPuzzle = buildIntroPuzzle(graph);
      return { ok: Boolean(introPuzzle), puzzle: introPuzzle, rejections: {} };
    }
    // The daily task is one date-based puzzle for everyone; difficulty never overrides it.
    if (challengeMode === "daily") {
      const dailyPuzzle = buildDailyPuzzle(graph, todayKey);
      return { ok: Boolean(dailyPuzzle), puzzle: dailyPuzzle, rejections: {} };
    }
    return generatePuzzle(graph, {
      seed,
      mode: challengeMode,
      templateId: challengeMode === "scenario" ? "simulated_disruption" : undefined,
      requestedDifficulty,
      minEdges: 2,
    });
  }, [graph, seed, challengeMode, requestedDifficulty, activeCampaignLevel, todayKey, introActive]);
  const puzzle = puzzleOutcome.puzzle;
  const challenge = puzzle?.challenge ?? null;

  // Reference route and Pareto front under every constraint of the task.
  const solved = useMemo(() => (challenge ? solveChallenge(graph, challenge) : null), [graph, challenge]);

  const currentStopId = useMemo(() => {
    if (!challenge) return "";
    if (selectedEdgeIds.length === 0) return challenge.startStopId;
    const lastEdge = edgeById.get(selectedEdgeIds[selectedEdgeIds.length - 1]!);
    return lastEdge ? lastEdge.to : challenge.startStopId;
  }, [challenge, selectedEdgeIds, edgeById]);

  const selectedEdges = useMemo(
    () => selectedEdgeIds.map((id) => edgeById.get(id)!).filter(Boolean),
    [selectedEdgeIds, edgeById],
  );

  const currentTransfers = useMemo(() => countTransfers(selectedEdges), [selectedEdges]);
  const currentCost = useMemo(
    () => selectedEdges.reduce((sum, e) => sum + e.cost.value, 0),
    [selectedEdges],
  );

  const routeStopIds = useMemo(
    () => (challenge ? [challenge.startStopId, ...selectedEdges.map((e) => e.to)] : []),
    [challenge, selectedEdges],
  );
  const closedStopIds = useMemo(
    () => new Set(challenge?.constraints.forbiddenStopIds ?? []),
    [challenge],
  );

  const lastRouteId = useMemo(() => {
    for (let i = selectedEdges.length - 1; i >= 0; i--) {
      const e = selectedEdges[i]!;
      if (e.kind === "route") return e.routeId;
    }
    return null;
  }, [selectedEdges]);

  // Choices at the current stop; runs without a real choice are ridden through in one move.
  const moveOptions = useMemo(() => {
    if (!challenge || !currentStopId) return [];
    return listMoveOptions(graph, currentStopId, {
      visitedStopIds: new Set(routeStopIds),
      haltStopIds: new Set([challenge.destinationStopId, ...(challenge.constraints.requiredStopIds ?? [])]),
      closedStopIds,
    });
  }, [graph, challenge, currentStopId, routeStopIds, closedStopIds]);
  const nextEdges = useMemo(() => moveOptions.map((o) => o.edges[0]!), [moveOptions]);
  const nextRides = useMemo(() => moveOptions.map((o) => o.edges), [moveOptions]);

  const atDestination = Boolean(challenge && currentStopId === challenge.destinationStopId);
  const maxTransfers = challenge?.constraints.maxTransfers;
  const transfersBroken = maxTransfers !== undefined && currentTransfers > maxTransfers;

  // A task's start and destination are always on visible lines (e.g. a bus-only destination).
  useEffect(() => {
    if (!challenge) return;
    const needed = [challenge.startStopId, challenge.destinationStopId].map(
      (id) => graph.nodes.get(id)?.stop.mode,
    );
    setVisibleModes((prev) => {
      const missing = needed.filter((m): m is TransitMode => m !== undefined && !prev.has(m));
      return missing.length === 0 ? prev : new Set([...prev, ...missing]);
    });
  }, [graph, challenge]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const toggleModeFilter = useCallback((mode: TransitMode) => {
    setVisibleModes((prev) => {
      const next = new Set(prev);
      if (next.has(mode)) next.delete(mode);
      else next.add(mode);
      return next;
    });
  }, []);

  const persistProgress = useCallback((next: PlayerProgressState) => {
    setProgress(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }, []);

  /** Clears everything that belongs to one attempt, so no state leaks into the next task. */
  const resetAttempt = useCallback(() => {
    setMoves([]);
    setLiveAnnouncement("");
    setScoreResult(null);
    setCopiedShare(false);
    setHintsUsed(0);
    setActiveHintText(null);
    setConfirmReset(false);
    setReplayCount(null);
  }, []);

  const startMode = useCallback((mode: ChallengeMode) => {
    setIntroActive(false);
    setActiveCampaignLevel(null);
    setShowCampaign(false);
    setChallengeMode(mode);
    setSeedIndex(0);
    setRequestedDifficulty(undefined);
    if (mode === "daily") setTodayKey(getIstanbulDailyDateKey());
    resetAttempt();
    setScreen("briefing");
    soundEngine.playStep();
  }, [resetAttempt]);

  const startCampaignLevel = useCallback((level: CampaignLevel) => {
    setIntroActive(false);
    setActiveCampaignLevel(level);
    setShowCampaign(false);
    setChallengeMode("scenario");
    resetAttempt();
    setScreen("briefing");
    soundEngine.playStep();
  }, [resetAttempt]);

  const startIntro = useCallback(() => {
    setActiveCampaignLevel(null);
    setShowCampaign(false);
    setChallengeMode("free_journey");
    setIntroActive(true);
    setTutorialDismissed(false);
    resetAttempt();
    setScreen("briefing");
    soundEngine.playStep();
  }, [resetAttempt]);

  const handleSelectEdge = useCallback(
    (edgeId: string) => {
      const option = moveOptions.find((o) => o.edges[0]!.id === edgeId);
      if (!option) return;
      const first = option.edges[0]!;
      if (option.closed) {
        const closedName = graph.nodes.get(first.to)?.stop.name ?? first.to;
        setLiveAnnouncement(`${closedName} bu görevde kapalı.`);
        soundEngine.playInvalid();
        return;
      }
      const last = option.edges[option.edges.length - 1]!;
      setMoves((prev) => [...prev, option.edges.map((e) => e.id)]);
      setConfirmReset(false);
      setActiveHintText(null);
      if (first.kind === "transfer") {
        soundEngine.playTransfer();
      } else {
        soundEngine.playStep();
      }
      const stopName = graph.nodes.get(last.to)?.stop.name ?? last.to;
      setLiveAnnouncement(`${stopName} durağına geçildi.`);
    },
    [moveOptions, graph],
  );

  const handleUndo = useCallback(() => {
    if (selectedEdgeIds.length === 0) return;
    setMoves((prev) => prev.slice(0, -1));
    setConfirmReset(false);
    setActiveHintText(null);
    soundEngine.playUndo();
    setLiveAnnouncement("Son adım geri alındı.");
  }, [selectedEdgeIds.length]);

  const handleReset = useCallback(() => {
    if (selectedEdgeIds.length >= 2 && !confirmReset) {
      setConfirmReset(true);
      return;
    }
    setMoves([]);
    setConfirmReset(false);
    setActiveHintText(null);
    soundEngine.playUndo();
    setLiveAnnouncement("Rota sıfırlandı.");
  }, [selectedEdgeIds.length, confirmReset]);

  const handleSubmit = useCallback(() => {
    if (!challenge) return;
    if (!atDestination) {
      soundEngine.playInvalid();
      setInvalidPulse(true);
      window.setTimeout(() => setInvalidPulse(false), 320);
      setLiveAnnouncement("Henüz hedef durağa ulaşmadınız.");
      return;
    }
    const result = scorePlayerRoute(graph, challenge, selectedEdgeIds);
    const paretoFront = solved?.paretoFront ?? [];
    const mastery = evaluateMasteryTier(result, paretoFront, hintsUsed);
    setLastMastery(mastery);
    setLastTradeoffNote(explainParetoTradeoffTr(result, paretoFront));
    setLastMasteryReason(explainMasteryTr(mastery, result, paretoFront, hintsUsed));
    setScoreResult(result);
    setCopiedShare(false);
    setScreen("results");
    if (introActive && result.valid) {
      setIntroDone(true);
      try {
        window.localStorage.setItem(INTRO_STORAGE_KEY, "1");
      } catch {
        // Storage can be unavailable; the intro simply stays offered.
      }
    }

    const ctx = {
      valid: result.valid,
      score: result.totalScore,
      mastery,
      visitedStops: result.validation.stopIds,
      usedModes: result.validation.usedModes,
      transferCount: result.validation.transferCount,
      simulatedDisruption: Boolean(puzzle?.simulatedDisruption),
    };
    if (introActive) {
      // The introduction is practice: it records no campaign or daily progress.
    } else if (activeCampaignLevel) {
      persistProgress(
        recordCampaignAttempt(progress, activeCampaignLevel.id, result.valid, result.totalScore, mastery, ctx),
      );
    } else if (challengeMode === "daily") {
      persistProgress(
        recordDailyAttempt(progress, todayKey, result.valid, result.totalScore, mastery, ctx),
      );
    }
    if (result.valid) {
      if (mastery === 3) soundEngine.playMastery();
      else soundEngine.playComplete();
    } else {
      soundEngine.playInvalid();
    }
  }, [challenge, atDestination, graph, selectedEdgeIds, activeCampaignLevel, challengeMode, persistProgress, progress, todayKey, hintsUsed, puzzle, solved, introActive]);

  const handleNextChallenge = useCallback(() => {
    setSeedIndex((i) => i + 1);
    resetAttempt();
    setScreen("briefing");
    soundEngine.playStep();
  }, [resetAttempt]);

  const handleReplay = useCallback(() => {
    if (selectedEdgeIds.length === 0) return;
    setReplayCount(0);
  }, [selectedEdgeIds.length]);

  useEffect(() => {
    if (replayCount === null) return;
    if (replayCount >= selectedEdgeIds.length) {
      setReplayCount(null);
      return;
    }
    const timer = window.setTimeout(() => {
      soundEngine.playStep();
      setReplayCount((c) => (c === null ? null : c + 1));
    }, 260);
    return () => window.clearTimeout(timer);
  }, [replayCount, selectedEdgeIds.length]);

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen !== "planning" || showPause || showAbout) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setShowPause((p) => !p);
        return;
      }
      if (e.key >= "1" && e.key <= "9") {
        const idx = Number(e.key) - 1;
        const targetEdge = nextEdges[idx];
        if (targetEdge) {
          e.preventDefault();
          handleSelectEdge(targetEdge.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, showPause, showAbout, handleUndo, handleSelectEdge, nextEdges]);

  const displayedEdgeIds =
    replayCount !== null ? selectedEdgeIds.slice(0, replayCount) : selectedEdgeIds;

  const startName = challenge
    ? (graph.nodes.get(challenge.startStopId)?.stop.name ?? challenge.startStopId)
    : "";
  const destName = challenge
    ? (graph.nodes.get(challenge.destinationStopId)?.stop.name ?? challenge.destinationStopId)
    : "";

  const stopLabel = useCallback((id: string) => graph.nodes.get(id)?.stop.name ?? id, [graph]);
  const closedLabel = (id: string) => {
    const mode = FILTER_MODES.find((f) => f.mode === graph.nodes.get(id)?.stop.mode)?.label;
    return mode ? `${stopLabel(id)} (${mode})` : stopLabel(id);
  };
  const taskLabel = introActive
    ? ""
    : activeCampaignLevel
      ? activeCampaignLevel.title
      : challengeMode === "daily"
        ? todayKey
        : `Görev ${seedIndex + 1}`;

  return (
    <div className="korfez-shell">
      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      {/* Full-bleed MapLibre KÖRFEZ board */}
      <div className="map-stage">
        <TransitMap
          graph={graph}
          screen={screen}
          startStopId={challenge?.startStopId ?? ""}
          destinationStopId={challenge?.destinationStopId ?? ""}
          currentStopId={currentStopId}
          selectedEdgeIds={displayedEdgeIds}
          baselineEdgeIds={screen === "results" ? (solved?.reference?.edges.map((e) => e.id) ?? []) : []}
          nextRides={screen === "planning" ? nextRides : []}
          hoveredStopId={hoveredStopId}
          visibleModes={visibleModes}
          onHoverStop={setHoveredStopId}
          onSelectEdge={handleSelectEdge}
        />

        {/* Floating Mode Filters (top-right during play) */}
        {screen !== "home" && (
          <div className="map-filters" role="group" aria-label="Ulaşım türü filtreleri">
            {FILTER_MODES.map(({ mode, label }) => {
              const active = visibleModes.has(mode);
              return (
                <button
                  key={mode}
                  type="button"
                  className={`filter-btn ${active ? "is-on" : "is-off"}`}
                  aria-pressed={active}
                  onClick={() => toggleModeFilter(mode)}
                >
                  <ModeTag mode={mode} />
                  <span>{label}</span>
                </button>
              );
            })}
            <button
              type="button"
              className="filter-btn"
              onClick={toggleMute}
            >
              {muted ? "Ses Kapalı" : "Ses Açık"}
            </button>
          </div>
        )}

        {/* Credits (bottom-left/right) */}
        <div className="map-credits">
          Veri: {graph.datasetVersion} · Bağımsız prototip
        </div>
      </div>

      {/* HOME: Stacked geometric wordmark and menu directly over the plum gulf */}
      {screen === "home" && (
        <aside className="home-gulf-menu panel-in" aria-label="Ana menü">
          <div className="wordmark-block">
            <svg
              className="wordmark-emblem"
              viewBox="0 0 120 26"
              width="120"
              height="26"
              aria-hidden="true"
            >
              <path d="M4 13 H42 L54 5 H116" fill="none" stroke="#ffc629" strokeWidth="6" strokeLinecap="square" />
              <circle cx="12" cy="13" r="5" fill="#f2f6e9" stroke="#220c29" strokeWidth="2.5" />
              <circle cx="54" cy="5" r="4.5" fill="#ffc629" stroke="#220c29" strokeWidth="2.5" />
              <circle cx="108" cy="5" r="5" fill="#f2f6e9" stroke="#220c29" strokeWidth="2.5" />
            </svg>
            <h1 className="wordmark">
              HATTI BUL
              <span>İZMİR</span>
            </h1>
            <p className="wordmark-sub">
              Körfez çevresinde gerçek hatlar, aktarmalar ve rota bulmacaları.
            </p>
          </div>

          {!introDone && (
            <button type="button" className="btn-ink chamfer intro-cta" onClick={startIntro}>
              <span className="menu-title">İlk kez mi oynuyorsun?</span>
              <span className="menu-hint">Kısa tanıtım turu: körfez kıyısında bir metro, bir tramvay.</span>
            </button>
          )}

          <nav className="menu-list">
            <button
              type="button"
              className="btn-primary chamfer menu-card"
              onClick={() => {
                soundEngine.playStep();
                setShowCampaign(true);
              }}
            >
              <span className="menu-card-top">
                <span className="menu-num">01</span>
                <span className="menu-title">Seferberlik</span>
                <span className="menu-pill">
                  {Object.values(progress.campaignLevels).filter((l) => l.completed).length}/
                  {allCampaignLevels.length}
                </span>
              </span>
              <span className="menu-hint">5 İzmir bölgesi · 30 aşamalı görev</span>
            </button>
            <button
              type="button"
              className="btn-gulf chamfer menu-card"
              onClick={() => startMode("daily")}
            >
              <span className="menu-card-top">
                <span className="menu-num">02</span>
                <span className="menu-title">Günün Görevi</span>
                <span className="menu-pill">{todayKey}</span>
              </span>
              <span className="menu-hint">
                {progress.dailyHistory[todayKey]?.completed
                  ? `Tamamlandı · En iyi: ${progress.dailyHistory[todayKey]!.bestScore}`
                  : "Herkese aynı rota, her gün yeni"}
              </span>
            </button>
            <button
              type="button"
              className="btn-gulf chamfer menu-card"
              onClick={() => startMode("free_journey")}
            >
              <span className="menu-card-top">
                <span className="menu-num">03</span>
                <span className="menu-title">Serbest Yolculuk</span>
              </span>
              <span className="menu-hint">Sınırsız görev, zorluğu sen seç</span>
            </button>
            <button
              type="button"
              className="btn-gulf chamfer menu-card"
              onClick={() => startMode("scenario")}
            >
              <span className="menu-card-top">
                <span className="menu-num">04</span>
                <span className="menu-title">Kesinti Görevleri</span>
              </span>
              <span className="menu-hint">Kapalı durakların etrafından dolaş (kurgu)</span>
            </button>
          </nav>

          <div className="menu-footer">
            <button type="button" className="btn-link-gulf" onClick={() => setShowJournal(true)}>
              Yolculuk Günlüğü ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </button>
            {introDone && (
              <button type="button" className="btn-link-gulf" onClick={startIntro}>
                Tanıtım turu
              </button>
            )}
            <button type="button" className="btn-link-gulf" onClick={() => setShowAbout(true)}>
              Hakkında ve Veri
            </button>
            <button type="button" className="btn-link-gulf" onClick={toggleMute}>
              {muted ? "Ses: Kapalı" : "Ses: Açık"}
            </button>
          </div>
        </aside>
      )}

      {/* LEFT 372px PANEL: Briefing / Planning / Results */}
      {screen !== "home" && challenge && (
        <aside className="play-panel" aria-label="Görev paneli">
          <header className="panel-brand">
            <div className="panel-brand-left">
              <button
                type="button"
                className="btn-icon-gulf"
                onClick={() => (screen === "planning" ? setShowPause(true) : setScreen("home"))}
                aria-label="Menü"
              >
                ≡
              </button>
              <span className="panel-mode-label">
                {introActive ? "Tanıtım" : activeCampaignLevel ? "Seferberlik" : MODE_LABELS[challengeMode]}
              </span>
            </div>
            <span className="panel-seed">{taskLabel}</span>
          </header>

          {/* BRIEFING */}
          {screen === "briefing" && (
            <div className="panel-body">
              <div className="task-block">
                <span className="kicker">{activeCampaignLevel ? activeCampaignLevel.title : "Görev"}</span>
                <h2 className="task-title">
                  {startName} → {destName}
                </h2>
              </div>

              {introActive && (
                <ol className="intro-steps">
                  <li>Sarı halkalı durak, şu an bulunduğun yer.</li>
                  <li>Bir seçenek, seni hattın bir sonraki kavşağına kadar götürür.</li>
                  <li><strong>A</strong> etiketi aktarmadır: aynı istasyonda başka bir hatta geçersin.</li>
                  <li>Hedefe varınca <strong>Rotayı bitir</strong>. Daha az süre ve aktarma, daha çok puan.</li>
                </ol>
              )}

              <div className="rule-list">
                <div className="rule-row">
                  <span>Başlangıç</span>
                  <strong>{startName}</strong>
                </div>
                <div className="rule-row">
                  <span>Hedef</span>
                  <strong>{destName}</strong>
                </div>
                {puzzle && (
                  <div className="rule-row">
                    <span>Zorluk</span>
                    <strong>{DIFFICULTY_TR[puzzle.difficulty]}</strong>
                  </div>
                )}
                {/* Daily and campaign tasks are fixed puzzles; difficulty applies only to generated tasks. */}
                {challengeMode !== "daily" && !activeCampaignLevel && !introActive && (
                <div className="rule-row">
                  <span>Zorluk seçimi</span>
                  <div className="difficulty-pills" role="group" aria-label="Zorluk seçimi">
                    {([undefined, "easy", "medium", "hard"] as const).map((tier) => (
                      <button
                        key={tier ?? "auto"}
                        type="button"
                        className={`btn-tiny ${requestedDifficulty === tier ? "is-active-tier" : ""}`}
                        onClick={() => {
                          setRequestedDifficulty(tier);
                          resetAttempt();
                        }}
                      >
                        {tier === undefined ? "Karışık" : tier === "easy" ? "Kolay" : tier === "medium" ? "Orta" : "Zor"}
                      </button>
                    ))}
                  </div>
                </div>
                )}
                {closedStopIds.size > 0 && (
                  <div className="rule-row">
                    <span>Kapalı durak</span>
                    <strong>{[...closedStopIds].map(closedLabel).join(", ")}</strong>
                  </div>
                )}
                {puzzle?.simulatedDisruption && (
                  <p className="muted-note">Kesinti oyun içi bir kurgudur; gerçek sefer durumu değildir.</p>
                )}
                {maxTransfers !== undefined && (
                  <div className="rule-row">
                    <span>Aktarma sınırı</span>
                    <strong>En fazla {maxTransfers}</strong>
                  </div>
                )}
                <div className="rule-row">
                  <span>Hedef süre</span>
                  <strong>{formatMinutes(challenge.baseline.totalCost)}</strong>
                </div>
              </div>
              <p className="muted-note mastery-rule">
                Ustalık (3/3): süre ve aktarmada seni geçen bir rota yoksa. İpucu kullanırsan en fazla 2/3.
              </p>

              <div className="panel-actions-stack">
                <button
                  type="button"
                  className="btn-ink chamfer"
                  onClick={() => {
                    soundEngine.playStep();
                    setScreen("planning");
                  }}
                >
                  Başla
                </button>
                <button type="button" className="btn-outline" onClick={() => setScreen("home")}>
                  Ana Menüye Dön
                </button>
              </div>
            </div>
          )}

          {/* PLANNING (GAMEPLAY) */}
          {screen === "planning" && (
            <div className="panel-body planning-body">
              <div className="task-block compact">
                <div className="task-inline">
                  <strong>{startName}</strong> → <strong>{destName}</strong>
                </div>
                <div className="metrics-strip">
                  <span>{selectedEdgeIds.length === 0 ? "0 dk" : formatMinutes(currentCost)}</span>
                  <span className={transfersBroken ? "status-fail" : ""}>
                    Aktarma: {currentTransfers}
                    {maxTransfers !== undefined ? ` / ${maxTransfers}` : ""}
                  </span>
                </div>
                {closedStopIds.size > 0 && (
                  <p className="muted-note">Kapalı: {[...closedStopIds].map(closedLabel).join(", ")}</p>
                )}
                {transfersBroken && (
                  <p className="rule-error">
                    Aktarma sınırı aşıldı. Son adımı geri alın.
                  </p>
                )}
              </div>

              {!tutorialDismissed && selectedEdgeIds.length < 2 && (
                <div className="tutorial-strip">
                  <span>
                    {selectedEdgeIds.length === 0
                      ? "Bir seçenek seç: listeden, haritadaki sarı duraktan ya da 1–9 tuşlarıyla."
                      : "Seçimsiz duraklar tek hamlede geçilir. Yanlış yola girersen Geri al."}
                  </span>
                  <button
                    type="button"
                    className="btn-tiny"
                    onClick={() => setTutorialDismissed(true)}
                  >
                    Kapat
                  </button>
                </div>
              )}

              {/* Straightened yellow player route */}
              <section className="route-track-section" aria-label="Rotan">
                <h3 className="section-label">Rotan ({moves.length} adım)</h3>
                <ol className="route-track">
                  <li className="route-node is-start">
                    <span className="track-dot" />
                    <span>{startName}</span>
                  </li>
                  {moves.map((move, idx) => {
                    const first = edgeById.get(move[0]!)!;
                    const end = edgeById.get(move[move.length - 1]!)!;
                    const name = graph.nodes.get(end.to)?.stop.name ?? end.to;
                    const isCurrent = idx === moves.length - 1;
                    return (
                      <li
                        key={`${move[0]}-${idx}`}
                        className={`route-node ${first.kind === "transfer" ? "is-transfer" : ""} ${isCurrent ? "is-current" : ""}`}
                      >
                        <span className="track-dot" />
                        <span>
                          {name}
                          {move.length > 1 ? <small className="ride-count"> · {move.length} durak</small> : null}{" "}
                          {isCurrent ? <em>(buradasın)</em> : null}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </section>

              {/* Next stops */}
              <section className="next-stops-section" aria-label="Sıradaki durak">
                <h3 className="section-label">Sıradaki durak</h3>
                {nextEdges.length === 0 ? (
                  <p className="muted-note">Buradan yeni bir yöne gidilemiyor. Geri al ile bir önceki kavşağa dön.</p>
                ) : (
                  <ul className="next-list">
                    {moveOptions.map((option, idx) => {
                      const edge = option.edges[0]!;
                      const rideEnd = option.edges[option.edges.length - 1]!;
                      const targetName = graph.nodes.get(rideEnd.to)?.stop.name ?? rideEnd.to;
                      const rideCost = option.edges.reduce((sum, e) => sum + e.cost.value, 0);
                      const willTransfer =
                        edge.kind === "route" &&
                        lastRouteId !== null &&
                        edge.routeId !== lastRouteId;
                      return (
                        <li key={edge.id}>
                          <button
                            type="button"
                            className={`next-row ${hoveredStopId === rideEnd.to ? "is-hovered" : ""} ${option.closed ? "is-closed" : ""}`}
                            aria-disabled={option.closed || undefined}
                            onMouseEnter={() => setHoveredStopId(rideEnd.to)}
                            onMouseLeave={() => setHoveredStopId(null)}
                            onFocus={() => setHoveredStopId(rideEnd.to)}
                            onBlur={() => setHoveredStopId(null)}
                            onClick={() => handleSelectEdge(edge.id)}
                          >
                            <span className="key-badge">{idx < 9 ? idx + 1 : "·"}</span>
                            <ModeTag
                              mode={edge.kind === "route" ? edge.mode : undefined}
                              isTransfer={edge.kind === "transfer"}
                            />
                            <span className="next-name">
                              {targetName}
                              {option.closed ? (
                                <span className="transfer-note">kapalı</span>
                              ) : (
                                ((edge.kind === "transfer" && lastRouteId !== null) || willTransfer) && (
                                  <span className="transfer-note">aktarma</span>
                                )
                              )}
                              {edge.kind === "transfer" && (
                                <small className="ride-count">
                                  {" "}
                                  · {FILTER_MODES.find((f) => f.mode === graph.nodes.get(edge.to)?.stop.mode)?.label ?? ""}
                                </small>
                              )}
                              {edge.kind === "route" &&
                                moveOptions.some((o, j) => j !== idx && o.edges[0]!.to === edge.to) && (
                                  <small className="ride-count"> · Hat {ROUTE_SHORT_NAMES.get(edge.routeId) ?? edge.routeId}</small>
                                )}
                              {option.edges.length > 1 && (
                                <small className="ride-count"> · {option.edges.length} durak</small>
                              )}
                            </span>
                            <span className="next-cost">
                              {edge.kind === "transfer" ? "yürü" : formatMinutes(rideCost)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Actions */}
              <div className="panel-footer-actions">
                {activeHintText && <p className="tutorial-strip">{activeHintText}</p>}
                <div className="action-row">
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleUndo}
                    disabled={selectedEdgeIds.length === 0}
                  >
                    Geri al
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleReset}
                    disabled={selectedEdgeIds.length === 0}
                  >
                    {confirmReset ? "Emin misin?" : "Sıfırla"}
                  </button>
                </div>
                <button
                  type="button"
                  className="btn-outline"
                  disabled={hintsUsed >= 3 || atDestination}
                  onClick={() => {
                    if (hintsUsed >= 3 || atDestination) return;
                    const nextLevel = (hintsUsed + 1) as 1 | 2 | 3;
                    setHintsUsed(nextLevel);
                    soundEngine.playHint();
                    setActiveHintText(
                      getProgressiveHint(graph, challenge, currentStopId, nextLevel, routeStopIds, {
                        lastRouteId,
                        routeLabel: (routeId) => `Hat ${ROUTE_SHORT_NAMES.get(routeId) ?? routeId}`,
                      }),
                    );
                  }}
                >
                  İpucu ({hintsUsed}/3)
                </button>
                <button
                  type="button"
                  className={`btn-ink chamfer ${!atDestination ? "is-disabled-look" : ""} ${invalidPulse ? "is-shake" : ""}`}
                  aria-disabled={!atDestination}
                  onClick={handleSubmit}
                >
                  Rotayı bitir
                </button>
                {!atDestination && (
                  <p className="submit-hint">Bitirmek için {destName} durağına ulaşın.</p>
                )}
              </div>
            </div>
          )}

          {/* RESULTS */}
          {screen === "results" && scoreResult && (
            <div className="panel-body">
              <div className="result-header">
                <div className="mastery-stamps" aria-label={MASTERY_LABELS_TR[lastMastery]}>
                  {[1, 2, 3].map((tier) => (
                    <span
                      key={tier}
                      className={`mastery-pip ${lastMastery >= tier ? "is-earned" : ""}`}
                      style={{ animationDelay: `${(tier - 1) * 110}ms` }}
                    >
                      ◆
                    </span>
                  ))}
                  <span className="kicker">
                    {scoreResult.valid ? MASTERY_LABELS_TR[lastMastery] : "Geçersiz rota"}
                  </span>
                </div>
                <div className="score-big">{scoreResult.totalScore}</div>
                <div className="compare-strip">
                  <div>
                    <span className="kicker">Rotan</span>
                    <strong>
                      {formatMinutes(scoreResult.validation.totalCost)} · {scoreResult.validation.transferCount} aktarma
                    </strong>
                  </div>
                  <div>
                    <span className="kicker">En iyi rota</span>
                    <strong>
                      {formatMinutes(challenge.baseline.totalCost)} · {challenge.baseline.transferCount} aktarma
                    </strong>
                  </div>
                </div>
                {lastMasteryReason && <p className="mastery-reason">{lastMasteryReason}</p>}
                <p className="muted-note">{lastTradeoffNote}</p>
              </div>

              <ul className="breakdown">
                {scoreResult.breakdown.map((item, idx) => {
                  const tr = formatBreakdownTr(
                    item.code,
                    item.points,
                    item.label,
                    scoreResult.validation.errors.map((e) => describeRuleErrorTr(e, stopLabel)).join(" ") ||
                      item.explanation,
                  );
                  return (
                    <li
                      key={item.code}
                      className="breakdown-row reveal-row"
                      style={{ animationDelay: `${idx * 90}ms` }}
                    >
                      <div>
                        <strong>{tr.label}</strong>
                        <div className="muted-note">{tr.explanation}</div>
                      </div>
                      <span className={`pts ${item.points < 0 ? "status-fail" : "status-ok"}`}>
                        {item.points >= 0 ? `+${item.points}` : item.points}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <fieldset className="panel-actions-stack" disabled={resultsLocked}>
                {challengeMode === "daily" && !activeCampaignLevel && !introActive && (
                  <pre className="share-preview" aria-label="Paylaşım önizlemesi">
                    {formatShareableDailyResult(todayKey, scoreResult, lastMastery)}
                  </pre>
                )}
                {challengeMode === "daily" && !activeCampaignLevel && !introActive && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      const text = formatShareableDailyResult(todayKey, scoreResult, lastMastery);
                      // Clipboard can be missing (insecure context) or denied; never surface an uncaught rejection.
                      (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject(new Error("clipboard unavailable")))
                        .then(() => setCopiedShare(true))
                        .catch(() => setCopiedShare(false));
                    }}
                  >
                    {copiedShare ? "Sonuç Kopyalandı" : "Sonucu Paylaş"}
                  </button>
                )}
                {activeCampaignLevel && (() => {
                  const idx = allCampaignLevels.findIndex((l) => l.id === activeCampaignLevel.id);
                  const nextLvl = idx >= 0 ? allCampaignLevels[idx + 1] : undefined;
                  if (!nextLvl) return null;
                  return (
                    <button
                      type="button"
                      className="btn-ink chamfer"
                      onClick={() => startCampaignLevel(nextLvl)}
                    >
                      Sonraki Bölüm: {nextLvl.title}
                    </button>
                  );
                })()}
                <button type="button" className="btn-outline" onClick={handleReplay}>
                  Rotayı Tekrar İzle
                </button>
                {introActive ? (
                  <button type="button" className="btn-ink chamfer" onClick={() => startMode("daily")}>
                    Günün Görevine Geç
                  </button>
                ) : (
                  !activeCampaignLevel && challengeMode !== "daily" && (
                    <button type="button" className="btn-ink chamfer" onClick={handleNextChallenge}>
                      Yeni Görev
                    </button>
                  )
                )}
                <button type="button" className="btn-outline" onClick={() => setScreen("home")}>
                  Ana Menü
                </button>
              </fieldset>
            </div>
          )}
        </aside>
      )}

      {/* JOURNEY JOURNAL OVERLAY */}
      {showJournal && (
        <div ref={journalRef} className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Yolculuk Günlüğü">
          <div className="modal-panel campaign-modal panel-in">
            <div className="campaign-header">
              <div>
                <span className="kicker">İzmir Sefer Defteri</span>
                <h2>Yolculuk Günlüğü</h2>
              </div>
              <button type="button" className="btn-tiny" onClick={() => setShowJournal(false)}>
                Kapat
              </button>
            </div>
            <div className="journal-hero-strip">
              <div className="journal-stat">
                <strong>{progress.totalCompletedMissions}</strong>
                <span>Görev</span>
              </div>
              <div className="journal-stat">
                <strong>{progress.visitedStopIds.length}</strong>
                <span>Durak</span>
              </div>
              <div className="journal-stat">
                <strong>
                  {progress.dailyStreak.current}/{progress.dailyStreak.best}
                </strong>
                <span>Günlük Seri</span>
              </div>
            </div>
            <div className="mode-usage-strip" aria-label="Ulaşım türü kullanımı">
              {FILTER_MODES.map(({ mode, label }) => (
                <div key={mode} className="mode-usage-chip">
                  <ModeTag mode={mode} />
                  <span>{label}</span>
                  <strong>{progress.modeUsageCounts[mode] ?? 0}</strong>
                </div>
              ))}
            </div>
            <h3 className="section-label">
              Başarım Damgaları ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </h3>
            <div className="level-grid">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = progress.unlockedAchievements.includes(ach.id);
                return (
                  <div key={ach.id} className={`level-tile ${unlocked ? "is-done" : ""}`}>
                    <strong>
                      {unlocked ? "◆ " : "◇ "}
                      {ach.title}
                    </strong>
                    <span className="muted-note">{ach.description}</span>
                    <span className="level-meta">{unlocked ? "Kazanıldı" : "Kilitli"}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CAMPAIGN OVERLAY */}
      {showCampaign && (
        <div ref={campaignRef} className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Seferberlik">
          <div className="modal-panel campaign-modal">
            <div className="campaign-header">
              <h2>Seferberlik — 5 Bölüm</h2>
              <button type="button" className="btn-tiny" onClick={() => setShowCampaign(false)}>
                Kapat
              </button>
            </div>
            <div className="chapter-tabs" role="tablist">
              {campaign.chapters.map((ch) => {
                const doneCount = ch.levels.filter((l) => progress.campaignLevels[l.id]?.completed).length;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={activeChapterId === ch.id}
                    className={`chapter-stop-btn ${activeChapterId === ch.id ? "is-active-tier" : ""}`}
                    onClick={() => setActiveChapterId(ch.id)}
                  >
                    <span>{ch.title}</span>
                    <span className="chapter-count">
                      {doneCount}/{ch.levels.length}
                    </span>
                  </button>
                );
              })}
            </div>
            {campaign.chapters
              .filter((ch) => ch.id === activeChapterId)
              .map((ch) => (
                <div key={ch.id} className="chapter-body">
                  <p className="muted-note">{ch.description}</p>
                  <div className="level-grid">
                    {ch.levels.map((lvl) => {
                      const unlocked = isCampaignLevelUnlocked(progress, allCampaignLevelIds, lvl.id);
                      const rec = progress.campaignLevels[lvl.id];
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          className={`level-tile ${rec?.completed ? "is-done" : ""}`}
                          disabled={!unlocked}
                          onClick={() => startCampaignLevel(lvl)}
                        >
                          <strong>
                            {lvl.order}. {lvl.title}
                          </strong>
                          <span className="muted-note">{lvl.subtitle}</span>
                          <span className="level-meta">
                            {rec?.completed
                              ? `${"◆".repeat(rec.bestMastery)}${"◇".repeat(3 - rec.bestMastery)} · ${rec.bestScore}`
                              : unlocked
                                ? `◇◇◇ · ${DIFFICULTY_TR[lvl.difficulty]}`
                                : "Kilitli"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {showPause && (
        <div ref={pauseRef} className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Duraklatıldı">
          <div className="modal-panel">
            <h2>Duraklatıldı</h2>
            <div className="panel-actions-stack">
              <button type="button" className="btn-ink chamfer" onClick={() => setShowPause(false)}>
                Devam Et
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setShowPause(false);
                  setShowAbout(true);
                }}
              >
                Hakkında ve Veri
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setShowPause(false);
                  setScreen("home");
                }}
              >
                Ana Menüye Çık
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABOUT & DATA OVERLAY */}
      {showAbout && (
        <div ref={aboutRef} className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Hakkında ve Veri">
          <div className="modal-panel">
            <h2>Hakkında ve Veri</h2>
            <p>
              <strong>HATTI BUL: İzmir</strong>, İzmir toplu taşıma ağını rota bulmacasına dönüştüren
              bağımsız bir açık kaynak prototiptir.
            </p>
            <p>
              İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro A.Ş., Tram İzmir, İZBAN veya
              İZDENİZ&apos;in resmî uygulaması değildir.
            </p>
            <p>
              Kullanılan açık veriler ilgili kaynak kurumlara aittir; veriler eksik, gecikmeli veya
              değişmiş olabilir.
            </p>
            <h3>Veri kaynakları</h3>
            <ul className="source-list">
              {IZMIR_SNAPSHOT.provenance.map((src) => (
                <li key={src.sourceId}>
                  <a href={src.url} target="_blank" rel="noopener noreferrer">
                    {src.publisher}
                  </a>{" "}
                  · Lisans:{" "}
                  <a href={src.licenseUrl} target="_blank" rel="noopener noreferrer">
                    {src.licenseId}
                  </a>
                </li>
              ))}
            </ul>
            <p className="muted-note">
              Sürüm {__APP_VERSION__} · Veri paketi: {graph.datasetVersion} · Süreler tahmini oyun maliyetidir; canlı sefer
              veya navigasyon verisi değildir. Harita oluşturucu: MapLibre GL JS (BSD-3-Clause).
            </p>
            <button type="button" className="btn-ink chamfer" onClick={() => setShowAbout(false)}>
              Kapat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
