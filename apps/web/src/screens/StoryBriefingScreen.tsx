import { PassStop, StoryPass } from "../components/StoryPass.js";
import { TicketPunches } from "../components/TicketPunches.js";
import type { StoryJourney } from "../domain.js";
import type { GameActions } from "../hooks/useGameActions.js";
import { formatMinutes } from "../ui/copy.js";

interface Props {
  journey: StoryJourney;
  /** The same trip and rule without the person (playtest control, D-032). */
  plain: boolean;
  actions: GameActions;
}

/** Briefing for İzmir'in Bir Günü: a person, their trip and the one rule. */
export function StoryBriefingScreen({ journey, plain, actions }: Props) {
  const { trip, copy, puzzle } = journey;
  const { objective } = trip;
  return (
    <div className="panel-body briefing-body">
      <StoryPass
        journey={journey}
        plain={plain}
        tone="brief"
        bandNote={plain ? "" : copy.timeLabel}
        expression="thoughtful"
        heading
        text={plain ? "Hedefe ulaşan bir rota bul." : copy.brief}
      >
        <ol className="pass-line">
          <PassStop stop={trip.start} kind="start" note="başlangıç" />
          {objective.family === "visit-stop" && <PassStop stop={objective.stop} kind="visit" note="uğramak zorunlu" />}
          <PassStop stop={trip.destination} kind="end" note="varış" />
        </ol>
        <div className="pass-foot">
          {/* A stop to visit is already on the line above. */}
          {objective.family !== "visit-stop" && (
            <p className={copy.ruleKind === "hard" ? "pass-rule" : "pass-note"}>
              {objective.family === "transfer-limit" && <TicketPunches used={0} max={objective.maxTransfers} />}
              {copy.ruleLabel}
            </p>
          )}
          <p className="pass-note">Hedef süre {formatMinutes(puzzle.challenge.baseline.totalCost)}</p>
        </div>
      </StoryPass>

      <div className="panel-actions-stack">
        <button type="button" className="btn-ink" onClick={actions.begin}>
          Başla
        </button>
        <button type="button" className="btn-outline" onClick={actions.startStory}>
          {plain ? "Başka görev" : "Başka hikâye"}
        </button>
      </div>
    </div>
  );
}
