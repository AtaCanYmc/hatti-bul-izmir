import { useEffect } from "react";
import { restorePlanning, toPlaySession } from "../game/session.js";
import type { GameState, Screen } from "../game/types.js";
import type { World } from "../game/world.js";

const KEY = "hatti-bul:play-session";

/** sessionStorage, or null where it is blocked (private modes, sandboxed frames). */
function store(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** The route in progress from before a reload, if there is one this tab can trust (F11). */
export function loadPlaySession(world: World, todayKey: string): Extract<Screen, { name: "planning" }> | null {
  try {
    const raw = store()?.getItem(KEY);
    return raw ? restorePlanning(world, JSON.parse(raw), todayKey) : null;
  } catch {
    return null;
  }
}

/**
 * Saves the route in progress for this tab while planning and forgets it on
 * any other screen. sessionStorage: a reload keeps it, a new tab starts fresh,
 * and the saved progress schema is untouched.
 */
export function usePlaySession(screen: GameState["screen"]) {
  const saved = screen.name === "planning" ? JSON.stringify(toPlaySession(screen)) : null;
  useEffect(() => {
    try {
      if (saved) store()?.setItem(KEY, saved);
      else store()?.removeItem(KEY);
    } catch {
      // Quota or blocked storage: the game goes on without resume.
    }
  }, [saved]);
}
