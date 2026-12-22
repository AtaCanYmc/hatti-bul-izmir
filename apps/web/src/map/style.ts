import type maplibregl from "maplibre-gl";
import type { StyleSpecification } from "maplibre-gl";
import { IZMIR_DISTRICTS_GEOJSON, IZMIR_LAND_GEOJSON } from "../data/izmirCoastline.js";

/** Source ids the game writes to after the map loads. */
export const SOURCES = {
  network: "network-edges",
  baseline: "baseline-route",
  selected: "selected-route",
  stops: "stops",
  hover: "stop-hover",
} as const;

export const INITIAL_VIEW = { center: [27.118, 38.426] as [number, number], zoom: 12.1, minZoom: 9.5, maxZoom: 15.5 };

/** Turkish labels for MapLibre's own controls (F20: they said "Zoom in/out"). */
export const MAP_LOCALE = {
  "NavigationControl.ZoomIn": "Yakınlaştır",
  "NavigationControl.ZoomOut": "Uzaklaştır",
  "NavigationControl.ResetBearing": "Kuzeyi yukarı al",
};

/** KÖRFEZ base map: Aegean Petrol sea, shallow shelf and land, no tiles or glyph server. */
export const BASE_STYLE: StyleSpecification = {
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
};

const EMPTY = { type: "FeatureCollection" as const, features: [] };

/** Adds the game's sources and layers in draw order. Data comes later via setData. */
export function addGameLayers(map: maplibregl.Map): void {
  map.addSource("network-edges", {
    type: "geojson",
    data: EMPTY,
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
    data: EMPTY,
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
    data: EMPTY,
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
    data: EMPTY,
  });

  // Hover lives in its own one-point source: hovering updates one feature, not every stop.
  map.addSource("stop-hover", {
    type: "geojson",
    data: EMPTY,
  });

  // Focused / hovered ring
  map.addLayer({
    id: "stops-hover-ring",
    type: "circle",
    source: "stop-hover",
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
}
