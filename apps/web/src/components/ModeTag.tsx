import type { TransitMode } from "../domain.js";

const LETTER: Record<TransitMode, string> = { metro: "M", rail: "İ", tram: "T", ferry: "V", bus: "O" };

export function ModeTag({ mode, isTransfer = false }: { mode?: TransitMode; isTransfer?: boolean }) {
  if (isTransfer) {
    return (
      <span className="mode-tag mode-tag-transfer" aria-hidden="true">
        A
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
