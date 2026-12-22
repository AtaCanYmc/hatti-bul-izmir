import { useRef, useState, type KeyboardEvent } from "react";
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
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // WAI-ARIA tabs: arrows move between chapters (wrapping), Home and End jump to the ends.
  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const count = world.chapters.length;
    const current = world.chapters.findIndex((ch) => ch.id === activeChapterId);
    const target =
      e.key === "ArrowRight"
        ? (current + 1) % count
        : e.key === "ArrowLeft"
          ? (current - 1 + count) % count
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? count - 1
              : -1;
    if (target < 0) return;
    e.preventDefault();
    setActiveChapterId(world.chapters[target]!.id);
    tabRefs.current[target]?.focus();
  };
  return (
    <Dialog label="Seferberlik" onClose={onClose} panelClassName="modal-panel campaign-modal">
      <div className="campaign-header">
        <h2>Seferberlik — 5 Bölüm</h2>
        <button type="button" className="btn-tiny" onClick={onClose}>
          Kapat
        </button>
      </div>
      <div className="chapter-tabs" role="tablist" aria-label="Bölümler" onKeyDown={onTabKey}>
        {world.chapters.map((ch, idx) => {
          const doneCount = ch.levels.filter((l) => progress.campaignLevels[l.id]?.completed).length;
          const selected = activeChapterId === ch.id;
          return (
            <button
              key={ch.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              type="button"
              role="tab"
              id={`chapter-tab-${ch.id}`}
              aria-selected={selected}
              aria-controls="chapter-panel"
              tabIndex={selected ? 0 : -1}
              className={`chapter-stop-btn ${selected ? "is-active-tier" : ""}`}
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
        <div
          key={chapter.id}
          className="chapter-body"
          role="tabpanel"
          id="chapter-panel"
          aria-labelledby={`chapter-tab-${chapter.id}`}
        >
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
                    {rec?.completed && rec.bestMastery === 0 ? (
                      // Completed before its puzzle was replaced (D-020): still unlocks the next level.
                      <>
                        <span aria-hidden="true">◇◇◇ · </span>Yeni bulmaca
                      </>
                    ) : rec?.completed ? (
                      <>
                        <span aria-hidden="true">
                          {"◆".repeat(rec.bestMastery)}
                          {"◇".repeat(3 - rec.bestMastery)}
                        </span>
                        <span className="sr-only">Ustalık {rec.bestMastery}/3</span> · {rec.bestScore}
                      </>
                    ) : unlocked ? (
                      <>
                        <span aria-hidden="true">◇◇◇ · </span>
                        {DIFFICULTY_TR[lvl.difficulty]}
                      </>
                    ) : (
                      "Kilitli"
                    )}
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
