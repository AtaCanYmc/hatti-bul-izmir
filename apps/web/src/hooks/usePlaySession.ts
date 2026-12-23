import { useEffect } from "react";
import { restoreSession, toPlaySession, type RestoredSession } from "../game/session.js";
import type { GameState } from "../game/types.js";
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
export function loadPlaySession(world: World, todayKey: string): RestoredSession {
  try {
    const raw = store()?.getItem(KEY);
    return restoreSession(world, raw ? JSON.parse(raw) : null, todayKey);
  } catch {
    return { screen: null, storyLost: false };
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
