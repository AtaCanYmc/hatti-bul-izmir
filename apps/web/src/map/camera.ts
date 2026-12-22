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

/** Box around start, destination and every next choice; null if a stop is unknown. */
export function taskBounds(
  graph: TransportGraph,
  startStopId: string,
  destinationStopId: string,
  nextRides: readonly (readonly GraphEdge[])[],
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

/**
 * Camera padding that keeps framed stops clear of the overlays: the 372px play
 * panel on desktop, the wrapped mode filters, zoom control and credits on
 * narrow screens. Clamped to 85% of the canvas so padding never consumes it,
 * which would make MapLibre refuse to fit the bounds.
 */
export function cameraPadding(
  canvas: { width: number; height: number },
  viewportWidth: number,
  filtersBottom: number,
): Padding {
  const raw =
    viewportWidth > 900
      ? { left: 470, right: 96, top: 88, bottom: 72 }
      : { left: 16, right: 48, top: filtersBottom + 12, bottom: 32 };
  const scaleX = Math.min(1, (canvas.width * 0.85) / (raw.left + raw.right));
  const scaleY = Math.min(1, (canvas.height * 0.85) / (raw.top + raw.bottom));
  return {
    left: Math.round(raw.left * scaleX),
    right: Math.round(raw.right * scaleX),
    top: Math.round(raw.top * scaleY),
    bottom: Math.round(raw.bottom * scaleY),
  };
}

/** Bottom edge of an overlay inside `scope`, or 12px when it is absent. */
export function overlayBottom(scope: HTMLElement | null, selector: string): number {
  const el = scope?.querySelector<HTMLElement>(selector);
  return el ? el.offsetTop + el.offsetHeight : 12;
}
