import type { GeneratedPuzzle } from "../domain.js";
import { TicketPunches } from "../components/TicketPunches.js";
import { difficultyChoices } from "../game/puzzle.js";
import type { Task } from "../game/types.js";
import type { GameActions } from "../hooks/useGameActions.js";
import { DIFFICULTY_TR, formatMinutes } from "../ui/copy.js";

interface Props {
  task: Task;
  puzzle: GeneratedPuzzle;
  kicker: string;
  startName: string;
  destName: string;
  closedLabels: readonly string[];
  requiredLabels: readonly string[];
  actions: GameActions;
}


export function BriefingScreen({ task, puzzle, kicker, startName, destName, closedLabels, requiredLabels, actions }: Props) {
  const { challenge } = puzzle;
  const maxTransfers = challenge.constraints.maxTransfers;
  return (
    <div className="panel-body briefing-body">
      {task.kind === "intro" && (
        <ol className="intro-steps">
          <li>Sarı halkalı durak, şu an bulunduğun yer.</li>
          <li>Mavi duraklar gidebileceğin kavşaklar. Bir seçenek seni hattın bir sonraki kavşağına götürür.</li>
          <li>Yürüyen adam işareti aktarmadır: aynı istasyonda başka bir hatta geçersin.</li>
          <li>
            Hedefe varınca <strong>Rotayı bitir</strong>. Daha az süre ve aktarma, daha çok puan.
          </li>
        </ol>
      )}

      {/* The task as a ticket: the trip on the face, the rules on the back, the stub for scoring. */}
      <article className="ticket brief-ticket" aria-label="Görev bileti">
        <span className="ticket-kind">{kicker}</span>
        <h2 className="task-title" tabIndex={-1} data-view-focus>
          <span>{startName}</span>
          <span className="ticket-arrow" aria-hidden="true">
            →
          </span>
          <span className="sr-only"> hedef </span>
          <span>{destName}</span>
        </h2>

        <div className="rule-list">
          <div className="rule-row">
            <span>Hedef süre</span>
            <strong>{formatMinutes(challenge.baseline.totalCost)}</strong>
          </div>
          <div className="rule-row">
            <span>Aktarma</span>
            {maxTransfers !== undefined ? (
              <strong className="rule-punches">
                <TicketPunches used={0} max={maxTransfers} />
                <span>En fazla {maxTransfers}</span>
              </strong>
            ) : (
              <strong>Sınırsız</strong>
            )}
          </div>
          <div className="rule-row">
            <span>Zorluk</span>
            <strong>{DIFFICULTY_TR[puzzle.difficulty]}</strong>
          </div>
          {requiredLabels.length > 0 && (
            <div className="rule-row is-stop-rule">
              <span>Zorunlu durak</span>
              <strong>{requiredLabels.join(", ")}</strong>
            </div>
          )}
          {closedLabels.length > 0 && (
            <div className="rule-row is-stop-rule">
              <span>Kapalı durak</span>
              <strong>{closedLabels.join(", ")}</strong>
            </div>
          )}
        </div>
        {puzzle.simulatedDisruption && (
          <p className="ticket-note">Kesinti oyun içi bir kurgudur; gerçek sefer durumu değildir.</p>
        )}

        <p className="ticket-stub mastery-rule">
          Ustalık (3/3): süre ve aktarmada seni geçen bir rota yoksa. İpucu kullanırsan en fazla 2/3. Geri almadan
          bitirirsen +20 planlama puanı.
        </p>
      </article>

      {/* Daily and campaign tasks are fixed puzzles; difficulty applies only to generated tasks. */}
      {task.kind === "generated" && (
        <div className="difficulty-row">
          <span id="difficulty-label">Zorluk seçimi</span>
          <div className="difficulty-pills" role="group" aria-label="Zorluk seçimi">
            {difficultyChoices(task.mode).map((tier) => (
              <button
                key={tier ?? "auto"}
                type="button"
                className={`btn-tiny ${task.difficulty === tier ? "is-active-tier" : ""}`}
                aria-pressed={task.difficulty === tier}
                onClick={() => actions.setDifficulty(tier)}
              >
                {tier === undefined ? "Karışık" : DIFFICULTY_TR[tier]}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="panel-actions-stack">
        <button type="button" className="btn-ink" onClick={actions.begin}>
          Başla
        </button>
        <button type="button" className="btn-outline" onClick={actions.goHome}>
          Ana Menüye Dön
        </button>
      </div>
    </div>
  );
}
