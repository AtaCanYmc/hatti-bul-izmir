import { ACHIEVEMENTS, type PlayerProgressState } from "../domain.js";
import type { GameActions } from "../hooks/useGameActions.js";

interface Props {
  inert: boolean;
  progress: PlayerProgressState;
  levelCount: number;
  todayKey: string;
  introDone: boolean;
  muted: boolean;
  onToggleMute: () => void;
  actions: GameActions;
}

/** Stacked geometric wordmark and menu directly over the plum gulf. */
export function HomeScreen({ inert, progress, levelCount, todayKey, introDone, muted, onToggleMute, actions }: Props) {
  const today = progress.dailyHistory[todayKey];
  const completedLevels = Object.values(progress.campaignLevels).filter((l) => l.completed).length;
  return (
    <aside className="home-gulf-menu panel-in" aria-label="Ana menü" inert={inert}>
      <div className="wordmark-block">
        <svg className="wordmark-emblem" viewBox="0 0 120 26" width="120" height="26" aria-hidden="true">
          <path d="M4 13 H42 L54 5 H116" fill="none" stroke="#ffc629" strokeWidth="6" strokeLinecap="square" />
          <circle cx="12" cy="13" r="5" fill="#f2f6e9" stroke="#220c29" strokeWidth="2.5" />
          <circle cx="54" cy="5" r="4.5" fill="#ffc629" stroke="#220c29" strokeWidth="2.5" />
          <circle cx="108" cy="5" r="5" fill="#f2f6e9" stroke="#220c29" strokeWidth="2.5" />
        </svg>
        <h1 className="wordmark" tabIndex={-1} data-view-focus>
          HATTI BUL
          <span>İZMİR</span>
        </h1>
        <p className="wordmark-sub">Körfez çevresinde gerçek hatlar, aktarmalar ve rota bulmacaları.</p>
      </div>

      {!introDone && (
        <button type="button" className="btn-ink chamfer intro-cta" onClick={actions.startIntro}>
          <span className="menu-title">İlk kez mi oynuyorsun?</span>
          <span className="menu-hint">Kısa tanıtım turu: körfez kıyısında bir metro, bir tramvay.</span>
        </button>
      )}

      <nav className="menu-list">
        <button type="button" className="btn-primary chamfer menu-card" onClick={actions.openCampaign}>
          <span className="menu-card-top">
            <span className="menu-num">01</span>
            <span className="menu-title">Seferberlik</span>
            <span className="menu-pill">
              {completedLevels}/{levelCount}
            </span>
          </span>
          <span className="menu-hint">5 İzmir bölgesi · 30 aşamalı görev</span>
        </button>
        <button type="button" className="btn-gulf chamfer menu-card" onClick={actions.startDaily}>
          <span className="menu-card-top">
            <span className="menu-num">02</span>
            <span className="menu-title">Günün Görevi</span>
            <span className="menu-pill">{todayKey}</span>
          </span>
          <span className="menu-hint">
            {today?.completed ? `Tamamlandı · En iyi: ${today.bestScore}` : "Herkese aynı rota, her gün yeni"}
          </span>
        </button>
        <button type="button" className="btn-gulf chamfer menu-card" onClick={() => actions.startGenerated("free_journey")}>
          <span className="menu-card-top">
            <span className="menu-num">03</span>
            <span className="menu-title">Serbest Yolculuk</span>
          </span>
          <span className="menu-hint">Sınırsız görev, zorluğu sen seç</span>
        </button>
        <button type="button" className="btn-gulf chamfer menu-card" onClick={() => actions.startGenerated("scenario")}>
          <span className="menu-card-top">
            <span className="menu-num">04</span>
            <span className="menu-title">Kesinti Görevleri</span>
          </span>
          <span className="menu-hint">Kapalı durakların etrafından dolaş (kurgu)</span>
        </button>
      </nav>

      <div className="menu-footer">
        <button type="button" className="btn-link-gulf" onClick={() => actions.openOverlay("journal")}>
          Yolculuk Günlüğü ({progress.unlockedAchievements.length}/{ACHIEVEMENTS.length})
        </button>
        {introDone && (
          <button type="button" className="btn-link-gulf" onClick={actions.startIntro}>
            Tanıtım turu
          </button>
        )}
        <button type="button" className="btn-link-gulf" onClick={() => actions.openOverlay("about")}>
          Hakkında ve Veri
        </button>
        <button type="button" className="btn-link-gulf" onClick={onToggleMute}>
          {muted ? "Ses: Kapalı" : "Ses: Açık"}
        </button>
      </div>
    </aside>
  );
}
