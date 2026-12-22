import { useEffect, useRef } from "react";

/**
 * Moves focus to the current view's `[data-view-focus]` heading whenever
 * `viewKey` changes and focus was lost (the clicked button left the DOM).
 * Focus the player placed elsewhere is never taken. Skips the first render,
 * so loading the page does not move focus.
 */
export function useViewFocus(viewKey: string) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return;
    document.querySelector<HTMLElement>("[data-view-focus]")?.focus({ preventScroll: true });
  }, [viewKey]);
}
