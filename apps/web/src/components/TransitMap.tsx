import { useEffect, useRef } from "react";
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
  nextEdges: readonly GraphEdge[];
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
  nextEdges,
  hoveredStopId,
  visibleModes,
  onHoverStop,
  onSelectEdge,
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const loadedRef = useRef(false);
  const nextEdgesRef = useRef(nextEdges);
  const onSelectEdgeRef = useRef(onSelectEdge);
  const onHoverStopRef = useRef(onHoverStop);

  nextEdgesRef.current = nextEdges;
  onSelectEdgeRef.current = onSelectEdge;
  onHoverStopRef.current = onHoverStop;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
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
            paint: { "background-color": "#35173d" },
          },
          {
            id: "gulf-shelf",
            type: "line",
            source: "izmir-land",
            layout: { "line-join": "round" },
            paint: {
              "line-color": "#47264f",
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
      minZoom: 10.5,
      maxZoom: 15.5,
      attributionControl: false,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");

    map.on("load", () => {
      loadedRef.current = true;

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
        const matchingEdge = nextEdgesRef.current.find((edge) => edge.to === stopId);
        if (matchingEdge) {
          onSelectEdgeRef.current(matchingEdge.id);
        }
      });

      map.on("mouseenter", "stops-circle", (e) => {
        const stopId = e.features?.[0]?.properties?.id as string | undefined;
        if (stopId) {
          onHoverStopRef.current(stopId);
          const isNext = nextEdgesRef.current.some((edge) => edge.to === stopId);
          map.getCanvas().style.cursor = isNext ? "pointer" : "";
        }
      });

      map.on("mouseleave", "stops-circle", () => {
        onHoverStopRef.current(null);
        map.getCanvas().style.cursor = "";
      });
    });

    mapRef.current = map;
    return () => {
      loadedRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, [graph]);

  // Sync GeoJSON data on state changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loadedRef.current) return;

    const selectedSet = new Set(selectedEdgeIds);
    const nextEdgeSet = new Set(nextEdges.map((e) => e.id));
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

    const nextStopIds = new Set(nextEdges.map((e) => e.to));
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
  }, [
    graph,
    screen,
    startStopId,
    destinationStopId,
    currentStopId,
    selectedEdgeIds,
    baselineEdgeIds,
    nextEdges,
    hoveredStopId,
    visibleModes,
  ]);

  // Smooth camera framing on screen transitions
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = prefersReduced ? 0 : 450;

    if (screen === "home") {
      map.easeTo({ center: [27.105, 38.426], zoom: 11.9, duration });
      return;
    }

    const startNode = graph.nodes.get(startStopId);
    const destNode = graph.nodes.get(destinationStopId);
    if (startNode && destNode) {
      const bounds = new maplibregl.LngLatBounds();
      bounds.extend([startNode.stop.lon, startNode.stop.lat]);
      bounds.extend([destNode.stop.lon, destNode.stop.lat]);
      map.fitBounds(bounds, { padding: 90, maxZoom: 13.4, duration });
    }
  }, [graph, screen, startStopId, destinationStopId]);

  return (
    <div
      ref={containerRef}
      className="map-canvas"
      role="application"
      aria-label="İzmir Körfezi toplu taşıma haritası"
    />
  );
}
