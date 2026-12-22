import type { DifficultyTier, GeneratedPuzzle } from "../domain.js";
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
  actions: GameActions;
}

const DIFFICULTY_CHOICES: readonly (DifficultyTier | undefined)[] = [undefined, "easy", "medium", "hard"];

export function BriefingScreen({ task, puzzle, kicker, startName, destName, closedLabels, actions }: Props) {
  const { challenge } = puzzle;
  const maxTransfers = challenge.constraints.maxTransfers;
  return (
    <div className="panel-body">
      <div className="task-block">
        <span className="kicker">{kicker}</span>
        <h2 className="task-title" tabIndex={-1} data-view-focus>
          {startName} → {destName}
        </h2>
      </div>

      {task.kind === "intro" && (
        <ol className="intro-steps">
          <li>Sarı halkalı durak, şu an bulunduğun yer.</li>
          <li>Bir seçenek, seni hattın bir sonraki kavşağına kadar götürür.</li>
          <li>
            <strong>A</strong> etiketi aktarmadır: aynı istasyonda başka bir hatta geçersin.
          </li>
          <li>
            Hedefe varınca <strong>Rotayı bitir</strong>. Daha az süre ve aktarma, daha çok puan.
          </li>
        </ol>
      )}

      <div className="rule-list">
        <div className="rule-row">
          <span>Başlangıç</span>
          <strong>{startName}</strong>
        </div>
        <div className="rule-row">
          <span>Hedef</span>
          <strong>{destName}</strong>
        </div>
        <div className="rule-row">
          <span>Zorluk</span>
          <strong>{DIFFICULTY_TR[puzzle.difficulty]}</strong>
        </div>
        {/* Daily and campaign tasks are fixed puzzles; difficulty applies only to generated tasks. */}
        {task.kind === "generated" && (
          <div className="rule-row">
            <span>Zorluk seçimi</span>
            <div className="difficulty-pills" role="group" aria-label="Zorluk seçimi">
              {DIFFICULTY_CHOICES.map((tier) => (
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
        {closedLabels.length > 0 && (
          <div className="rule-row">
            <span>Kapalı durak</span>
            <strong>{closedLabels.join(", ")}</strong>
          </div>
        )}
        {puzzle.simulatedDisruption && (
          <p className="muted-note">Kesinti oyun içi bir kurgudur; gerçek sefer durumu değildir.</p>
        )}
        {maxTransfers !== undefined && (
          <div className="rule-row">
            <span>Aktarma sınırı</span>
            <strong>En fazla {maxTransfers}</strong>
          </div>
        )}
        <div className="rule-row">
          <span>Hedef süre</span>
          <strong>{formatMinutes(challenge.baseline.totalCost)}</strong>
        </div>
      </div>
      <p className="muted-note mastery-rule">
        Ustalık (3/3): süre ve aktarmada seni geçen bir rota yoksa. İpucu kullanırsan en fazla 2/3.
      </p>

      <div className="panel-actions-stack">
        <button type="button" className="btn-ink chamfer" onClick={actions.begin}>
          Başla
        </button>
        <button type="button" className="btn-outline" onClick={actions.goHome}>
          Ana Menüye Dön
        </button>
      </div>
    </div>
  );
}
