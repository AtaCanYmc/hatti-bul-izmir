import { ModeTag } from "../components/ModeTag.js";
import { ACHIEVEMENTS, type PlayerProgressState, type TransitMode } from "../domain.js";
import type { GameActions } from "../hooks/useGameActions.js";
import { MODE_LABELS } from "../ui/copy.js";

interface Props {
  inert: boolean;
  progress: PlayerProgressState;
  levelCount: number;
  todayKey: string;
  introDone: boolean;
  /** Shows İzmir'in Bir Günü. */
  storyMode: boolean;
  /** An unfinished story could not be restored. */
  storyLost: boolean;
  muted: boolean;
  onToggleMute: () => void;
  actions: GameActions;
}

const LINES: readonly TransitMode[] = ["metro", "rail", "tram", "ferry", "bus"];

/** Home: the game's name sign over the city map, and the ways to play as a departures board. */
export function HomeScreen({ inert, progress, levelCount, todayKey, introDone, storyMode, storyLost, muted, onToggleMute, actions }: Props) {
  const today = progress.dailyHistory[todayKey];
  const completedLevels = Object.values(progress.campaignLevels).filter((l) => l.completed).length;
  const dayOfMonth = Number(todayKey.slice(8, 10));
  return (
    <aside className="home-gulf-menu panel-in" aria-label="Ana menü" inert={inert}>
      <header className="station-sign home-sign">
        <h1 className="wordmark" tabIndex={-1} data-view-focus>
          Hattı Bul
          <span>İzmir</span>
        </h1>
        <p className="sign-lines" aria-hidden="true">
          {LINES.map((mode) => (
            <ModeTag key={mode} mode={mode} />
          ))}
        </p>
        <p className="wordmark-sub">Körfezin gerçek hatlarıyla rota bulmacası.</p>
      </header>

      {!introDone && (
        <button type="button" className="intro-cta" onClick={actions.startIntro}>
          <span className="menu-title">İlk kez mi oynuyorsun?</span>
          <span className="menu-hint">Kısa bir tanıtım turu: bir metro, bir tramvay, bir aktarma.</span>
        </button>
      )}

      {storyMode && storyLost && (
        <div className="story-lost">
          <p>Yarım kalan hikâyen geri getirilemedi: oyun güncellendi ya da kayıt bozuldu.</p>
          <button type="button" className="btn-tiny" onClick={actions.startStory}>
            Yeni hikâye
          </button>
        </div>
      )}

      <nav className="menu-list" aria-label="Oyun modları">
        <button type="button" className="menu-card" onClick={actions.startDaily}>
          <span className="menu-pict is-today" aria-hidden="true">
            {dayOfMonth}
          </span>
          <span className="menu-card-top">
            <span className="menu-title">Günün Görevi</span>
            <span className="menu-hint">
              {today?.completed ? `Tamamlandı, en iyi puanın ${today.bestScore}` : "Bugün herkes aynı rotayı arıyor"}
            </span>
          </span>
          <span className="menu-pill">{todayKey}</span>
        </button>
        <button type="button" className="menu-card" onClick={actions.openCampaign}>
          <span className="menu-pict" aria-hidden="true">
            {levelCount}
          </span>
          <span className="menu-card-top">
            <span className="menu-title">Seferberlik</span>
            <span className="menu-hint">Konak’tan Körfez’e beş bölüm</span>
          </span>
          <span className="menu-pill">
            {completedLevels}/{levelCount}
          </span>
        </button>
        <button type="button" className="menu-card" onClick={() => actions.startGenerated("free_journey")}>
          <span className="menu-pict" aria-hidden="true">
            ∞
          </span>
          <span className="menu-card-top">
            <span className="menu-title">Serbest Yolculuk</span>
            <span className="menu-hint">Rastgele başlangıç ve hedef, zorluğu sen seç</span>
          </span>
        </button>
        <button type="button" className="menu-card" onClick={() => actions.startGenerated("scenario")}>
          <span className="menu-pict is-closed" aria-hidden="true">
            ×
          </span>
          <span className="menu-card-top">
            <span className="menu-title">Kesinti Görevleri</span>
            <span className="menu-hint">Kapalı durakların çevresinden dolaş (kurgu)</span>
          </span>
        </button>
        {storyMode && (
          <button type="button" className="menu-card" onClick={actions.startStory}>
            <span className="menu-pict" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="7.5" r="4.5" />
                <path d="M3 22c0-6 4-8.5 9-8.5s9 2.5 9 8.5z" />
              </svg>
            </span>
            <span className="menu-card-top">
              <span className="menu-title">{MODE_LABELS.story}</span>
              <span className="menu-hint">Kurgu yolcular, gerçek duraklar</span>
            </span>
            <span className="menu-pill">Beta</span>
          </button>
        )}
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
