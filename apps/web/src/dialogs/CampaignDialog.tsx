import { useState } from "react";
import { isCampaignLevelUnlocked, type CampaignChapterId, type CampaignLevel, type PlayerProgressState } from "../domain.js";
import type { World } from "../game/world.js";
import { DIFFICULTY_TR } from "../ui/copy.js";
import { Dialog } from "./Dialog.js";

interface Props {
  world: World;
  progress: PlayerProgressState;
  onStartLevel: (level: CampaignLevel) => void;
  onClose: () => void;
}

export function CampaignDialog({ world, progress, onStartLevel, onClose }: Props) {
  const [activeChapterId, setActiveChapterId] = useState<CampaignChapterId>("konak");
  const chapter = world.chapters.find((ch) => ch.id === activeChapterId);
  return (
    <Dialog label="Seferberlik" onClose={onClose} panelClassName="modal-panel campaign-modal">
      <div className="campaign-header">
        <h2>Seferberlik — 5 Bölüm</h2>
        <button type="button" className="btn-tiny" onClick={onClose}>
          Kapat
        </button>
      </div>
      <div className="chapter-tabs" role="tablist">
        {world.chapters.map((ch) => {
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
      {chapter && (
        <div key={chapter.id} className="chapter-body">
          <p className="muted-note">{chapter.description}</p>
          <div className="level-grid">
            {chapter.levels.map((lvl) => {
              const unlocked = isCampaignLevelUnlocked(progress, world.levelIds, lvl.id);
              const rec = progress.campaignLevels[lvl.id];
              return (
                <button
                  key={lvl.id}
                  type="button"
                  className={`level-tile ${rec?.completed ? "is-done" : ""}`}
                  disabled={!unlocked}
                  onClick={() => onStartLevel(lvl)}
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
      )}
    </Dialog>
  );
}
