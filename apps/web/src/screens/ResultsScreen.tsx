import { useEffect, useState } from "react";
import { StoryArrival } from "../components/StoryArrival.js";
import { MASTERY_LABELS_TR, type Challenge, type CampaignLevel, type StoryJourney } from "../domain.js";
import { dailyShareText } from "../ui/share.js";
import type { Screen } from "../game/types.js";
import { stopName, type World } from "../game/world.js";
import type { GameActions } from "../hooks/useGameActions.js";
import { describeRuleErrorTr, formatBreakdownTr, formatMinutes } from "../ui/copy.js";

function transferWords(count: number): string {
  return count === 0 ? "aktarmasız" : `${count} aktarma`;
}

/** Guard window that swallows the extra clicks of a multi-tap on "Rotayı bitir". */
const RESULTS_LOCK_MS = 350;

interface Props {
  world: World;
  screen: Extract<Screen, { name: "results" }>;
  challenge: Challenge;
  journey: StoryJourney | null;
  /** The story without its person (playtest control, D-032). */
  plain: boolean;
  nextLevel: CampaignLevel | undefined;
  actions: GameActions;
}

export function ResultsScreen({ world, screen, challenge, journey, plain, nextLevel, actions }: Props) {
  const { task, outcome, shareStatus } = screen;
  const { score, mastery, masteryReason, tradeoffNote } = outcome;
  const isDaily = task.kind === "daily";
  const verdict = score.valid ? MASTERY_LABELS_TR[mastery] : "Geçersiz rota";

  const [locked, setLocked] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setLocked(false), RESULTS_LOCK_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const shareText = task.kind === "daily" ? dailyShareText(task.dateKey, score, mastery) : "";
  const ruleErrors = score.validation.errors.map((e) => describeRuleErrorTr(e, (id) => stopName(world, id))).join(" ");

  return (
    <div className="panel-body results-body">
      <h2 className="sr-only" tabIndex={-1} data-view-focus>
        Sonuç
      </h2>
      {journey ? (
        <StoryArrival world={world} journey={journey} plain={plain} validation={score.validation} />
      ) : (
        <section
          className={`station-sign arrival-sign ${score.valid ? "" : "is-invalid"}`}
          aria-label={score.valid ? "Varış" : "Geçersiz rota"}
        >
          <p className="sign-caption">{score.valid ? "Vardın" : "Rota geçersiz"}</p>
          <p className="sign-where">{stopName(world, challenge.destinationStopId)}</p>
        </section>
      )}

      <div className="ticket result-ticket">
        <div className="score-line">
          <div className="score-big">
            {score.totalScore}
            <span>puan</span>
          </div>
          {/* The punched ticket gets its stamp. One image to assistive tech, named by the verdict. */}
          <div
            className={`mastery-stamps stamp-tier-${score.valid ? mastery : 0}`}
            role="img"
            aria-label={verdict}
          >
            <span className="stamp-pips" aria-hidden="true">
              {[1, 2, 3].map((tier) => (
                <span key={tier} className={`mastery-pip ${mastery >= tier ? "is-earned" : ""}`} />
              ))}
            </span>
            <span className="stamp-word" aria-hidden="true">
              {verdict.replace(/\s*\(\d\/3\)/, "")}
            </span>
          </div>
        </div>
        <div className="compare-strip">
          <div>
            <span className="kicker">Rotan</span>
            <strong>{formatMinutes(score.validation.totalCost)}</strong>
            <span>{transferWords(score.validation.transferCount)}</span>
          </div>
          <div>
            <span className="kicker">En iyi rota</span>
            <strong>{formatMinutes(challenge.baseline.totalCost)}</strong>
            <span>{transferWords(challenge.baseline.transferCount)}</span>
          </div>
        </div>
        {masteryReason && <p className="mastery-reason">{masteryReason}</p>}
        {tradeoffNote && <p className="ticket-note">{tradeoffNote}</p>}
      </div>

      <ul className="breakdown">
        {score.breakdown.map((item, idx) => {
          const tr = formatBreakdownTr(item.code, item.points, item.label, ruleErrors || item.explanation);
          return (
            <li key={item.code} className="breakdown-row reveal-row" style={{ animationDelay: `${idx * 90}ms` }}>
              <div>
                <strong>{tr.label}</strong>
                <div className="muted-note">{tr.explanation}</div>
              </div>
              <span className={`pts ${item.points < 0 ? "status-fail" : ""}`}>
                {item.points >= 0 ? `+${item.points}` : item.points}
              </span>
            </li>
          );
        })}
      </ul>

      <fieldset className="panel-actions-stack" disabled={locked}>
        {isDaily && (
          <pre className="share-preview" aria-label="Paylaşım önizlemesi">
            {shareText}
          </pre>
        )}
        {isDaily && (
          <button type="button" className="btn-outline" onClick={actions.share}>
            {shareStatus === "copied" ? "Sonuç Kopyalandı" : "Sonucu Paylaş"}
          </button>
        )}
        {isDaily && shareStatus === "failed" && (
          <p className="muted-note">Kopyalanamadı. Önizlemedeki metni seçip kendin kopyala.</p>
        )}
        {nextLevel && (
          <button type="button" className="btn-ink" onClick={() => actions.startLevel(nextLevel)}>
            Sonraki Bölüm: {nextLevel.title}
          </button>
        )}
        <button type="button" className="btn-outline" onClick={actions.replay}>
          Rotayı Tekrar İzle
        </button>
        {task.kind === "intro" && (
          <button type="button" className="btn-ink" onClick={actions.startDaily}>
            Günün Görevine Geç
          </button>
        )}
        {task.kind === "generated" && (
          <button type="button" className="btn-ink" onClick={actions.nextTask}>
            Yeni Görev
          </button>
        )}
        {journey && (
          <>
            <button type="button" className="btn-ink" onClick={actions.startStory}>
              {plain ? "Yeni görev" : "Yeni hikâye"}
            </button>
            <button type="button" className="btn-outline" onClick={actions.retryStory}>
              Tekrar oyna
            </button>
          </>
        )}
        <button type="button" className="btn-outline" onClick={actions.goHome}>
          Ana Menü
        </button>
      </fieldset>
    </div>
  );
}
