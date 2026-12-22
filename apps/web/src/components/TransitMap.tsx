import { useEffect, useRef, useState } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GraphEdge, TransportGraph } from "../../../../src/graph/index.js";
import type { TransitMode } from "../../../../src/transit-schema/index.js";
import { IZMIR_DISTRICTS_GEOJSON, IZMIR_LAND_GEOJSON } from "../data/izmirCoastline.js";

export type ScreenMode = "home" | "briefing" | "planning" | "results";

interface TransitMapProps {
  graph: TransportGraph;
  screen: ScreenMode;
  startStopId: string;
  destinationStopId: string;
  currentStopId: string;
  selectedEdgeIds: readonly string[];
  baselineEdgeIds?: readonly string[];
  /** Choices at the current stop: each is the chosen edge plus its forced ride; the ride end is the target. */
  nextRides: readonly (readonly GraphEdge[])[];
  hoveredStopId: string | null;
  visibleModes: ReadonlySet<TransitMode>;
  onHoverStop: (stopId: string | null) => void;
  onSelectEdge: (edgeId: string) => void;
}

export function TransitMap({
  graph,
  screen,
  startStopId,
  destinationStopId,
  currentStopId,
  selectedEdgeIds,
  baselineEdgeIds = [],
  nextRides,
  hoveredStopId,
  visibleModes,
  onHoverStop,
  onSelectEdge,
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const districtMarkersRef = useRef<maplibregl.Marker[]>([]);
  const nextRidesRef = useRef(nextRides);
  const onSelectEdgeRef = useRef(onSelectEdge);
  const onHoverStopRef = useRef(onHoverStop);

  nextRidesRef.current = nextRides;
  onSelectEdgeRef.current = onSelectEdge;
  onHoverStopRef.current = onHoverStop;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          "izmir-land": {
            type: "geojson",
            data: IZMIR_LAND_GEOJSON,
          },
          "izmir-districts": {
            type: "geojson",
            data: IZMIR_DISTRICTS_GEOJSON,
          },
        },
        layers: [
          {
            id: "gulf-bg",
            type: "background",
            paint: { "background-color": "#123b40" }, // --sea
          },
          {
            id: "gulf-shelf",
            type: "line",
            source: "izmir-land",
            layout: { "line-join": "round" },
            paint: {
              "line-color": "#24545a", // --sea-shallow
              "line-width": 16,
            },
          },
          {
            id: "land-fill",
            type: "fill",
            source: "izmir-land",
            paint: { "fill-color": "#cdd6bb" },
          },
          {
            id: "land-shore-rule",
            type: "line",
            source: "izmir-land",
            paint: {
              "line-color": "#220c29",
              "line-width": 1.5,
              "line-opacity": 0.45,
            },
          },
        ],
      },
      center: [27.118, 38.426],
      zoom: 12.1,
      minZoom: 9.5,
      maxZoom: 15.5,
      attributionControl: false,
    });
    } catch {
      // WebGL unavailable (blocked, lost or unsupported): the panel still
      // lists every next stop, so the game stays playable without the board.
      setMapUnavailable(true);
      return;
    }

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    map.on("load", () => {
      setMapLoaded(true);

      map.addSource("network-edges", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Land casing for land transit lines (ferry stays on gulf without land casing)
      map.addLayer({
        id: "network-casing",
        type: "line",
        source: "network-edges",
        filter: ["!=", ["get", "mode"], "ferry"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#cdd6bb",
          "line-width": 12,
        },
      });

      map.addLayer({
        id: "network-ferry",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "ferry"],
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: {
          "line-color": "#a9e3dc",
          "line-width": 4,
          "line-dasharray": [3, 2],
        },
      });

      map.addLayer({
        id: "network-bus",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "bus"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#38281a",
          "line-width": 3,
          "line-opacity": 0.85,
        },
      });

      map.addLayer({
        id: "network-tram",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "tram"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#09716e",
          "line-width": 5,
        },
      });

      map.addLayer({
        id: "network-rail",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "rail"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#c1152c",
          "line-width": 8,
        },
      });

      map.addLayer({
        id: "network-rail-center",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "rail"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#f2f6e9",
          "line-width": 2,
        },
      });

      map.addLayer({
        id: "network-metro",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "metro"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#243c8f",
          "line-width": 8,
        },
      });

      map.addLayer({
        id: "network-transfer",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "transfer"],
        paint: {
          "line-color": "#220c29",
          "line-width": 3,
          "line-dasharray": [2, 2],
        },
      });

      // Baseline comparison route (results screen only, thin ink dashed)
      map.addSource("baseline-route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Limewash casing keeps the ink dash readable where ferry legs cross the sea (ink on sea is 1.5:1).
      map.addLayer({
        id: "baseline-route-casing",
        type: "line",
        source: "baseline-route",
        paint: {
          "line-color": "#f2f6e9",
          "line-width": 7,
          "line-offset": 8,
        },
      });

      map.addLayer({
        id: "baseline-route-line",
        type: "line",
        source: "baseline-route",
        paint: {
          "line-color": "#220c29",
          "line-width": 4,
          "line-dasharray": [1.5, 1.5],
          "line-offset": 8,
        },
      });

      // Player's route: 12px yellow inside 20px ink casing
      map.addSource("selected-route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "selected-route-casing",
        type: "line",
        source: "selected-route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#220c29",
          "line-width": 20,
        },
      });

      map.addLayer({
        id: "selected-route-line",
        type: "line",
        source: "selected-route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": "#ffc629",
          "line-width": 12,
        },
      });

      map.addSource("stops", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      // Focused / hovered ring
      map.addLayer({
        id: "stops-hover-ring",
        type: "circle",
        source: "stops",
        filter: ["==", ["get", "hovered"], true],
        paint: {
          "circle-radius": 15,
          "circle-color": "transparent",
          "circle-stroke-width": 3,
          "circle-stroke-color": "#ffc629",
        },
      });

      // Interchange double-ring halo for verified transfer hubs
      map.addLayer({
        id: "stops-interchange-ring",
        type: "circle",
        source: "stops",
        filter: ["==", ["get", "role"], "interchange"],
        paint: {
          "circle-radius": 10.5,
          "circle-color": "#f2f6e9",
          "circle-stroke-width": 2.5,
          "circle-stroke-color": "#220c29",
        },
      });

      map.addLayer({
        id: "stops-circle",
        type: "circle",
        source: "stops",
        paint: {
          "circle-radius": [
            "match",
            ["get", "role"],
            "current",
            10,
            "start",
            9,
            "destination",
            10,
            "next",
            9,
            "interchange",
            7,
            5.5,
          ],
          "circle-color": [
            "match",
            ["get", "role"],
            "current",
            "#ffc629",
            "start",
            "#ffc629",
            "destination",
            "#f2f6e9",
            "next",
            "#ffc629",
            "visited",
            "#220c29",
            "#f2f6e9",
          ],
          "circle-stroke-width": [
            "match",
            ["get", "role"],
            "destination",
            4,
            "next",
            3,
            "current",
            3,
            2.5,
          ],
          "circle-stroke-color": [
            "match",
            ["get", "role"],
            "destination",
            "#ffc629",
            "#220c29",
          ],
        },
      });

      map.on("click", "stops-circle", (e) => {
        const stopId = e.features?.[0]?.properties?.id as string | undefined;
        if (!stopId) return;
        const ride = nextRidesRef.current.find((r) => rideEnd(r) === stopId);
        if (ride) {
          onSelectEdgeRef.current(ride[0]!.id);
        }
      });

      map.on("mouseenter", "stops-circle", (e) => {
        const stopId = e.features?.[0]?.properties?.id as string | undefined;
        if (stopId) {
          onHoverStopRef.current(stopId);
          const isNext = nextRidesRef.current.some((r) => rideEnd(r) === stopId);
          map.getCanvas().style.cursor = isNext ? "pointer" : "";
        }
      });

      map.on("mouseleave", "stops-circle", () => {
        onHoverStopRef.current(null);
        map.getCanvas().style.cursor = "";
      });
      // Populate initial rail+ferry network immediately on frame 1
      const initialEdges = graph.edges.flatMap((edge) => {
        if (edge.kind === "route" && edge.mode === "bus") return [];
        const fromNode = graph.nodes.get(edge.from);
        const toNode = graph.nodes.get(edge.to);
        if (!fromNode || !toNode) return [];
        return [
          {
            type: "Feature" as const,
            properties: {
              id: edge.id,
              kind: edge.kind,
              mode: edge.kind === "route" ? edge.mode : "transfer",
            },
            geometry: {
              type: "LineString" as const,
              coordinates: [
                [fromNode.stop.lon, fromNode.stop.lat],
                [toNode.stop.lon, toNode.stop.lat],
              ],
            },
          },
        ];
      });
      (map.getSource("network-edges") as maplibregl.GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: initialEdges,
      });

      // Add subtle district name markers (no external glyph server required)
      for (const feat of IZMIR_DISTRICTS_GEOJSON.features) {
        const el = document.createElement("div");
        el.className = "map-district-label";
        decorative(el);
        el.textContent = feat.properties.name;
        const marker = new maplibregl.Marker({ element: el, anchor: "center" })
          .setLngLat(feat.geometry.coordinates as [number, number])
          .addTo(map);
        districtMarkersRef.current.push(marker);
      }
    });

    mapRef.current = map;
    return () => {
      setMapLoaded(false);
      for (const m of markersRef.current) m.remove();
      markersRef.current = [];
      for (const m of districtMarkersRef.current) m.remove();
      districtMarkersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [graph]);

  // Sync GeoJSON data on state changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded) return;

    const selectedSet = new Set(selectedEdgeIds);
    const nextEdgeSet = new Set(nextRides.flatMap((r) => r.map((e) => e.id)));
    const edgeFeatures = graph.edges.flatMap((edge) => {
      const fromNode = graph.nodes.get(edge.from);
      const toNode = graph.nodes.get(edge.to);
      if (!fromNode || !toNode) return [];

      // Filter never hides edges in the player's current route or immediate next options
      if (
        edge.kind === "route" &&
        !visibleModes.has(edge.mode) &&
        !selectedSet.has(edge.id) &&
        !nextEdgeSet.has(edge.id)
      ) {
        return [];
      }

      return [
        {
          type: "Feature" as const,
          properties: {
            id: edge.id,
            kind: edge.kind,
            mode: edge.kind === "route" ? edge.mode : "transfer",
          },
          geometry: {
            type: "LineString" as const,
            coordinates: [
              [fromNode.stop.lon, fromNode.stop.lat],
              [toNode.stop.lon, toNode.stop.lat],
            ],
          },
        },
      ];
    });

    (map.getSource("network-edges") as maplibregl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: edgeFeatures,
    });

    const edgeById = new Map(graph.edges.map((e) => [e.id, e]));
    const visitedStops = new Set<string>();
    const selectedFeatures = selectedEdgeIds.flatMap((id) => {
      const edge = edgeById.get(id);
      if (!edge) return [];
      visitedStops.add(edge.from);
      visitedStops.add(edge.to);
      const fromNode = graph.nodes.get(edge.from);
      const toNode = graph.nodes.get(edge.to);
      if (!fromNode || !toNode) return [];
      return [
        {
          type: "Feature" as const,
          properties: { id: edge.id },
          geometry: {
            type: "LineString" as const,
            coordinates: [
              [fromNode.stop.lon, fromNode.stop.lat],
              [toNode.stop.lon, toNode.stop.lat],
            ],
          },
        },
      ];
    });

    (map.getSource("selected-route") as maplibregl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: selectedFeatures,
    });

    const baselineFeatures = baselineEdgeIds.flatMap((id) => {
      const edge = edgeById.get(id);
      if (!edge) return [];
      const fromNode = graph.nodes.get(edge.from);
      const toNode = graph.nodes.get(edge.to);
      if (!fromNode || !toNode) return [];
      return [
        {
          type: "Feature" as const,
          properties: { id: edge.id },
          geometry: {
            type: "LineString" as const,
            coordinates: [
              [fromNode.stop.lon, fromNode.stop.lat],
              [toNode.stop.lon, toNode.stop.lat],
            ],
          },
        },
      ];
    });

    (map.getSource("baseline-route") as maplibregl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: baselineFeatures,
    });

    const nextStopIds = new Set(nextRides.map(rideEnd));
    const interchangeIds = new Set(
      graph.edges.filter((e) => e.kind === "transfer").flatMap((e) => [e.from, e.to]),
    );

    const stopFeatures = Array.from(graph.nodes.values())
      .filter(
        (node) =>
          visibleModes.has(node.stop.mode) ||
          node.id === startStopId ||
          node.id === destinationStopId ||
          node.id === currentStopId ||
          visitedStops.has(node.id) ||
          nextStopIds.has(node.id),
      )
      .map((node) => {
      let role = "regular";
      if (screen !== "home") {
        if (node.id === destinationStopId) role = "destination";
        else if (node.id === currentStopId) role = "current";
        else if (node.id === startStopId) role = "start";
        else if (screen === "planning" && nextStopIds.has(node.id)) role = "next";
        else if (visitedStops.has(node.id)) role = "visited";
        else if (interchangeIds.has(node.id)) role = "interchange";
      } else if (interchangeIds.has(node.id)) {
        role = "interchange";
      }

      return {
        type: "Feature" as const,
        properties: {
          id: node.id,
          name: node.stop.name,
          role,
          hovered: node.id === hoveredStopId,
        },
        geometry: {
          type: "Point" as const,
          coordinates: [node.stop.lon, node.stop.lat],
        },
      };
    });

    (map.getSource("stops") as maplibregl.GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: stopFeatures,
    });

    // Rebuild crisp HTML station labels & numbered next-stop badges
    for (const m of markersRef.current) m.remove();
    markersRef.current = [];

    if (screen !== "home") {
      const nextIndexByStop = new Map<string, number>();
      nextRides.forEach((ride, idx) => {
        if (!nextIndexByStop.has(rideEnd(ride))) {
          nextIndexByStop.set(rideEnd(ride), idx + 1);
        }
      });

      for (const node of graph.nodes.values()) {
        const isStart = node.id === startStopId;
        const isDest = node.id === destinationStopId;
        const isCurrent = node.id === currentStopId;
        const nextNum = screen === "planning" ? nextIndexByStop.get(node.id) : undefined;
        const isHovered = node.id === hoveredStopId;

        if (!isStart && !isDest && !isCurrent && nextNum === undefined && !isHovered) {
          continue;
        }

        const el = document.createElement("div");
        el.className = `map-stop-label ${isDest ? "is-dest" : ""} ${isStart || isCurrent ? "is-key" : ""} ${nextNum !== undefined ? "is-next" : ""}`;
        decorative(el);
        if (nextNum !== undefined && nextNum <= 9) {
          const badge = document.createElement("span");
          badge.className = "map-key-num";
          badge.textContent = String(nextNum);
          el.appendChild(badge);
        }
        const text = document.createElement("span");
        text.textContent = node.stop.name;
        el.appendChild(text);

        const marker = new maplibregl.Marker({
          element: el,
          anchor: "bottom",
          offset: [0, -13],
        })
          .setLngLat([node.stop.lon, node.stop.lat])
          .addTo(map);
        markersRef.current.push(marker);
      }
    }
  }, [
    graph,
    screen,
    startStopId,
    destinationStopId,
    currentStopId,
    selectedEdgeIds,
    baselineEdgeIds,
    nextRides,
    hoveredStopId,
    visibleModes,
    mapLoaded,
  ]);

  // Smooth camera framing on screen transitions and container resizes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const frame = (animate: boolean) => {
      const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = animate && !prefersReduced ? 450 : 0;
      const padding = cameraPadding(map.getContainer());

      if (screen === "home") {
        // Frame the iconic İzmir Inner Gulf core (Metro, Tramvay, İZBAN core, Vapur) without outlying stops pulling camera off-center
        const gulfBounds = new maplibregl.LngLatBounds([27.055, 38.392], [27.182, 38.472]);
        map.fitBounds(gulfBounds, { padding, maxZoom: 12.6, duration });
        return;
      }

      const startNode = graph.nodes.get(startStopId);
      const destNode = graph.nodes.get(destinationStopId);
      if (startNode && destNode) {
        const bounds = new maplibregl.LngLatBounds();
        bounds.extend([startNode.stop.lon, startNode.stop.lat]);
        bounds.extend([destNode.stop.lon, destNode.stop.lat]);
        for (const ride of nextRides) {
          const nextNode = graph.nodes.get(rideEnd(ride));
          if (nextNode) bounds.extend([nextNode.stop.lon, nextNode.stop.lat]);
        }
        map.fitBounds(bounds, { padding, maxZoom: 13.3, duration });
      }
    };

    frame(true);
    const onResize = () => frame(false);
    map.on("resize", onResize);
    return () => {
      map.off("resize", onResize);
    };
  }, [graph, screen, startStopId, destinationStopId, nextRides]);

  return (
    <div
      ref={containerRef}
      className="map-canvas"
      role="application"
      aria-label="İzmir Körfezi toplu taşıma haritası"
    >
      {mapUnavailable && (
        <p className="map-unavailable" role="status">
          Harita bu tarayıcıda açılamadı (WebGL kullanılamıyor). Durakları paneldeki listeden
          seçerek oynamaya devam edebilirsiniz.
        </p>
      )}
    </div>
  );
}

/**
 * Camera padding that keeps framed stops clear of the overlays: the 372px play
 * panel on desktop, the wrapped mode filters, zoom control and credits on
 * narrow screens. Clamped to 85% of the canvas so padding never consumes it,
 * which would make MapLibre refuse to fit the bounds.
 */
function cameraPadding(container: HTMLElement) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  const raw =
    window.innerWidth > 900
      ? { left: 470, right: 96, top: 88, bottom: 72 }
      : {
          left: 16,
          right: 48,
          top: overlayHeight(container.parentElement, ".map-filters") + 12,
          bottom: 32,
        };
  const scaleX = Math.min(1, (width * 0.85) / (raw.left + raw.right));
  const scaleY = Math.min(1, (height * 0.85) / (raw.top + raw.bottom));
  return {
    left: Math.round(raw.left * scaleX),
    right: Math.round(raw.right * scaleX),
    top: Math.round(raw.top * scaleY),
    bottom: Math.round(raw.bottom * scaleY),
  };
}

function overlayHeight(scope: HTMLElement | null, selector: string): number {
  const el = scope?.querySelector<HTMLElement>(selector);
  return el ? el.offsetTop + el.offsetHeight : 12;
}

/**
 * Map labels duplicate the panel's stop list. Without an explicit role,
 * MapLibre marks every marker as a "Map marker" button, so hide them from
 * assistive technology and keep the accessible stop list in the panel.
 */
/** A ride's target stop: where the player lands after choosing it. */
function rideEnd(ride: readonly GraphEdge[]): string {
  return ride[ride.length - 1]!.to;
}

function decorative(el: HTMLElement) {
  el.setAttribute("role", "presentation");
  el.setAttribute("aria-hidden", "true");
}
