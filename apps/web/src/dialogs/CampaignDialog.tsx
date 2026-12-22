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
        <div>
          <h2>Seferberlik</h2>
          <p className="campaign-sub">
            {world.chapters.length} bölüm, {world.levels.length} görev. Her görev bir sonrakinin kapısını açar.
          </p>
        </div>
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
          {/* The chapter as a line strip map: each level a station, finished ones filled in. */}
          <ol className="level-line">
            {chapter.levels.map((lvl) => {
              const unlocked = isCampaignLevelUnlocked(progress, world.levelIds, lvl.id);
              const rec = progress.campaignLevels[lvl.id];
              const state = rec?.completed ? "is-done" : unlocked ? "is-open" : "is-locked";
              return (
                <li key={lvl.id} className={`level-station ${state}`}>
                  <span className="station-dot" aria-hidden="true" />
                  <button type="button" className={`level-tile ${rec?.completed ? "is-done" : ""}`} disabled={!unlocked} onClick={() => onStartLevel(lvl)}>
                    <strong>{lvl.title}</strong>
                    <span className="muted-note">{lvl.subtitle}</span>
                    <span className="level-meta">
                      {rec?.completed && rec.bestMastery === 0 ? (
                        // Completed before its puzzle was replaced (D-020): still unlocks the next level.
                        "Yeni bulmaca"
                      ) : rec?.completed ? (
                        <>
                          <span className="level-pips" aria-hidden="true">
                            {[1, 2, 3].map((t) => (
                              <span key={t} className={t <= rec.bestMastery ? "is-earned" : ""} />
                            ))}
                          </span>
                          <span className="sr-only">Ustalık {rec.bestMastery}/3, </span>
                          {rec.bestScore} puan
                        </>
                      ) : unlocked ? (
                        DIFFICULTY_TR[lvl.difficulty]
                      ) : (
                        "Kilitli"
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </Dialog>
  );
}
