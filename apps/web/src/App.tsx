import { useCallback, useEffect, useMemo, useState } from "react";
import { generateSeededChallenge, scorePlayerRoute, type ScoreResult } from "../../../src/challenges/index.js";
import { buildTransportGraph } from "../../../src/graph/index.js";
import { TransitMap } from "./components/TransitMap.js";
import { IZMIR_DEMO_SNAPSHOT } from "./data/demoSnapshot.js";

const INITIAL_SEEDS = ["izmir-gunluk-1", "izmir-gunluk-2", "izmir-gunluk-3", "izmir-gunluk-4"];

export function App() {
  const graph = useMemo(() => buildTransportGraph(IZMIR_DEMO_SNAPSHOT), []);
  const [seedIndex, setSeedIndex] = useState(0);
  const seed = INITIAL_SEEDS[seedIndex % INITIAL_SEEDS.length]!;

  const challenge = useMemo(
    () => generateSeededChallenge(graph, { seed, mode: "daily", minEdges: 2 }),
    [graph, seed],
  );

  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);
  const [scoreResult, setScoreResult] = useState<ScoreResult | null>(null);
  const [showTutorial, setShowTutorial] = useState(true);

  const edgeById = useMemo(() => new Map(graph.edges.map((e) => [e.id, e])), [graph]);

  const currentStopId = useMemo(() => {
    if (!challenge) return "";
    if (selectedEdgeIds.length === 0) return challenge.startStopId;
    const lastEdge = edgeById.get(selectedEdgeIds[selectedEdgeIds.length - 1]!);
    return lastEdge ? lastEdge.to : challenge.startStopId;
  }, [challenge, selectedEdgeIds, edgeById]);

  const nextEdges = useMemo(
    () => (currentStopId ? (graph.outgoing.get(currentStopId) ?? []) : []),
    [graph, currentStopId],
  );

  const handleSelectEdge = useCallback((edgeId: string) => {
    setSelectedEdgeIds((prev) => [...prev, edgeId]);
    setScoreResult(null);
  }, []);

  const handleUndo = useCallback(() => {
    setSelectedEdgeIds((prev) => prev.slice(0, -1));
    setScoreResult(null);
  }, []);

  const handleReset = useCallback(() => {
    setSelectedEdgeIds([]);
    setScoreResult(null);
  }, []);

  const handleSubmit = useCallback(() => {
    if (!challenge) return;
    setScoreResult(scorePlayerRoute(graph, challenge, selectedEdgeIds));
  }, [graph, challenge, selectedEdgeIds]);

  const handleNextChallenge = useCallback(() => {
    setSeedIndex((i) => i + 1);
    setSelectedEdgeIds([]);
    setScoreResult(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo]);

  if (!challenge) {
    return <main className="empty-state">Bu veri paketinde geçerli görev üretilemedi.</main>;
  }

  const startName = graph.nodes.get(challenge.startStopId)?.stop.name ?? challenge.startStopId;
  const destName = graph.nodes.get(challenge.destinationStopId)?.stop.name ?? challenge.destinationStopId;
  const currentName = graph.nodes.get(currentStopId)?.stop.name ?? currentStopId;

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <h1>HATTI BUL: İzmir</h1>
          <span className="badge">Veri: {graph.datasetVersion}</span>
        </div>
        <div className="legend" aria-label="Ulaşım türleri">
          <span className="legend-item">
            <span className="swatch swatch-metro" /> [M] Metro
          </span>
          <span className="legend-item">
            <span className="swatch swatch-tram" /> [T] Tramvay
          </span>
          <span className="legend-item">
            <span className="swatch swatch-transfer" /> [A] Yaya Aktarma
          </span>
        </div>
        <div className="top-actions">
          <button type="button" onClick={() => setShowTutorial((s) => !s)}>
            {showTutorial ? "Rehberi Gizle" : "Nasıl Oynanır?"}
          </button>
          <button type="button" onClick={handleNextChallenge}>
            Yeni Görev
          </button>
        </div>
      </header>

      {showTutorial && (
        <section className="tutorial-banner" aria-label="İlk görev rehberi">
          <div>
            <strong>Nasıl Oynanır?</strong> Başlangıç durağından hedef durağa kadar geçerli
            bağlantıları sırayla seçin (haritadaki sarı sonraki duraklara tıklayabilir veya soldaki
            listeden klavyeyle seçebilirsiniz). Hata yaparsanız <strong>Geri Al</strong> (Ctrl+Z)
            veya <strong>Sıfırla</strong> kullanın, hedefe ulaşınca <strong>Rotayı Gönder</strong>{" "}
            düğmesine basın.
          </div>
          <button type="button" onClick={() => setShowTutorial(false)}>
            Anladım
          </button>
        </section>
      )}

      <div className="workspace">
        <aside className="sidebar">
          <section className="card">
            <h2>Görev Özeti</h2>
            <p>
              <strong>Başlangıç:</strong> {startName}
            </p>
            <p>
              <strong>Hedef:</strong> {destName}
            </p>
            <p className="meta">
              Tohum: <code>{challenge.seed}</code> · Referans maliyet:{" "}
              {challenge.baseline.totalCost} sn (tahmini) · Referans aktarma:{" "}
              {challenge.baseline.transferCount}
            </p>
          </section>

          <section className="card">
            <h2>Sonraki Durak Seç ({currentName})</h2>
            {nextEdges.length === 0 ? (
              <p className="meta">Bu duraktan çıkan bağlantı yok.</p>
            ) : (
              <ul className="edge-list">
                {nextEdges.map((edge) => {
                  const targetName = graph.nodes.get(edge.to)?.stop.name ?? edge.to;
                  const tag =
                    edge.kind === "transfer"
                      ? "[Aktarma]"
                      : edge.mode === "metro"
                        ? "[Metro M1]"
                        : "[Tramvay T2]";
                  return (
                    <li key={edge.id}>
                      <button
                        type="button"
                        className="edge-btn"
                        onClick={() => handleSelectEdge(edge.id)}
                      >
                        <span>
                          {tag} → {targetName}
                        </span>
                        <span className="meta">~{edge.cost.value} sn</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card">
            <h2>Seçilen Rota ({selectedEdgeIds.length} adım)</h2>
            <div className="controls">
              <button type="button" onClick={handleUndo} disabled={selectedEdgeIds.length === 0}>
                Geri Al
              </button>
              <button type="button" onClick={handleReset} disabled={selectedEdgeIds.length === 0}>
                Sıfırla
              </button>
              <button type="button" className="primary" onClick={handleSubmit}>
                Rotayı Gönder
              </button>
            </div>
          </section>

          {scoreResult && (
            <section className={`card ${scoreResult.valid ? "result-ok" : "result-err"}`}>
              <h2>{scoreResult.valid ? `Puan: ${scoreResult.totalScore}` : "Geçersiz Rota"}</h2>
              <ul className="breakdown-list">
                {scoreResult.breakdown.map((item) => (
                  <li key={item.code}>
                    <strong>{item.label}:</strong> {item.points >= 0 ? `+${item.points}` : item.points}{" "}
                    — <span className="meta">{item.explanation}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <footer className="disclaimer">
            Bağımsız açık kaynak prototiptir; İzmir Büyükşehir Belediyesi, ESHOT, İzmir Metro veya
            Tram İzmir&apos;in resmî uygulaması değildir. Süreler tahmini oyun maliyetidir.
          </footer>
        </aside>

        <main className="map-pane">
          <TransitMap
            graph={graph}
            startStopId={challenge.startStopId}
            destinationStopId={challenge.destinationStopId}
            currentStopId={currentStopId}
            selectedEdgeIds={selectedEdgeIds}
            nextEdges={nextEdges}
            onSelectEdge={handleSelectEdge}
          />
        </main>
      </div>
    </div>
  );
}
