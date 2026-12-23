import type { ReactNode } from "react";
import type { StoryJourney, StoryStop } from "../domain.js";
import type { PassRide } from "../game/story.js";
import { lineLabel, type World } from "../game/world.js";
import type { Expression } from "../portrait/buildPortrait.js";
import { Portrait } from "../portrait/Portrait.js";
import { modeLabel } from "../ui/copy.js";
import { ModeTag } from "./ModeTag.js";

interface PassProps {
  journey: StoryJourney;
  tone: "brief" | "arrived" | "failed";
  /** Right end of the band: the time of day, or what went wrong. */
  bandNote: string;
  expression: Expression;
  /** The view's heading while the pass introduces the person; plain text on the result. */
  heading: boolean;
  text: string;
  children: ReactNode;
}

/** The travel pass (D-025): who is travelling and why, then the trip as stops on a line. */
export function StoryPass({ journey, tone, bandNote, expression, heading, text, children }: PassProps) {
  const name = journey.character.persona.displayName;
  return (
    <article className={`story-pass is-${tone}`} aria-label="Yolcu kartı">
      <p className="pass-band">
        <span>Yolcu kartı</span>
        <span>{bandNote}</span>
      </p>
      <div className="pass-id">
        {/* The name is beside it, so the portrait is decorative. */}
        <span className="pass-photo">
          <Portrait appearance={journey.character.appearance} expression={expression} size={88} />
        </span>
        <div>
          {heading ? (
            <h2 className="pass-name" tabIndex={-1} data-view-focus>
              {name}
            </h2>
          ) : (
            <p className="pass-name">{name}</p>
          )}
          <p className="pass-text">{text}</p>
        </div>
      </div>
      {children}
    </article>
  );
}

interface PassStopProps {
  stop: StoryStop;
  kind: "start" | "visit" | "end";
  note: string;
  children?: ReactNode;
}

export function PassStop({ stop, kind, note, children }: PassStopProps) {
  return (
    <li className={`pass-stop is-${kind}`}>
      <strong>{stop.name}</strong>
      <span className="pass-note">
        {modeLabel(stop.mode)}, {note}
      </span>
      {children}
    </li>
  );
}

/** The lines that led to a stop. */
export function PassRides({ world, rides }: { world: World; rides: readonly PassRide[] }) {
  if (rides.length === 0) return null;
  return (
    <span className="pass-rides">
      {rides.map((r, i) => (
        <ModeTag key={`${r.routeId}-${i}`} mode={r.mode} />
      ))}
      <span className="sr-only">Hatlar: {rides.map((r) => `${modeLabel(r.mode)} ${lineLabel(world, r.routeId)}`).join(", ")}</span>
    </span>
  );
}
