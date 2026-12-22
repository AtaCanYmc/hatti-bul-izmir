import { useEffect, useState } from "react";
import { MASTERY_LABELS_TR, type Challenge, type CampaignLevel } from "../domain.js";
import { dailyShareText } from "../ui/share.js";
import type { Screen } from "../game/types.js";
import { stopName, type World } from "../game/world.js";
import type { GameActions } from "../hooks/useGameActions.js";
import { describeRuleErrorTr, formatBreakdownTr, formatMinutes } from "../ui/copy.js";

/** Guard window that swallows the extra clicks of a multi-tap on "Rotayı bitir". */
const RESULTS_LOCK_MS = 350;

interface Props {
  world: World;
  screen: Extract<Screen, { name: "results" }>;
  challenge: Challenge;
  nextLevel: CampaignLevel | undefined;
  actions: GameActions;
}

export function ResultsScreen({ world, screen, challenge, nextLevel, actions }: Props) {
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
    <div className="panel-body">
      <div className="result-header">
        <h2 className="sr-only" tabIndex={-1} data-view-focus>
          Sonuç
        </h2>
        {/* One image to assistive tech: the diamonds plus the verdict, named by the verdict. */}
        <div className="mastery-stamps" role="img" aria-label={verdict}>
          {[1, 2, 3].map((tier) => (
            <span
              key={tier}
              aria-hidden="true"
              className={`mastery-pip ${mastery >= tier ? "is-earned" : ""}`}
              style={{ animationDelay: `${(tier - 1) * 110}ms` }}
            >
              ◆
            </span>
          ))}
          <span className="kicker">{verdict}</span>
        </div>
        <div className="score-big">{score.totalScore}</div>
        <div className="compare-strip">
          <div>
            <span className="kicker">Rotan</span>
            <strong>
              {formatMinutes(score.validation.totalCost)} · {score.validation.transferCount} aktarma
            </strong>
          </div>
          <div>
            <span className="kicker">En iyi rota</span>
            <strong>
              {formatMinutes(challenge.baseline.totalCost)} · {challenge.baseline.transferCount} aktarma
            </strong>
          </div>
        </div>
        {masteryReason && <p className="mastery-reason">{masteryReason}</p>}
        <p className="muted-note">{tradeoffNote}</p>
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
              <span className={`pts ${item.points < 0 ? "status-fail" : "status-ok"}`}>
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
          <button type="button" className="btn-ink chamfer" onClick={() => actions.startLevel(nextLevel)}>
            Sonraki Bölüm: {nextLevel.title}
          </button>
        )}
        <button type="button" className="btn-outline" onClick={actions.replay}>
          Rotayı Tekrar İzle
        </button>
        {task.kind === "intro" && (
          <button type="button" className="btn-ink chamfer" onClick={actions.startDaily}>
            Günün Görevine Geç
          </button>
        )}
        {task.kind === "generated" && (
          <button type="button" className="btn-ink chamfer" onClick={actions.nextTask}>
            Yeni Görev
          </button>
        )}
        <button type="button" className="btn-outline" onClick={actions.goHome}>
          Ana Menü
        </button>
      </fieldset>
    </div>
  );
}
