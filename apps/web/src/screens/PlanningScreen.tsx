import { useEffect, useRef, useState } from "react";
import { ModeTag } from "../components/ModeTag.js";
import { TicketPunches } from "../components/TicketPunches.js";
import type { TransitMode } from "../domain.js";
import type { RouteView } from "../game/selectors.js";
import type { Attempt } from "../game/types.js";
import type { RuleProgress } from "../game/visit.js";
import { lineLabel, stopName, type World } from "../game/world.js";
import type { GameActions } from "../hooks/useGameActions.js";
import { usePointerCoarse } from "../hooks/usePointerCoarse.js";
import { formatMinutes, modeLabel } from "../ui/copy.js";

interface Props {
  world: World;
  attempt: Attempt;
  route: RouteView;
  startName: string;
  destName: string;
  closedLabels: readonly string[];
  /** Where each required stop stands. A story says it in its own line instead. */
  visits: readonly RuleProgress[];
  /** The story behind the trip and where its rule stands; null in the other modes. No name in the plain condition. */
  story: { name: string | null; progress: RuleProgress } | null;
  tutorialDismissed: boolean;
  hoveredStopId: string | null;
  onHoverStop: (stopId: string | null) => void;
  actions: GameActions;
}

export function PlanningScreen({
  world,
  attempt,
  route,
  startName,
  destName,
  closedLabels,
  visits,
  story,
  tutorialDismissed,
  hoveredStopId,
  onHoverStop,
  actions,
}: Props) {
  const { moves, hintsUsed, hintText, confirmReset } = attempt;
  const { moveOptions, lastRouteId, atDestination, maxTransfers } = route;
  const edgeCount = route.selectedEdgeIds.length;
  const touch = usePointerCoarse();

  // Shakes "Rotayı bitir" when the player tries to finish before the destination.
  const [invalidPulse, setInvalidPulse] = useState(false);
  // On reaching the destination, bring "Rotayı bitir" on screen if the panel was scrolled past it (F19).
  const finishRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (atDestination) finishRef.current?.scrollIntoView({ block: "nearest" });
  }, [atDestination]);
  useEffect(() => {
    if (!invalidPulse) return;
    const timer = window.setTimeout(() => setInvalidPulse(false), 320);
    return () => window.clearTimeout(timer);
  }, [invalidPulse]);

  // Lines that leave from here, in board order, as on the station's name sign.
  const linesHere = [
    ...new Set(
      moveOptions.flatMap((o) => (o.edges[0]!.kind === "route" ? [o.edges[0]!.mode as TransitMode] : [])),
    ),
  ];

  return (
    <div className="panel-body planning-body">
      <section className="station-sign" aria-label="Bulunduğun durak">
        <p className="sign-where">{stopName(world, route.currentStopId)}</p>
        {linesHere.length > 0 && (
          <p className="sign-lines">
            {linesHere.map((mode) => (
              <ModeTag key={mode} mode={mode} />
            ))}
            <span className="sr-only">Buradan: {linesHere.map(modeLabel).join(", ")}</span>
          </p>
        )}
        <p className="sign-goal">
          <span className="goal-mark" aria-hidden="true" />
          <span>Hedef</span>
          <strong>{destName}</strong>
        </p>
      </section>

      <div className="ticket ticket-live">
        <p className="task-inline">
          <strong>{startName}</strong>
          <span aria-hidden="true"> → </span>
          <span className="sr-only"> hedef </span>
          <strong>{destName}</strong>
        </p>
        <div className="ticket-meta">
          <span className="ticket-time">
            <span className="sr-only">Süre: </span>
            {edgeCount === 0 ? "0 dk" : formatMinutes(route.cost)}
          </span>
          <TicketPunches used={route.transfers} max={maxTransfers} />
        </div>
        {story && (
          <p className={`rule-progress story-progress is-${story.progress.tone}`}>
            {story.name && (
              <>
                <strong>{story.name}</strong> ·{" "}
              </>
            )}
            {story.progress.text}
          </p>
        )}
        {!story &&
          visits.map(({ text, tone }) => (
            <p key={text} className={`rule-progress visit-progress is-${tone}`}>
              {text.charAt(0).toLocaleUpperCase("tr") + text.slice(1)}
            </p>
          ))}
        {!story && closedLabels.length > 0 && <p className="ticket-note">Kapalı: {closedLabels.join(", ")}</p>}
        {route.transfersBroken && <p className="rule-error">Aktarma sınırı aşıldı. Son adımı geri al.</p>}
      </div>

      {!tutorialDismissed && edgeCount < 2 && (
        <div className="tutorial-strip">
          <span>
            {edgeCount > 0
              ? "Seçimsiz duraklar tek hamlede geçilir. Yanlış yola girersen Geri al."
              : touch
                ? "Bir seçenek seç: listeden ya da haritadaki mavi durağa dokunarak."
                : "Bir seçenek seç: listeden, haritadaki mavi duraktan ya da 1–9 tuşlarıyla."}
          </span>
          <button type="button" className="btn-tiny" onClick={actions.dismissTutorial}>
            Kapat
          </button>
        </div>
      )}

      <section className="next-stops-section" aria-label="Sıradaki durak">
        <h3 className="section-label" tabIndex={-1} data-view-focus>
          Sıradaki durak
        </h3>
        {moveOptions.length === 0 ? (
          <p className="muted-note">Buradan yeni bir yöne gidilemiyor. Geri al ile bir önceki kavşağa dön.</p>
        ) : (
          <ul className="next-list">
            {moveOptions.map((option, idx) => {
              const edge = option.edges[0]!;
              const rideEnd = option.edges[option.edges.length - 1]!;
              const rideCost = option.edges.reduce((sum, e) => sum + e.cost.value, 0);
              const willTransfer = edge.kind === "route" && lastRouteId !== null && edge.routeId !== lastRouteId;
              return (
                <li key={edge.id}>
                  <button
                    type="button"
                    className={`next-row ${hoveredStopId === rideEnd.to ? "is-hovered" : ""} ${option.closed ? "is-closed" : ""}`}
                    aria-disabled={option.closed || undefined}
                    onMouseEnter={() => onHoverStop(rideEnd.to)}
                    onMouseLeave={() => onHoverStop(null)}
                    onFocus={() => onHoverStop(rideEnd.to)}
                    onBlur={() => onHoverStop(null)}
                    onClick={() => actions.pick(option)}
                  >
                    <ModeTag mode={edge.kind === "route" ? edge.mode : undefined} isTransfer={edge.kind === "transfer"} />
                    {/* The bullet is decorative; screen readers get the mode and line in words first. */}
                    <span className="sr-only">
                      {edge.kind === "route"
                        ? `${modeLabel(edge.mode)}, ${lineLabel(world, edge.routeId)}: `
                        : "Yürüyerek aktarma: "}
                    </span>
                    <span className="next-name">
                      <strong>{stopName(world, rideEnd.to)}</strong>
                      {option.closed ? (
                        <span className="transfer-note is-closed-note">kapalı</span>
                      ) : (
                        ((edge.kind === "transfer" && lastRouteId !== null) || willTransfer) && (
                          <span className="transfer-note">aktarma</span>
                        )
                      )}
                      <small className="ride-count">
                        {edge.kind === "transfer"
                          ? `Yürüyerek, ${modeLabel(world.graph.nodes.get(edge.to)?.stop.mode).toLocaleLowerCase("tr")} durağına`
                          : `${modeLabel(edge.mode)} ${lineLabel(world, edge.routeId).replace("Hat ", "")}, ${option.edges.length} durak`}
                      </small>
                    </span>
                    <span className="next-cost">{edge.kind === "transfer" ? "yürü" : formatMinutes(rideCost)}</span>
                    {!touch && idx < 9 && (
                      <kbd className="key-badge" aria-hidden="true">
                        {idx + 1}
                      </kbd>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* The itinerary so far, as the line strip above a train door. */}
      <section className="route-track-section" aria-label="Rotan">
        <h3 className="section-label">Rotan ({moves.length} adım)</h3>
        <ol className="route-track">
          <li className="route-node is-start">
            <span className="track-dot" />
            <span>{startName}</span>
          </li>
          {moves.map((move, idx) => {
            const first = world.edgeById.get(move[0]!)!;
            const end = world.edgeById.get(move[move.length - 1]!)!;
            const isCurrent = idx === moves.length - 1;
            return (
              <li
                key={`${move[0]}-${idx}`}
                className={`route-node ${first.kind === "transfer" ? "is-transfer" : ""} ${isCurrent ? "is-current" : ""}`}
              >
                <span className="track-dot" />
                <span>
                  {stopName(world, end.to)}
                  {move.length > 1 ? <small className="ride-count">, {move.length} durak</small> : null}{" "}
                  {isCurrent ? <em className="sr-only">(buradasın)</em> : null}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="panel-footer-actions">
        {hintText && <p className="tutorial-strip">{hintText}</p>}
        <div className="action-row">
          <button type="button" className="btn-outline" onClick={actions.undo} disabled={edgeCount === 0}>
            Geri al
          </button>
          <button type="button" className="btn-outline" onClick={actions.reset} disabled={edgeCount === 0}>
            {confirmReset ? "Emin misin?" : "Sıfırla"}
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={hintsUsed >= 3 || atDestination}
            onClick={actions.hint}
          >
            İpucu ({hintsUsed}/3)
          </button>
        </div>
        <button
          ref={finishRef}
          type="button"
          className={`btn-ink ${!atDestination ? "is-disabled-look" : ""} ${invalidPulse ? "is-shake" : ""}`}
          aria-disabled={!atDestination}
          onClick={() => {
            if (!actions.finish()) setInvalidPulse(true);
          }}
        >
          Rotayı bitir
        </button>
        {!atDestination && <p className="submit-hint">Bitirmek için {destName} durağına ulaş.</p>}
      </div>
    </div>
  );
}
