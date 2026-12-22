import type { TransitMode } from "../domain.js";
import { FILTER_MODES } from "../ui/copy.js";
import { ModeTag } from "./ModeTag.js";

interface Props {
  visibleModes: ReadonlySet<TransitMode>;
  onToggleMode: (mode: TransitMode) => void;
  muted: boolean;
  onToggleMute: () => void;
}

/** Floating mode filters and the sound toggle, shown over the map during play. */
export function MapFilters({ visibleModes, onToggleMode, muted, onToggleMute }: Props) {
  return (
    <div className="map-filters" role="group" aria-label="Ulaşım türü filtreleri">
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
      <button type="button" className="filter-btn" onClick={onToggleMute}>
        {muted ? "Ses Kapalı" : "Ses Açık"}
      </button>
    </div>
  );
}
