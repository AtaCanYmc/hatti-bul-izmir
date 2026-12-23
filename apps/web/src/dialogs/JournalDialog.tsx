import { ModeTag } from "../components/ModeTag.js";
import { ACHIEVEMENTS, type PlayerProgressState } from "../domain.js";
import { FILTER_MODES, MODE_LABELS } from "../ui/copy.js";
import { Dialog } from "./Dialog.js";

interface Props {
  progress: PlayerProgressState;
  /** Names İzmir'in Bir Günü among the modes that count, once it is offered. */
  storyMode: boolean;
  onClose: () => void;
}

export function JournalDialog({ progress, storyMode, onClose }: Props) {
  return (
    <Dialog label="Yolculuk Günlüğü" onClose={onClose} panelClassName="modal-panel campaign-modal panel-in">
      <div className="campaign-header">
        <h2>Yolculuk Günlüğü</h2>
        <button type="button" className="btn-tiny" onClick={onClose}>
          Kapat
        </button>
      </div>
      <p className="muted-note journal-scope">
        {storyMode
          ? `Seferberlik, Günün Görevi, Serbest Yolculuk, Kesinti Görevleri ve ${MODE_LABELS.story} sayılır.`
          : "Seferberlik, Günün Görevi, Serbest Yolculuk ve Kesinti Görevleri sayılır."}{" "}
        Tanıtım turu sayılmaz.
      </p>
      <div className="journal-hero-strip">
        <div className="journal-stat">
          <strong>{progress.totalCompletedMissions}</strong>
          <span>Görev bitti</span>
        </div>
        <div className="journal-stat">
          <strong>{progress.visitedStopIds.length}</strong>
          <span>Durak gördün</span>
        </div>
        <div className="journal-stat">
          <strong>{progress.dailyStreak.current}</strong>
          <span>Günlük seri (en iyi {progress.dailyStreak.best})</span>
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
        Damgalar ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
      </h3>
      {/* Achievements as rubber stamps on the journal page: inked when earned, a blank ring when not. */}
      <div className="stamp-grid">
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = progress.unlockedAchievements.includes(ach.id);
          return (
            <div key={ach.id} className={`level-tile journal-stamp ${unlocked ? "is-done" : ""}`}>
              <strong>{ach.title}</strong>
              <span className="muted-note">{ach.description}</span>
              <span className="level-meta">{unlocked ? "Kazanıldı" : "Kilitli"}</span>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}
