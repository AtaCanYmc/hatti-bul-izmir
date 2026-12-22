import { ModeTag } from "../components/ModeTag.js";
import { ACHIEVEMENTS, type PlayerProgressState } from "../domain.js";
import { FILTER_MODES } from "../ui/copy.js";
import { Dialog } from "./Dialog.js";

export function JournalDialog({ progress, onClose }: { progress: PlayerProgressState; onClose: () => void }) {
  return (
    <Dialog label="Yolculuk Günlüğü" onClose={onClose} panelClassName="modal-panel campaign-modal panel-in">
      <div className="campaign-header">
        <div>
          <span className="kicker">İzmir Sefer Defteri</span>
          <h2>Yolculuk Günlüğü</h2>
        </div>
        <button type="button" className="btn-tiny" onClick={onClose}>
          Kapat
        </button>
      </div>
      <p className="muted-note journal-scope">
        Seferberlik, Günün Görevi, Serbest Yolculuk ve Kesinti Görevleri sayılır. Tanıtım turu sayılmaz.
      </p>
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
                <span aria-hidden="true">{unlocked ? "◆ " : "◇ "}</span>
                {ach.title}
              </strong>
              <span className="muted-note">{ach.description}</span>
              <span className="level-meta">{unlocked ? "Kazanıldı" : "Kilitli"}</span>
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}
