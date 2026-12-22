import type { LabelSpec } from "./geojson.js";

export type Side = "top" | "bottom" | "right" | "left";

/** Where a label goes: a side of its stop, slid sideways by `dx` px (above/below only). */
export interface Placement {
  side: Side;
  dx: number;
}

export interface LabelHandle {
  remove(): void;
  /** Moves the label to the top of the stack, keeping its DOM node. */
  raise(): void;
  /** Rendered size in CSS px. */
  size(): { width: number; height: number };
  /** Puts the label on one side of its stop, slid sideways by `dx` px. */
  place(placement: Placement): void;
}

interface Entry {
  spec: LabelSpec;
  handle: LabelHandle;
}

/**
 * Keeps one marker per label spec. `sync` removes labels that are gone and
 * creates only new ones: unchanged labels keep their DOM node, so a move or a
 * hover touches a few markers instead of rebuilding all of them. Labels are
 * then stacked in spec order, so overlapping labels always overlap the same way.
 */
export class LabelLayer {
  private readonly live = new Map<string, Entry>();

  constructor(private readonly create: (spec: LabelSpec) => LabelHandle) {}

  sync(specs: readonly LabelSpec[]): void {
    const wanted = new Set(specs.map((s) => s.key));
    for (const [key, entry] of this.live) {
      if (!wanted.has(key)) {
        entry.handle.remove();
        this.live.delete(key);
      }
    }
    for (const spec of specs) {
      if (!this.live.has(spec.key)) this.live.set(spec.key, { spec, handle: this.create(spec) });
    }
    for (const spec of specs) this.live.get(spec.key)!.handle.raise();
  }

  entries(): readonly Entry[] {
    return [...this.live.values()];
  }

  get size(): number {
    return this.live.size;
  }

  clear(): void {
    for (const { handle } of this.live.values()) handle.remove();
    this.live.clear();
  }
}

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PlacementItem {
  key: string;
  /** Stop position in map-container pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
}

const SIDES: readonly Side[] = ["top", "bottom", "right", "left"];

export function labelRect(item: PlacementItem, side: Side, gap: number, dx = 0): Rect {
  const { x, y, width: w, height: h } = item;
  const [left, top] =
    side === "top"
      ? [x - w / 2 + dx, y - gap - h]
      : side === "bottom"
        ? [x - w / 2 + dx, y + gap]
        : side === "right"
          ? [x + gap, y - h / 2]
          : [x - gap - w, y - h / 2];
  return { left, top, right: left + w, bottom: top + h };
}

/** How much worse covering an overlay is than covering another label, per pixel. */
const OVERLAY_WEIGHT = 1000;

const overlapArea = (a: Rect, b: Rect) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Greedy label placement (F07). Items are placed in priority order; each takes
 * the first side (above, below, right, left of its stop) that stays inside the
 * map and clear of earlier labels and of the overlays. A label above or below
 * its stop slides sideways to stay inside the map near an edge, as long as it
 * still spans the stop. When every side collides it takes the side inside the
 * map that overlaps least, where covering an overlay (a button the player taps)
 * counts far more than covering another label.
 */
export function placeLabels(
  items: readonly PlacementItem[],
  bounds: { width: number; height: number },
  obstacles: readonly Rect[],
  gap: number,
): Map<string, Placement> {
  const placed: Rect[] = [];
  const result = new Map<string, Placement>();
  const inside = (r: Rect) => r.left >= 0 && r.top >= 0 && r.right <= bounds.width && r.bottom <= bounds.height;
  const cost = (r: Rect) =>
    obstacles.reduce((sum, o) => sum + OVERLAY_WEIGHT * overlapArea(r, o), 0) +
    placed.reduce((sum, p) => sum + overlapArea(r, p), 0);
  for (const item of items) {
    const slide = (side: Side) => {
      if (side === "left" || side === "right") return 0;
      const left = item.x - item.width / 2;
      const shift = left < 0 ? -left : Math.min(0, bounds.width - (left + item.width));
      // Never slide so far that the label no longer covers its stop.
      return Math.max(-item.width / 2 + 4, Math.min(item.width / 2 - 4, shift));
    };
    const options = SIDES.map((side) => {
      const dx = slide(side);
      return { side, dx, rect: labelRect(item, side, gap, dx) };
    });
    const fits = options.filter(({ rect }) => inside(rect));
    const pick =
      fits.find(({ rect }) => cost(rect) === 0) ??
      (fits.length > 0 ? fits : options).reduce((best, o) => (cost(o.rect) < cost(best.rect) ? o : best));
    result.set(item.key, { side: pick.side, dx: pick.dx });
    placed.push(pick.rect);
  }
  return result;
}
