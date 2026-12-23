import type { GraphEdge, TransitMode, TransportGraph } from "../domain.js";

/**
 * Pure GeoJSON builders for the map sources. No MapLibre, no DOM: the same
 * inputs always give the same features, so they are unit-tested directly.
 */

type Position = [number, number];

export interface Feature<G, P> {
  type: "Feature";
  properties: P;
  geometry: G;
}
export interface FeatureCollection<G, P> {
  type: "FeatureCollection";
  features: Feature<G, P>[];
}
export interface LineString {
  type: "LineString";
  coordinates: Position[];
}
export interface Point {
  type: "Point";
  coordinates: Position;
}

export type ScreenMode = "home" | "briefing" | "planning" | "results";
export type StopRole = "current" | "start" | "destination" | "visit" | "next" | "visited" | "interchange" | "regular";

export interface EdgeProps {
  id: string;
  kind?: GraphEdge["kind"];
  mode?: TransitMode | "transfer";
}
export interface StopProps {
  id: string;
  name: string;
  role: StopRole;
}

export function collection<G, P>(features: Feature<G, P>[]): FeatureCollection<G, P> {
  return { type: "FeatureCollection", features };
}

/** A ride's target stop: where the player lands after choosing it. */
export function rideEnd(ride: readonly GraphEdge[]): string {
  return ride[ride.length - 1]!.to;
}

function edgeLine(graph: TransportGraph, edge: GraphEdge, props: EdgeProps): Feature<LineString, EdgeProps> | null {
  const from = graph.nodes.get(edge.from);
  const to = graph.nodes.get(edge.to);
  if (!from || !to) return null;
  return {
    type: "Feature",
    properties: props,
    geometry: {
      type: "LineString",
      coordinates: [
        [from.stop.lon, from.stop.lat],
        [to.stop.lon, to.stop.lat],
      ],
    },
  };
}

/** Ground distance between two stops in metres, flat-earth: transfers are a few hundred metres. */
function stopDistance(graph: TransportGraph, a: string, b: string): number {
  const p = graph.nodes.get(a)!.stop;
  const q = graph.nodes.get(b)!.stop;
  const kx = 111_320 * Math.cos((((p.lat + q.lat) / 2) * Math.PI) / 180);
  return Math.hypot((p.lat - q.lat) * 110_540, (p.lon - q.lon) * kx);
}

/**
 * The walking transfers drawn as interchange plates: one link per stop pair, only the shortest
 * links that still join every stop of a hub (a minimum spanning tree), so a hub of three or four
 * stops reads as one bar instead of a ring of crossing links. Ties break on edge id.
 */
export function hubLinks(graph: TransportGraph, transfers: readonly GraphEdge[]): GraphEdge[] {
  const byPair = new Map<string, GraphEdge>();
  for (const edge of transfers) {
    const key = edge.from < edge.to ? `${edge.from}|${edge.to}` : `${edge.to}|${edge.from}`;
    const seen = byPair.get(key);
    if (!seen || edge.id < seen.id) byPair.set(key, edge);
  }
  const ranked = [...byPair.values()]
    .map((edge) => ({ edge, length: stopDistance(graph, edge.from, edge.to) }))
    .sort((a, b) => a.length - b.length || (a.edge.id < b.edge.id ? -1 : 1));
  const parent = new Map<string, string>();
  const root = (id: string): string => {
    let r = id;
    while (parent.has(r)) r = parent.get(r)!;
    return r;
  };
  const links: GraphEdge[] = [];
  for (const { edge } of ranked) {
    const a = root(edge.from);
    const b = root(edge.to);
    if (a === b) continue;
    parent.set(a, b);
    links.push(edge);
  }
  return links;
}

/**
 * The network layer. A hidden mode drops its route edges, except those on the
 * player's route or among the next choices: filters never hide the way forward.
 * Walking transfers become interchange plates (see hubLinks) between stops whose
 * modes are visible, or that the route or the next choices use.
 */
export function networkFeatures(
  graph: TransportGraph,
  visibleModes: ReadonlySet<TransitMode>,
  keepEdgeIds: ReadonlySet<string>,
): FeatureCollection<LineString, EdgeProps> {
  const features: Feature<LineString, EdgeProps>[] = [];
  const shownStop = (id: string) => {
    const node = graph.nodes.get(id);
    return node !== undefined && visibleModes.has(node.stop.mode);
  };
  const transfers: GraphEdge[] = [];
  for (const edge of graph.edges) {
    if (edge.kind === "transfer") {
      if (keepEdgeIds.has(edge.id) || (shownStop(edge.from) && shownStop(edge.to))) transfers.push(edge);
      continue;
    }
    if (!visibleModes.has(edge.mode) && !keepEdgeIds.has(edge.id)) continue;
    const f = edgeLine(graph, edge, { id: edge.id, kind: edge.kind, mode: edge.mode });
    if (f) features.push(f);
  }
  // A transfer on the route or among the choices is drawn even where the tree skips it.
  const links = hubLinks(graph, transfers);
  const linked = new Set(links.map((e) => e.id));
  for (const edge of transfers) if (keepEdgeIds.has(edge.id) && !linked.has(edge.id)) links.push(edge);
  for (const edge of links) {
    const f = edgeLine(graph, edge, { id: edge.id, kind: edge.kind, mode: "transfer" });
    if (f) features.push(f);
  }
  return collection(features);
}

/** A list of edges (the player's route, the reference route) as line features, in order. */
export function routeFeatures(
  graph: TransportGraph,
  edgeById: ReadonlyMap<string, GraphEdge>,
  edgeIds: readonly string[],
): FeatureCollection<LineString, EdgeProps> {
  const features: Feature<LineString, EdgeProps>[] = [];
  for (const id of edgeIds) {
    const edge = edgeById.get(id);
    const f = edge ? edgeLine(graph, edge, { id }) : null;
    if (f) features.push(f);
  }
  return collection(features);
}

/** Every stop touched by the given edges (both ends). */
export function visitedStopIds(edgeById: ReadonlyMap<string, GraphEdge>, edgeIds: readonly string[]): Set<string> {
  const visited = new Set<string>();
  for (const id of edgeIds) {
    const edge = edgeById.get(id);
    if (!edge) continue;
    visited.add(edge.from);
    visited.add(edge.to);
  }
  return visited;
}

/** Stops with a verified walking transfer: drawn with the interchange halo. */
export function interchangeStopIds(graph: TransportGraph): Set<string> {
  return new Set(graph.edges.filter((e) => e.kind === "transfer").flatMap((e) => [e.from, e.to]));
}

export interface StopContext {
  screen: ScreenMode;
  startStopId: string;
  destinationStopId: string;
  visitStopId?: string | null;
  currentStopId: string;
  visited: ReadonlySet<string>;
  nextStopIds: ReadonlySet<string>;
  interchanges: ReadonlySet<string>;
  visibleModes: ReadonlySet<TransitMode>;
}

export function stopRole(id: string, ctx: StopContext): StopRole {
  if (ctx.screen === "home") return ctx.interchanges.has(id) ? "interchange" : "regular";
  if (id === ctx.destinationStopId) return "destination";
  if (id === ctx.currentStopId) return "current";
  if (id === ctx.startStopId) return "start";
  if (id === ctx.visitStopId) return "visit";
  if (ctx.screen === "planning" && ctx.nextStopIds.has(id)) return "next";
  if (ctx.visited.has(id)) return "visited";
  if (ctx.interchanges.has(id)) return "interchange";
  return "regular";
}

/** Stops on visible modes, plus every stop the task needs whatever the filters say. */
export function stopFeatures(graph: TransportGraph, ctx: StopContext): FeatureCollection<Point, StopProps> {
  const features: Feature<Point, StopProps>[] = [];
  for (const node of graph.nodes.values()) {
    const shown =
      ctx.visibleModes.has(node.stop.mode) ||
      node.id === ctx.startStopId ||
      node.id === ctx.destinationStopId ||
      node.id === ctx.visitStopId ||
      node.id === ctx.currentStopId ||
      ctx.visited.has(node.id) ||
      ctx.nextStopIds.has(node.id);
    if (!shown) continue;
    features.push({
      type: "Feature",
      properties: { id: node.id, name: node.stop.name, role: stopRole(node.id, ctx) },
      geometry: { type: "Point", coordinates: [node.stop.lon, node.stop.lat] },
    });
  }
  return collection(features);
}

/** The single hovered stop, drawn as a ring; empty when nothing is hovered. */
export function hoverFeatures(graph: TransportGraph, stopId: string | null): FeatureCollection<Point, { id: string }> {
  const node = stopId ? graph.nodes.get(stopId) : undefined;
  if (!node) return collection([]);
  return collection([
    { type: "Feature", properties: { id: node.id }, geometry: { type: "Point", coordinates: [node.stop.lon, node.stop.lat] } },
  ]);
}

/** One HTML stop label. `key` changes whenever anything visible about the label changes. */
export interface LabelSpec {
  key: string;
  stopId: string;
  /** Lower places first when labels compete for space: destination, numbered options, current/start, hover. */
  priority: number;
  lngLat: Position;
  className: string;
  /** 1–9 keyboard number shown as a badge, when the stop is a next choice. */
  num?: number;
  name: string;
}

export interface LabelContext {
  screen: ScreenMode;
  startStopId: string;
  destinationStopId: string;
  visitStopId?: string | null;
  currentStopId: string;
  nextRides: readonly (readonly GraphEdge[])[];
  hoveredStopId: string | null;
}

/** Labels for start, destination, current, hovered and numbered next stops. None on the home screen. */
export function labelSpecs(graph: TransportGraph, ctx: LabelContext): LabelSpec[] {
  if (ctx.screen === "home") return [];
  const nextIndexByStop = new Map<string, number>();
  ctx.nextRides.forEach((ride, idx) => {
    const end = rideEnd(ride);
    if (!nextIndexByStop.has(end)) nextIndexByStop.set(end, idx + 1);
  });
  const specs: LabelSpec[] = [];
  for (const node of graph.nodes.values()) {
    const isStart = node.id === ctx.startStopId;
    const isDest = node.id === ctx.destinationStopId;
    const isVisit = node.id === ctx.visitStopId;
    const isCurrent = node.id === ctx.currentStopId;
    const nextNum = ctx.screen === "planning" ? nextIndexByStop.get(node.id) : undefined;
    const isHovered = node.id === ctx.hoveredStopId;
    if (!isStart && !isDest && !isVisit && !isCurrent && nextNum === undefined && !isHovered) continue;
    const className = `map-stop-label ${isDest ? "is-dest" : ""} ${isVisit ? "is-visit" : ""} ${isStart || isCurrent ? "is-key" : ""} ${nextNum !== undefined ? "is-next" : ""}`;
    const num = nextNum !== undefined && nextNum <= 9 ? nextNum : undefined;
    specs.push({
      key: `${node.id}|${className}|${num ?? ""}`,
      stopId: node.id,
      priority: isDest || isVisit ? 0 : nextNum !== undefined ? nextNum : isStart || isCurrent ? 10 : 20,
      lngLat: [node.stop.lon, node.stop.lat],
      className,
      num,
      name: node.stop.name,
    });
  }
  return specs;
}
