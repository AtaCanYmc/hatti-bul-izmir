import { useCallback, useEffect, useRef, useState } from "react";
import { soundEngine } from "../audio/soundEngine.js";
import type { Challenge, TransitMode } from "../domain.js";
import type { World } from "../game/world.js";

const DEFAULT_MODES: readonly TransitMode[] = ["metro", "rail", "tram", "ferry"];

/**
 * Visible transport modes and sound (effects and the soundtrack share one toggle). A new task's start and destination are
 * always shown (e.g. a bus-only destination); the player may hide them again.
 */
export function useMapPreferences(world: World, challenge: Challenge | null) {
  const [visibleModes, setVisibleModes] = useState<ReadonlySet<TransitMode>>(() => new Set(DEFAULT_MODES));
  const [revealedFor, setRevealedFor] = useState<Challenge | null>(null);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  // Adjusting state while rendering when the task changes (no effect, no extra frame).
  if (challenge !== revealedFor) {
    setRevealedFor(challenge);
    if (challenge) {
      const needed = [challenge.startStopId, challenge.destinationStopId]
        .map((id) => world.graph.nodes.get(id)?.stop.mode)
        .filter((m): m is TransitMode => m !== undefined && !visibleModes.has(m));
      if (needed.length > 0) setVisibleModes(new Set([...visibleModes, ...needed]));
    }
  }

  const toggleMode = useCallback((mode: TransitMode) => {
    setVisibleModes((prev) => {
      const next = new Set(prev);
      if (next.has(mode)) next.delete(mode);
      else next.add(mode);
      return next;
    });
  }, []);

  // The engine learns the new state at once, before the window click listener below runs,
  // so muting with the very first click downloads no music.
  const toggleMute = useCallback(() => {
    const next = !soundEngine.isMuted();
    soundEngine.setMuted(next);
    setMuted(next);
  }, []);
  // Browsers allow audio only after a gesture: the soundtrack starts on the first click or key,
  // after the game has handled it.
  const gestured = useRef(false);
  useEffect(() => {
    soundEngine.setMuted(muted);
    if (!muted && gestured.current) soundEngine.startMusic(import.meta.env.BASE_URL);
  }, [muted]);
  useEffect(() => {
    const start = () => {
      gestured.current = true;
      if (!soundEngine.isMuted()) soundEngine.startMusic(import.meta.env.BASE_URL);
    };
    const visibility = () => soundEngine.setPageVisible(document.visibilityState === "visible");
    window.addEventListener("click", start);
    window.addEventListener("keydown", start);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("click", start);
      window.removeEventListener("keydown", start);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return { visibleModes, toggleMode, muted, toggleMute };
}
