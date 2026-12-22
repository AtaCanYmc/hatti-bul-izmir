import type { TransitMode } from "../domain.js";

const LETTER: Record<TransitMode, string> = { metro: "M", rail: "İ", tram: "T", ferry: "V", bus: "O" };

/**
 * A line bullet as on a station sign: a coloured square with the mode letter (round for bus).
 * A walking transfer is the pedestrian pictogram. Decorative: callers give the words.
 */
export function ModeTag({ mode, isTransfer = false }: { mode?: TransitMode; isTransfer?: boolean }) {
  if (isTransfer) {
    return (
      <span className="mode-tag mode-tag-transfer" aria-hidden="true">
        <svg viewBox="0 0 22 26" width="18" height="22">
          <circle cx="12" cy="3.5" r="3" fill="currentColor" />
          <path
            d="M11 8 L7 15 M11 8 L13 16 L9 25 M13 16 L17 24 M10 10 L15 13 M10 10 L5 12"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </span>
    );
  }
  const shown = mode ?? "tram";
  return (
    <span className={`mode-tag mode-tag-${shown}`} aria-hidden="true">
      {LETTER[shown]}
    </span>
  );
}
