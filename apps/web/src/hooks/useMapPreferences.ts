import { useCallback, useEffect, useState } from "react";
import { soundEngine } from "../audio/soundEngine.js";
import type { Challenge, TransitMode } from "../domain.js";
import type { World } from "../game/world.js";

const DEFAULT_MODES: readonly TransitMode[] = ["metro", "rail", "tram", "ferry"];

/**
 * Visible transport modes and sound. A new task's start and destination are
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

  const toggleMute = useCallback(() => setMuted((prev) => !prev), []);
  useEffect(() => soundEngine.setMuted(muted), [muted]);

  return { visibleModes, toggleMode, muted, toggleMute };
}
