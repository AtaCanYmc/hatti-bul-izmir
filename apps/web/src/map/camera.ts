import type { GraphEdge, TransportGraph } from "../domain.js";
import { rideEnd } from "./geojson.js";

type Position = [number, number];
export type Bounds = [Position, Position];

/** The İzmir Inner Gulf core (Metro, Tramvay, İZBAN core, Vapur), framed on the home screen. */
export const HOME_BOUNDS: Bounds = [
  [27.055, 38.392],
  [27.182, 38.472],
];
export const HOME_MAX_ZOOM = 12.6;
export const TASK_MAX_ZOOM = 13.3;

/** Box around start, destination, a stop to visit and every next choice; null if a stop is unknown. */
export function taskBounds(
  graph: TransportGraph,
  startStopId: string,
  destinationStopId: string,
  nextRides: readonly (readonly GraphEdge[])[],
  visitStopId: string | null = null,
): Bounds | null {
  const start = graph.nodes.get(startStopId);
  const dest = graph.nodes.get(destinationStopId);
  if (!start || !dest) return null;
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  const extend = (lon: number, lat: number) => {
    minLon = Math.min(minLon, lon);
    minLat = Math.min(minLat, lat);
    maxLon = Math.max(maxLon, lon);
    maxLat = Math.max(maxLat, lat);
  };
  extend(start.stop.lon, start.stop.lat);
  extend(dest.stop.lon, dest.stop.lat);
  const visit = visitStopId ? graph.nodes.get(visitStopId) : undefined;
  if (visit) extend(visit.stop.lon, visit.stop.lat);
  for (const ride of nextRides) {
    const node = graph.nodes.get(rideEnd(ride));
    if (node) extend(node.stop.lon, node.stop.lat);
  }
  return [
    [minLon, minLat],
    [maxLon, maxLat],
  ];
}

export interface Padding {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Size of the biggest stop label: labels sit centred above their stop. */
export interface LabelExtent {
  halfWidth: number;
  height: number;
}

/** Gap between a stop and the bottom of its label (the marker offset). */
export const LABEL_GAP = 13;

/**
 * Most side padding reserved for labels. Placement moves a label beside or
 * below its stop when the default spot is off the map, so reserving half of
 * the widest label on both sides would only zoom the map out.
 */
export const LABEL_SIDE_RESERVE = 48;

/** Room for a framed stop's own dot and ring above the credit line. */
export const STOP_CLEARANCE = 18;

/**
 * Camera padding that keeps framed stops and their labels clear of the
 * overlays: the 400px play panel on desktop, the mode filters, zoom control
 * and credits on narrow screens. Labels sit above their stop by default, so
 * the top grows by the label height and each side by up to
 * LABEL_SIDE_RESERVE (F07). On narrow screens the credit line wraps, so the
 * bottom grows with its measured height.
 * Clamped to 85% of the canvas so padding never consumes it, which would make
 * MapLibre refuse to fit the bounds.
 */
export function cameraPadding(
  canvas: { width: number; height: number },
  viewportWidth: number,
  filtersBottom: number,
  labels: LabelExtent = { halfWidth: 0, height: 0 },
  creditsHeight = 0,
): Padding {
  const base =
    viewportWidth > 900
      ? { left: 500, right: 96, top: 88, bottom: 72 }
      : { left: 16, right: 48, top: filtersBottom + 12, bottom: Math.max(32, creditsHeight + STOP_CLEARANCE) };
  const labelTop = labels.height > 0 ? labels.height + LABEL_GAP : 0;
  const side = Math.min(labels.halfWidth, LABEL_SIDE_RESERVE);
  const raw = {
    left: base.left + side,
    right: base.right + side,
    top: base.top + labelTop,
    bottom: base.bottom,
  };
  const scaleX = Math.min(1, (canvas.width * 0.85) / (raw.left + raw.right));
  const scaleY = Math.min(1, (canvas.height * 0.85) / (raw.top + raw.bottom));
  return {
    left: Math.round(raw.left * scaleX),
    right: Math.round(raw.right * scaleX),
    top: Math.round(raw.top * scaleY),
    bottom: Math.round(raw.bottom * scaleY),
  };
}

/** How far an overlay reaches up from the bottom of `scope`, or 0 when it is absent. */
export function overlayHeightFromBottom(scope: HTMLElement | null, selector: string): number {
  const el = scope?.querySelector<HTMLElement>(selector);
  return scope && el ? scope.clientHeight - el.offsetTop : 0;
}

/** Bottom edge of an overlay inside `scope`, or 12px when it is absent. */
export function overlayBottom(scope: HTMLElement | null, selector: string): number {
  const el = scope?.querySelector<HTMLElement>(selector);
  return el ? el.offsetTop + el.offsetHeight : 12;
}
