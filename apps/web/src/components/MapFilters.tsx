import { useState } from "react";
import type { TransitMode } from "../domain.js";
import { FILTER_MODES } from "../ui/copy.js";
import { ModeTag } from "./ModeTag.js";

interface Props {
  visibleModes: ReadonlySet<TransitMode>;
  onToggleMode: (mode: TransitMode) => void;
  muted: boolean;
  onToggleMute: () => void;
}

/**
 * Floating mode filters and the sound toggle, shown over the map during play.
 * On narrow screens the five mode buttons fold behind one "Hatlar" toggle so
 * the legend does not cover the stops (F07); on wide screens they always show.
 */
export function MapFilters({ visibleModes, onToggleMode, muted, onToggleMute }: Props) {
  const [open, setOpen] = useState(false);
  const shown = FILTER_MODES.filter(({ mode }) => visibleModes.has(mode)).length;
  return (
    <div className={`map-filters ${open ? "is-open" : ""}`} role="group" aria-label="Ulaşım türü filtreleri">
      <button
        type="button"
        className="filter-btn filter-toggle"
        aria-expanded={open}
        aria-controls="mode-filter-set"
        onClick={() => setOpen((o) => !o)}
      >
        Hatlar ({shown}/{FILTER_MODES.length})
      </button>
      <div id="mode-filter-set" className="mode-filter-set">
        {FILTER_MODES.map(({ mode, label }) => {
          const active = visibleModes.has(mode);
          return (
            <button
              key={mode}
              type="button"
              className={`filter-btn ${active ? "is-on" : "is-off"}`}
              aria-pressed={active}
              onClick={() => onToggleMode(mode)}
            >
              <ModeTag mode={mode} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="filter-btn" onClick={onToggleMute}>
        {muted ? "Ses Kapalı" : "Ses Açık"}
      </button>
    </div>
  );
}
