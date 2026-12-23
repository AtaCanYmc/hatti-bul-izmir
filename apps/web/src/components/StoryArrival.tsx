import { storyOutcome, writeOutcome, type ScoreResult, type StoryJourney } from "../domain.js";
import { arrivalStamp, passRides } from "../game/story.js";
import type { World } from "../game/world.js";
import { PassRides, PassStop, StoryPass } from "./StoryPass.js";

interface Props {
  world: World;
  journey: StoryJourney;
  plain: boolean;
  validation: ScoreResult["validation"];
}

/** The pass after the trip: stamped when the route was valid, naming the rule when it was not. */
export function StoryArrival({ world, journey, plain, validation }: Props) {
  const { plan, trip, copy, character } = journey;
  const result = storyOutcome(plan, validation);
  const arrived = result === "arrived";
  const plainText = arrived ? "Vardın." : result === "rule-broken" ? `Kural bozuldu. ${copy.ruleLabel}` : "Rota geçerli değil.";
  const visit = trip.objective.family === "visit-stop" ? trip.objective.stop : null;
  const visited = visit !== null && validation.stopIds.includes(visit.id);
  const rides = passRides(validation.edges, visited ? visit.id : null);
  return (
    <StoryPass
      journey={journey}
      plain={plain}
      tone={arrived ? "arrived" : "failed"}
      bandNote={arrived ? (plain ? "" : copy.timeLabel) : "Rota geçersiz"}
      expression={!arrived ? "concerned" : copy.ruleKind === "hard" ? "relieved" : "positive"}
      heading={false}
      text={plain ? plainText : writeOutcome(plan, character.persona, trip, validation)}
    >
      <ol className="pass-line">
        <PassStop stop={trip.start} kind="start" note="başlangıç" />
        {visit && (
          <PassStop stop={visit} kind="visit" note={visited ? "uğradı" : "uğramadı"}>
            <PassRides world={world} rides={rides.toVisit} />
          </PassStop>
        )}
        <PassStop stop={trip.destination} kind="end" note="varış">
          <PassRides world={world} rides={rides.toEnd} />
        </PassStop>
      </ol>
      {arrived && <p className="pass-stamp">{plain ? "VARDI" : arrivalStamp(journey)}</p>}
    </StoryPass>
  );
}
