import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ACHIEVEMENTS,
  buildDailyPuzzle,
  buildIzmirCampaign,
  evaluateMasteryTier,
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
  findConstrainedSolutions,
  generatePuzzle,
  scorePlayerRoute,
  type ChallengeMode,
  type DifficultyTier,
  type ScoreResult,
} from "../../../src/challenges/index.js";
import { buildTransportGraph } from "../../../src/graph/index.js";
import { countTransfers, findShortestPath } from "../../../src/routing/index.js";
import type { TransitMode, TransitSnapshot } from "../../../src/transit-schema/index.js";
import { soundEngine } from "./audio/soundEngine.js";
import { TransitMap, type ScreenMode } from "./components/TransitMap.js";
import izmirBundleRaw from "./data/izmirBundle.json";

const IZMIR_SNAPSHOT = (izmirBundleRaw as { snapshot: TransitSnapshot }).snapshot;

const SEEDS_BY_MODE: Record<ChallengeMode, readonly string[]> = {
  daily: ["2026-12-21-gunun-gorevi", "2026-12-22-gunun-gorevi"],
  free_journey: ["serbest-1", "serbest-2", "serbest-3", "serbest-4"],
  scenario: ["senaryo-korfez-1", "senaryo-korfez-2"],
};

const MODE_LABELS: Record<ChallengeMode, string> = {
  daily: "Günün Görevi",
  free_journey: "Serbest Yolculuk",
  scenario: "Senaryo Görevi",
};

const DIFFICULTY_TR: Record<DifficultyTier, string> = {
  easy: "Kolay (tahmini)",
  medium: "Orta (tahmini)",
  hard: "Zor (tahmini)",
};

function formatBreakdownTr(code: string, points: number, fallbackLabel: string, fallbackExp: string) {
  if (code === "COMPLETION_BASE") {
    return { label: "Geçerli tamamlama", explanation: "Başlangıçtan hedefe geçerli rota tamamlandı." };
  }
  if (code === "EFFICIENCY_BONUS") {
    return {
      label: "Rota verimliliği",
      explanation:
        points >= 30
          ? "Referans rota maliyetine ulaştınız veya daha iyisini yaptınız."
          : points > 0
            ? "Referans maliyetin %125'i içinde kaldınız."
            : "Referans maliyetin %125'ini aştınız.",
    };
  }
  if (code === "TRANSFER_BONUS") {
    return {
      label: "Aktarma verimliliği",
      explanation:
        points >= 20
          ? "Referans aktarma sayısına ulaştınız veya daha az aktarma yaptınız."
          : points > 0
            ? "Referanstan 1 fazla aktarma yaptınız."
            : "Referanstan 1'den fazla ekstra aktarma yaptınız.",
    };
  }
  if (code === "CYCLE_PENALTY") {
    return { label: "Tekrar eden durak cezası", explanation: "Rota aynı durağa birden fazla kez uğradı." };
  }
  if (code === "HARD_CONSTRAINT_FAILED") {
    return { label: "Geçersiz rota", explanation: fallbackExp };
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
  const todayKey = useMemo(() => getIstanbulDailyDateKey(), []);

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

  const [screen, setScreen] = useState<ScreenMode>("home");
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>("daily");
  const [requestedDifficulty, setRequestedDifficulty] = useState<DifficultyTier | undefined>(undefined);
  const [seedIndex, setSeedIndex] = useState(0);
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);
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

  const seedList = SEEDS_BY_MODE[challengeMode];
  const seed = seedList[seedIndex % seedList.length]!;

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
    if (challengeMode === "daily" && requestedDifficulty === undefined) {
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
  }, [graph, seed, challengeMode, requestedDifficulty, activeCampaignLevel, todayKey]);
  const puzzle = puzzleOutcome.puzzle;
  const challenge = puzzle?.challenge ?? null;

  const baselinePath = useMemo(() => {
    if (!challenge) return null;
    return findShortestPath(graph, challenge.startStopId, challenge.destinationStopId, {
      allowedModes: challenge.constraints.allowedModes,
    });
  }, [graph, challenge]);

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

  const nextEdges = useMemo(
    () => (currentStopId ? (graph.outgoing.get(currentStopId) ?? []) : []),
    [graph, currentStopId],
  );

  const atDestination = Boolean(challenge && currentStopId === challenge.destinationStopId);
  const maxTransfers = challenge?.constraints.maxTransfers;
  const transfersBroken = maxTransfers !== undefined && currentTransfers > maxTransfers;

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

  const startMode = useCallback((mode: ChallengeMode) => {
    setActiveCampaignLevel(null);
    setShowCampaign(false);
    setChallengeMode(mode);
    setSeedIndex(0);
    setSelectedEdgeIds([]);
    setScoreResult(null);
    setCopiedShare(false);
    setHintsUsed(0);
    setActiveHintText(null);
    setConfirmReset(false);
    setReplayCount(null);
    setScreen("briefing");
    soundEngine.playStep();
  }, []);

  const startCampaignLevel = useCallback((level: CampaignLevel) => {
    setActiveCampaignLevel(level);
    setShowCampaign(false);
    setChallengeMode("scenario");
    setSelectedEdgeIds([]);
    setScoreResult(null);
    setCopiedShare(false);
    setHintsUsed(0);
    setActiveHintText(null);
    setConfirmReset(false);
    setReplayCount(null);
    setScreen("briefing");
    soundEngine.playStep();
  }, []);

  const handleSelectEdge = useCallback(
    (edgeId: string) => {
      const edge = edgeById.get(edgeId);
      if (!edge) return;
      setSelectedEdgeIds((prev) => [...prev, edgeId]);
      setConfirmReset(false);
      if (edge.kind === "transfer") {
        soundEngine.playTransfer();
      } else {
        soundEngine.playStep();
      }
      const stopName = graph.nodes.get(edge.to)?.stop.name ?? edge.to;
      setLiveAnnouncement(`${stopName} durağına geçildi.`);
    },
    [edgeById, graph],
  );

  const handleUndo = useCallback(() => {
    if (selectedEdgeIds.length === 0) return;
    setSelectedEdgeIds((prev) => prev.slice(0, -1));
    setConfirmReset(false);
    soundEngine.playUndo();
    setLiveAnnouncement("Son adım geri alındı.");
  }, [selectedEdgeIds.length]);

  const handleReset = useCallback(() => {
    if (selectedEdgeIds.length >= 2 && !confirmReset) {
      setConfirmReset(true);
      return;
    }
    setSelectedEdgeIds([]);
    setConfirmReset(false);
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
    const paretoFront = findConstrainedSolutions(graph, {
      ...challenge.constraints,
      startStopId: challenge.startStopId,
      targetStopId: challenge.destinationStopId,
    }).paretoFront;
    const mastery = evaluateMasteryTier(result, paretoFront, hintsUsed);
    setLastMastery(mastery);
    setLastTradeoffNote(explainParetoTradeoffTr(result, paretoFront));
    setScoreResult(result);
    setCopiedShare(false);
    setScreen("results");

    const ctx = {
      valid: result.valid,
      score: result.totalScore,
      mastery,
      visitedStops: result.validation.stopIds,
      usedModes: result.validation.usedModes,
      transferCount: result.validation.transferCount,
      simulatedDisruption: Boolean(puzzle?.simulatedDisruption),
    };
    if (activeCampaignLevel) {
      persistProgress(
        recordCampaignAttempt(progress, activeCampaignLevel.id, result.valid, result.totalScore, mastery, ctx),
      );
    } else if (challengeMode === "daily") {
      persistProgress(
        recordDailyAttempt(progress, todayKey, result.valid, result.totalScore, mastery, ctx),
      );
    }
    if (result.valid) {
      soundEngine.playComplete();
    } else {
      soundEngine.playInvalid();
    }
  }, [challenge, atDestination, graph, selectedEdgeIds, activeCampaignLevel, challengeMode, persistProgress, progress, todayKey, hintsUsed, puzzle]);

  const handleNextChallenge = useCallback(() => {
    setSeedIndex((i) => i + 1);
    setSelectedEdgeIds([]);
    setScoreResult(null);
    setConfirmReset(false);
    setReplayCount(null);
    setScreen("briefing");
    soundEngine.playStep();
  }, []);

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

  const lastRouteId = useMemo(() => {
    for (let i = selectedEdges.length - 1; i >= 0; i--) {
      const e = selectedEdges[i]!;
      if (e.kind === "route") return e.routeId;
    }
    return null;
  }, [selectedEdges]);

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
          baselineEdgeIds={screen === "results" ? (baselinePath?.edges.map((e) => e.id) ?? []) : []}
          nextEdges={screen === "planning" ? nextEdges : []}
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
              aria-label={muted ? "Sesi aç" : "Sesi kapat"}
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
        <aside className="home-gulf-menu" aria-label="Ana menü">
          <div className="wordmark-block">
            <div className="wordmark-track" aria-hidden="true" />
            <h1 className="wordmark">
              HATTI BUL
              <span>İZMİR</span>
            </h1>
            <p className="wordmark-sub">
              Körfez çevresinde gerçek hatlar, aktarmalar ve rota bulmacaları.
            </p>
          </div>

          <nav className="menu-list">
            <button
              type="button"
              className="btn-primary chamfer"
              onClick={() => {
                soundEngine.playStep();
                setShowCampaign(true);
              }}
            >
              <span>Seferberlik ({Object.values(progress.campaignLevels).filter((l) => l.completed).length}/{allCampaignLevels.length})</span>
              <span className="menu-hint">5 bölüm · 30 el yapımı aşamalı görev</span>
            </button>
            <button
              type="button"
              className="btn-gulf chamfer"
              onClick={() => startMode("daily")}
            >
              <span>Günün Görevi ({todayKey})</span>
              <span className="menu-hint">
                {progress.dailyHistory[todayKey]?.completed
                  ? `Tamamlandı · En iyi: ${progress.dailyHistory[todayKey]!.bestScore}`
                  : "Europe/Istanbul günlük bulmaca"}
              </span>
            </button>
            <button
              type="button"
              className="btn-gulf chamfer"
              onClick={() => startMode("free_journey")}
            >
              <span>Serbest Yolculuk</span>
              <span className="menu-hint">Zorluk seçimi ve sınırsız tohum</span>
            </button>
            <button
              type="button"
              className="btn-gulf chamfer"
              onClick={() => startMode("scenario")}
            >
              <span>Kesinti Görevleri</span>
              <span className="menu-hint">Simüle hat kesintileri (oyun içi kurgu)</span>
            </button>
          </nav>

          <div className="menu-footer">
            <button type="button" className="btn-link-gulf" onClick={() => setShowJournal(true)}>
              Yolculuk Günlüğü ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </button>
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
              <span className="panel-mode-label">{MODE_LABELS[challengeMode]}</span>
            </div>
            <span className="panel-seed">{challenge.seed}</span>
          </header>

          {/* BRIEFING */}
          {screen === "briefing" && (
            <div className="panel-body">
              <div className="task-block">
                <span className="kicker">Görev</span>
                <h2 className="task-title">
                  {startName} → {destName}
                </h2>
              </div>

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
                          setSelectedEdgeIds([]);
                          setScoreResult(null);
                        }}
                      >
                        {tier === undefined ? "Oto" : tier === "easy" ? "Kolay" : tier === "medium" ? "Orta" : "Zor"}
                      </button>
                    ))}
                  </div>
                </div>
                {puzzle?.simulatedDisruption && (
                  <div className="rule-row">
                    <span>Simüle kesinti</span>
                    <strong>Oyun içi kurgu (gerçek değil)</strong>
                  </div>
                )}
                {maxTransfers !== undefined && (
                  <div className="rule-row">
                    <span>Aktarma sınırı</span>
                    <strong>En fazla {maxTransfers}</strong>
                  </div>
                )}
                <div className="rule-row">
                  <span>Referans maliyet</span>
                  <strong>~{challenge.baseline.totalCost} sn (tahmini)</strong>
                </div>
              </div>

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
                  <span>~{currentCost} sn</span>
                  <span className={transfersBroken ? "status-fail" : ""}>
                    Aktarma: {currentTransfers}
                    {maxTransfers !== undefined ? ` / ${maxTransfers}` : ""}
                  </span>
                </div>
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
                      ? "1. adım: Haritadaki sarı durağa tıklayın veya 1–9 tuşlarını kullanın."
                      : "Harika! Hedefe kadar devam edin; hata olursa Ctrl+Z ile geri alın."}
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
                <h3 className="section-label">Rotan ({selectedEdgeIds.length} adım)</h3>
                <ol className="route-track">
                  <li className="route-node is-start">
                    <span className="track-dot" />
                    <span>{startName}</span>
                  </li>
                  {selectedEdges.map((edge, idx) => {
                    const name = graph.nodes.get(edge.to)?.stop.name ?? edge.to;
                    const isCurrent = idx === selectedEdges.length - 1;
                    return (
                      <li
                        key={`${edge.id}-${idx}`}
                        className={`route-node ${edge.kind === "transfer" ? "is-transfer" : ""} ${isCurrent ? "is-current" : ""}`}
                      >
                        <span className="track-dot" />
                        <span>
                          {name} {isCurrent ? <em>(buradasın)</em> : null}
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
                  <p className="muted-note">Bu duraktan çıkan bağlantı yok.</p>
                ) : (
                  <ul className="next-list">
                    {nextEdges.map((edge, idx) => {
                      const targetName = graph.nodes.get(edge.to)?.stop.name ?? edge.to;
                      const willTransfer =
                        edge.kind === "route" &&
                        lastRouteId !== null &&
                        edge.routeId !== lastRouteId;
                      return (
                        <li key={edge.id}>
                          <button
                            type="button"
                            className={`next-row ${hoveredStopId === edge.to ? "is-hovered" : ""}`}
                            onMouseEnter={() => setHoveredStopId(edge.to)}
                            onMouseLeave={() => setHoveredStopId(null)}
                            onFocus={() => setHoveredStopId(edge.to)}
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
                              {(edge.kind === "transfer" || willTransfer) && (
                                <span className="transfer-note">aktarma</span>
                              )}
                            </span>
                            <span className="next-cost">~{edge.cost.value}s</span>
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
                  onClick={() => {
                    const nextLevel = Math.min(3, hintsUsed + 1) as 1 | 2 | 3;
                    setHintsUsed(nextLevel);
                    setActiveHintText(getProgressiveHint(graph, challenge, currentStopId, nextLevel));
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
                <span className="kicker">
                  {scoreResult.valid ? MASTERY_LABELS_TR[lastMastery] : "Geçersiz rota"}
                </span>
                <div className="score-big">{scoreResult.totalScore}</div>
                <p className="muted-note">{lastTradeoffNote}</p>
                <p className="muted-note">
                  Referans rota haritada kesikli çizgiyle gösteriliyor (~
                  {challenge.baseline.totalCost} sn, {challenge.baseline.transferCount} aktarma).
                </p>
              </div>

              <ul className="breakdown">
                {scoreResult.breakdown.map((item, idx) => {
                  const tr = formatBreakdownTr(item.code, item.points, item.label, item.explanation);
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

              <div className="panel-actions-stack">
                {challengeMode === "daily" && !activeCampaignLevel && (
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      const text = formatShareableDailyResult(todayKey, scoreResult);
                      void navigator.clipboard?.writeText(text);
                      setCopiedShare(true);
                    }}
                  >
                    {copiedShare ? "Sonuç Kopyalandı" : "Sonucu Paylaş (Sürprizsiz)"}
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
                {!activeCampaignLevel && (
                  <button type="button" className="btn-ink chamfer" onClick={handleNextChallenge}>
                    Yeni Görev
                  </button>
                )}
                <button type="button" className="btn-outline" onClick={() => setScreen("home")}>
                  Ana Menü
                </button>
              </div>
            </div>
          )}
        </aside>
      )}

      {/* JOURNEY JOURNAL OVERLAY */}
      {showJournal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Yolculuk Günlüğü">
          <div className="modal-panel campaign-modal">
            <div className="campaign-header">
              <h2>Yolculuk Günlüğü</h2>
              <button type="button" className="btn-tiny" onClick={() => setShowJournal(false)}>
                Kapat
              </button>
            </div>
            <div className="rule-list">
              <div className="rule-row">
                <span>Tamamlanan görev</span>
                <strong>{progress.totalCompletedMissions}</strong>
              </div>
              <div className="rule-row">
                <span>Ziyaret edilen benzersiz durak</span>
                <strong>{progress.visitedStopIds.length}</strong>
              </div>
              <div className="rule-row">
                <span>Günlük seri (mevcut / en iyi)</span>
                <strong>
                  {progress.dailyStreak.current} / {progress.dailyStreak.best} gün
                </strong>
              </div>
            </div>
            <h3 className="section-label">
              Başarımlar ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </h3>
            <div className="level-grid">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = progress.unlockedAchievements.includes(ach.id);
                return (
                  <div key={ach.id} className={`level-tile ${unlocked ? "is-done" : ""}`}>
                    <strong>{ach.title}</strong>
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
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Seferberlik">
          <div className="modal-panel campaign-modal">
            <div className="campaign-header">
              <h2>Seferberlik — 5 Bölüm</h2>
              <button type="button" className="btn-tiny" onClick={() => setShowCampaign(false)}>
                Kapat
              </button>
            </div>
            <div className="chapter-tabs" role="tablist">
              {campaign.chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={activeChapterId === ch.id}
                  className={`btn-tiny ${activeChapterId === ch.id ? "is-active-tier" : ""}`}
                  onClick={() => setActiveChapterId(ch.id)}
                >
                  {ch.title}
                </button>
              ))}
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
                              ? `Tamamlandı · ${rec.bestScore}`
                              : unlocked
                                ? DIFFICULTY_TR[lvl.difficulty]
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
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Duraklatıldı">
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
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Hakkında ve Veri">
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
            <p className="muted-note">
              Veri paketi: {graph.datasetVersion} · Süreler tahmini oyun maliyetidir; canlı sefer
              veya navigasyon verisi değildir.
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
