import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GraphEdge, TransportGraph } from "../../../../src/graph/index.js";

interface TransitMapProps {
  graph: TransportGraph;
  startStopId: string;
  destinationStopId: string;
  currentStopId: string;
  selectedEdgeIds: readonly string[];
  nextEdges: readonly GraphEdge[];
  onSelectEdge: (edgeId: string) => void;
}

export function TransitMap({
  graph,
  startStopId,
  destinationStopId,
  currentStopId,
  selectedEdgeIds,
  nextEdges,
  onSelectEdge,
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const nextEdgesRef = useRef(nextEdges);
  const onSelectEdgeRef = useRef(onSelectEdge);

  nextEdgesRef.current = nextEdges;
  onSelectEdgeRef.current = onSelectEdge;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
          },
        },
        layers: [
          {
            id: "osm-base",
            type: "raster",
            source: "osm",
          },
        ],
      },
      center: [27.128, 38.42],
      zoom: 12.2,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", () => {
      const edgeFeatures = graph.edges.flatMap((edge) => {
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

      map.addSource("network-edges", {
        type: "geojson",
        data: { type: "FeatureCollection", features: edgeFeatures },
      });

      map.addLayer({
        id: "network-metro",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "metro"],
        paint: { "line-color": "#D62828", "line-width": 4, "line-opacity": 0.75 },
      });

      map.addLayer({
        id: "network-tram",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "tram"],
        paint: { "line-color": "#2A9D8F", "line-width": 4, "line-opacity": 0.75 },
      });

      map.addLayer({
        id: "network-transfer",
        type: "line",
        source: "network-edges",
        filter: ["==", ["get", "mode"], "transfer"],
        paint: {
          "line-color": "#F4A261",
          "line-width": 3,
          "line-dasharray": [2, 2],
        },
      });

      map.addSource("selected-route", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "selected-route-line",
        type: "line",
        source: "selected-route",
        paint: { "line-color": "#1D3557", "line-width": 7, "line-opacity": 0.9 },
      });

      map.addSource("stops", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      map.addLayer({
        id: "stops-circle",
        type: "circle",
        source: "stops",
        paint: {
          "circle-radius": [
            "match",
            ["get", "role"],
            "start",
            9,
            "destination",
            9,
            "current",
            8,
            "next",
            8,
            5,
          ],
          "circle-color": [
            "match",
            ["get", "role"],
            "start",
            "#2563EB",
            "destination",
            "#DC2626",
            "current",
            "#1D3557",
            "next",
            "#F59E0B",
            "#FFFFFF",
          ],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#111827",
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

      map.on("mouseenter", "stops-circle", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "stops-circle", () => {
        map.getCanvas().style.cursor = "";
      });
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [graph]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    const nextStopIds = new Set(nextEdges.map((e) => e.to));
    const stopFeatures = Array.from(graph.nodes.values()).map((node) => {
      let role = "regular";
      if (node.id === destinationStopId) role = "destination";
      else if (node.id === currentStopId) role = "current";
      else if (node.id === startStopId) role = "start";
      else if (nextStopIds.has(node.id)) role = "next";

      return {
        type: "Feature" as const,
        properties: { id: node.id, name: node.stop.name, role },
        geometry: {
          type: "Point" as const,
          coordinates: [node.stop.lon, node.stop.lat],
        },
      };
    });

    const stopsSource = map.getSource("stops") as maplibregl.GeoJSONSource | undefined;
    stopsSource?.setData({ type: "FeatureCollection", features: stopFeatures });

    const edgeById = new Map(graph.edges.map((e) => [e.id, e]));
    const selectedFeatures = selectedEdgeIds.flatMap((id) => {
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

    const selectedSource = map.getSource("selected-route") as maplibregl.GeoJSONSource | undefined;
    selectedSource?.setData({ type: "FeatureCollection", features: selectedFeatures });
  }, [graph, startStopId, destinationStopId, currentStopId, selectedEdgeIds, nextEdges]);

  return (
    <div
      ref={containerRef}
      className="map-canvas"
      aria-label="İzmir toplu taşıma haritası"
    />
  );
}
