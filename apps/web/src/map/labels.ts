import type { LabelSpec } from "./geojson.js";

export interface LabelHandle {
  remove(): void;
  /** Moves the label to the top of the stack, keeping its DOM node. */
  raise(): void;
}

/**
 * Keeps one marker per label spec. `sync` removes labels that are gone and
 * creates only new ones: unchanged labels keep their DOM node, so a move or a
 * hover touches a few markers instead of rebuilding all of them. Labels are
 * then stacked in spec order, so overlapping labels always overlap the same way.
 */
export class LabelLayer {
  private readonly live = new Map<string, LabelHandle>();

  constructor(private readonly create: (spec: LabelSpec) => LabelHandle) {}

  sync(specs: readonly LabelSpec[]): void {
    const wanted = new Set(specs.map((s) => s.key));
    for (const [key, handle] of this.live) {
      if (!wanted.has(key)) {
        handle.remove();
        this.live.delete(key);
      }
    }
    for (const spec of specs) {
      if (!this.live.has(spec.key)) this.live.set(spec.key, this.create(spec));
    }
    for (const spec of specs) this.live.get(spec.key)!.raise();
  }

  get size(): number {
    return this.live.size;
  }

  clear(): void {
    for (const handle of this.live.values()) handle.remove();
    this.live.clear();
  }
}
