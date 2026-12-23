/**
 * A tiny, trusted SVG element tree. The portrait is built as plain data from local code only and
 * handed to React element by element: no markup strings, no innerHTML, no external references.
 * Attribute names are React's (camelCase), since React is the only consumer.
 */
export type SvgTag = "svg" | "g" | "path" | "ellipse" | "circle" | "rect";

export interface SvgNode {
  tag: SvgTag;
  attrs: Record<string, string | number>;
  children?: SvgNode[];
}

export const SVG_TAGS: ReadonlySet<SvgTag> = new Set(["svg", "g", "path", "ellipse", "circle", "rect"]);

/** Attributes a portrait may use. Anything else (href, style, on*) is a bug and fails the tests. */
export const SVG_ATTRS: ReadonlySet<string> = new Set([
  "viewBox", "width", "height", "x", "y", "rx", "ry", "cx", "cy", "r", "d",
  "fill", "fillOpacity", "stroke", "strokeWidth", "strokeLinecap", "strokeLinejoin", "opacity",
  "transform", "focusable", "aria-hidden", "data-part",
]);

export const el = (tag: SvgTag, attrs: SvgNode["attrs"], children?: SvgNode[]): SvgNode =>
  children ? { tag, attrs, children } : { tag, attrs };

/** Mixes a #rrggbb colour towards black (amount < 0) or white (amount > 0), amount in [-1, 1]. */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const target = amount < 0 ? 0 : 255;
  const t = Math.min(1, Math.abs(amount));
  const ch = (v: number) => Math.round(v + (target - v) * t);
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/** Mixes two #rrggbb colours; t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

/** Rounds coordinates in path data so output is stable and compact. */
export const n = (v: number) => Math.round(v * 10) / 10;
