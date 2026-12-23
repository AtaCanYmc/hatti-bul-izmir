import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef } from "react";
import type { GraphEdge, TransitMode, TransportGraph } from "../domain.js";
import {
  cameraPadding,
  HOME_BOUNDS,
  HOME_MAX_ZOOM,
  LABEL_GAP,
  overlayBottom,
  overlayHeightFromBottom,
  TASK_MAX_ZOOM,
  taskBounds,
  type LabelExtent,
} from "./camera.js";
import {
  hoverFeatures,
  interchangeStopIds,
  labelSpecs,
  networkFeatures,
  rideEnd,
  routeFeatures,
  stopFeatures,
  visitedStopIds,
  type ScreenMode,
} from "./geojson.js";
import { LabelLayer, placeLabels, type Side } from "./labels.js";
import { SOURCES } from "./style.js";
import { decorative, useMapLifecycle } from "./useMapLifecycle.js";

interface TransitMapProps {
  graph: TransportGraph;
  screen: ScreenMode;
  startStopId: string;
  destinationStopId: string;
  /** A stop the task requires, until the route has been there. */
  visitStopId: string | null;
  currentStopId: string;
  selectedEdgeIds: readonly string[];
  baselineEdgeIds: readonly string[];
  /** Choices at the current stop: each is the chosen edge plus its forced ride; the ride end is the target. */
  nextRides: readonly (readonly GraphEdge[])[];
  hoveredStopId: string | null;
  visibleModes: ReadonlySet<TransitMode>;
  onHoverStop: (stopId: string | null) => void;
  onSelectEdge: (edgeId: string) => void;
}

/** Marker offsets (anchor "bottom") that put a label of size w×h on each side of its stop. */
const SIDE_OFFSET: Record<Side, (w: number, h: number, dx: number) => [number, number]> = {
  top: (_w, _h, dx) => [dx, -LABEL_GAP],
  bottom: (_w, h, dx) => [dx, LABEL_GAP + h],
  right: (w, h) => [LABEL_GAP + w / 2, h / 2],
  left: (w, h) => [-(LABEL_GAP + w / 2), h / 2],
};

/** Places every label clear of the others and of the map overlays, in priority order. */
function layoutLabels(map: maplibregl.Map, layer: LabelLayer): void {
  const container = map.getContainer();
  const origin = container.getBoundingClientRect();
  const obstacles = [...(container.parentElement?.querySelectorAll<HTMLElement>(OVERLAYS) ?? [])].map((el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top };
  });
  const entries = [...layer.entries()].sort((a, b) => a.spec.priority - b.spec.priority);
  const items = entries.map(({ spec, handle }) => {
    const p = map.project(spec.lngLat);
    return { key: spec.key, x: p.x, y: p.y, ...handle.size() };
  });
  const sides = placeLabels(items, { width: container.clientWidth, height: container.clientHeight }, obstacles, LABEL_GAP);
  for (const { spec, handle } of entries) handle.place(sides.get(spec.key) ?? { side: "top", dx: 0 });
  // The most important label ends on top wherever labels still touch.
  for (const { handle } of [...entries].reverse()) handle.raise();
}

/** Controls drawn over the map that labels must not hide under: the legend's buttons, not its wider box. */
const OVERLAYS = ".map-filters button, .maplibregl-ctrl-group, .map-credits";

/** The widest and tallest stop label on the map right now (labels are synced before framing). */
function labelExtent(container: HTMLElement): LabelExtent {
  let halfWidth = 0;
  let height = 0;
  for (const el of container.querySelectorAll<HTMLElement>(".map-stop-label")) {
    halfWidth = Math.max(halfWidth, el.offsetWidth / 2);
    height = Math.max(height, el.offsetHeight);
  }
  return { halfWidth, height };
}

function setData(map: maplibregl.Map, sourceId: string, data: object): void {
  (map.getSource(sourceId) as maplibregl.GeoJSONSource | undefined)?.setData(
    data as Parameters<maplibregl.GeoJSONSource["setData"]>[0],
  );
}

/**
 * The KÖRFEZ board. Each source has its own effect keyed on content, so a
 * hover updates the hover ring and one label, and a move leaves the network
 * untouched unless the filters change what it shows.
 */
export function TransitMap({
  graph,
  screen,
  startStopId,
  destinationStopId,
  visitStopId,
  currentStopId,
  selectedEdgeIds,
  baselineEdgeIds,
  nextRides,
  hoveredStopId,
  visibleModes,
  onHoverStop,
  onSelectEdge,
}: TransitMapProps) {
  const { containerRef, map, unavailable, selectStop } = useMapLifecycle(graph, {
    nextRides,
    onSelectEdge,
    onHoverStop,
  });

  const edgeById = useMemo(() => new Map(graph.edges.map((e) => [e.id, e])), [graph]);
  const interchanges = useMemo(() => interchangeStopIds(graph), [graph]);

  // Content keys: arrays rebuilt with the same ids must not trigger setData.
  const selectedKey = selectedEdgeIds.join(",");
  const baselineKey = baselineEdgeIds.join(",");
  const nextKey = nextRides.map((r) => r.map((e) => e.id).join(">")).join(",");
  const modesKey = [...visibleModes].sort().join(",");

  const nextEdgeIds = useMemo(
    () => new Set(nextRides.flatMap((r) => r.map((e) => e.id))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
    [nextKey],
  );
  const nextStopIds = useMemo(
    () => new Set(nextRides.map(rideEnd)),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
    [nextKey],
  );
  const visited = useMemo(
    () => visitedStopIds(edgeById, selectedEdgeIds),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
    [edgeById, selectedKey],
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
  const modes = useMemo(() => visibleModes, [modesKey]);

  useEffect(() => {
    if (!map) return;
    setData(map, SOURCES.network, networkFeatures(graph, modes, new Set([...selectedEdgeIds, ...nextEdgeIds])));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
  }, [map, graph, modes, selectedKey, nextEdgeIds]);

  useEffect(() => {
    if (!map) return;
    setData(map, SOURCES.selected, routeFeatures(graph, edgeById, selectedEdgeIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
  }, [map, graph, edgeById, selectedKey]);

  useEffect(() => {
    if (!map) return;
    setData(map, SOURCES.baseline, routeFeatures(graph, edgeById, baselineEdgeIds));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
  }, [map, graph, edgeById, baselineKey]);

  useEffect(() => {
    if (!map) return;
    setData(
      map,
      SOURCES.stops,
      stopFeatures(graph, {
        screen,
        startStopId,
        destinationStopId,
        visitStopId,
        currentStopId,
        visited,
        nextStopIds,
        interchanges,
        visibleModes: modes,
      }),
    );
  }, [map, graph, screen, startStopId, destinationStopId, visitStopId, currentStopId, visited, nextStopIds, interchanges, modes]);

  useEffect(() => {
    if (!map) return;
    setData(map, SOURCES.hover, hoverFeatures(graph, hoveredStopId));
  }, [map, graph, hoveredStopId]);

  // Station labels and numbered next-stop badges: diffed, never rebuilt wholesale.
  const labels = useRef<LabelLayer | null>(null);
  useEffect(() => {
    if (!map) return;
    const layer = new LabelLayer((spec) => {
      const el = document.createElement("div");
      el.className = spec.className;
      decorative(el);
      if (spec.num !== undefined) {
        const badge = document.createElement("span");
        badge.className = "map-key-num";
        badge.textContent = String(spec.num);
        el.appendChild(badge);
      }
      const text = document.createElement("span");
      text.textContent = spec.name;
      el.appendChild(text);
      // A tap on an option's label picks it (F14); the panel list stays the accessible path.
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        selectStop(spec.stopId);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom", offset: SIDE_OFFSET.top(0, 0, 0) })
        .setLngLat(spec.lngLat)
        .addTo(map);
      return {
        remove: () => marker.remove(),
        raise: () => el.parentElement?.appendChild(el),
        size: () => ({ width: el.offsetWidth, height: el.offsetHeight }),
        place: ({ side, dx }) => marker.setOffset(SIDE_OFFSET[side](el.offsetWidth, el.offsetHeight, dx)),
      };
    });
    labels.current = layer;
    const layout = () => layoutLabels(map, layer);
    map.on("moveend", layout);
    return () => {
      map.off("moveend", layout);
      layer.clear();
      labels.current = null;
    };
  }, [map, selectStop]);

  // Opening or closing "Hatlar" changes the legend's size without moving the map: place the labels again.
  // The legend only exists during play, so look for it whenever the screen changes.
  useEffect(() => {
    const layer = labels.current;
    const legend = map?.getContainer().parentElement?.querySelector(".map-filters");
    if (!map || !layer || !legend) return;
    const observer = new ResizeObserver(() => layoutLabels(map, layer));
    observer.observe(legend);
    return () => observer.disconnect();
  }, [map, screen]);

  useEffect(() => {
    const layer = labels.current;
    if (!map || !layer) return;
    layer.sync(labelSpecs(graph, { screen, startStopId, destinationStopId, visitStopId, currentStopId, nextRides, hoveredStopId }));
    layoutLabels(map, layer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
  }, [map, graph, screen, startStopId, destinationStopId, visitStopId, currentStopId, nextKey, hoveredStopId]);

  // Camera framing on screen transitions, container resizes and overlay resizes.
  useEffect(() => {
    if (!map) return;
    const frame = (animate: boolean) => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = animate && !prefersReduced ? 450 : 0;
      const container = map.getContainer();
      const padding = cameraPadding(
        { width: container.clientWidth, height: container.clientHeight },
        window.innerWidth,
        overlayBottom(container.parentElement, ".map-filters"),
        labelExtent(container),
        overlayHeightFromBottom(container.parentElement, ".map-credits"),
      );
      if (screen === "home") {
        map.fitBounds(HOME_BOUNDS, { padding, maxZoom: HOME_MAX_ZOOM, duration });
        return;
      }
      const bounds = taskBounds(graph, startStopId, destinationStopId, nextRides, visitStopId);
      if (bounds) map.fitBounds(bounds, { padding, maxZoom: TASK_MAX_ZOOM, duration });
    };
    frame(true);
    const onResize = () => frame(false);
    map.on("resize", onResize);
    // On phones the opened legend covers the top of the map; the padding already counts its height,
    // so reframe when it changes, or a stop under the legend keeps its label under a button.
    // The credit line counts too: it can wrap once the web font arrives.
    const overlays = [...(map.getContainer().parentElement?.querySelectorAll(".map-filters, .map-credits") ?? [])];
    const measure = () => overlays.reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
    let overlayHeight = measure();
    const observer = new ResizeObserver(() => {
      const height = measure();
      if (Math.abs(height - overlayHeight) < 1) return;
      overlayHeight = height;
      frame(true);
    });
    for (const el of overlays) observer.observe(el);
    return () => {
      map.off("resize", onResize);
      observer.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on content
  }, [map, graph, screen, startStopId, destinationStopId, visitStopId, nextKey]);

  return (
    <div ref={containerRef} className="map-canvas" role="application" aria-label="İzmir Körfezi toplu taşıma haritası">
      {unavailable && (
        <p className="map-unavailable" role="status">
          Harita bu tarayıcıda açılamadı (WebGL kullanılamıyor). Durakları paneldeki listeden seçerek oynamaya devam
          edebilirsiniz.
        </p>
      )}
    </div>
  );
}
