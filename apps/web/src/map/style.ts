import type maplibregl from "maplibre-gl";
import type { GeoJSONSourceSpecification, StyleSpecification } from "maplibre-gl";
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
      data: IZMIR_LAND_GEOJSON as GeoJSONSourceSpecification["data"],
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
      paint: { "background-color": "#c9dee4" }, // --map-sea
    },
    {
      id: "gulf-shelf",
      type: "line",
      source: "izmir-land",
      filter: ["==", ["get", "kind"], "coast"],
      layout: { "line-join": "round" },
      paint: {
        "line-color": "#9cb9c2", // --map-coast
        "line-width": 5,
      },
    },
    {
      id: "land-fill",
      type: "fill",
      source: "izmir-land",
      filter: ["==", ["get", "kind"], "land"],
      paint: { "fill-color": "#ebe7dc" }, // --map-land
    },
    {
      id: "land-shore-rule",
      type: "line",
      source: "izmir-land",
      filter: ["==", ["get", "kind"], "coast"],
      paint: {
        "line-color": "#7f9ea8",
        "line-width": 1,
        "line-opacity": 0.8,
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
      "line-color": "#fbfaf5", // --paper casing, as on a printed line map
      "line-width": 10,
    },
  });

  map.addLayer({
    id: "network-ferry",
    type: "line",
    source: "network-edges",
    filter: ["==", ["get", "mode"], "ferry"],
    layout: { "line-cap": "butt", "line-join": "round" },
    paint: {
      "line-color": "#2a7790", // --line-ferry
      "line-width": 3,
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
      "line-color": "#a89a83", // --map-bus: the bus network reads as city fabric
      "line-width": 2.2,
    },
  });

  map.addLayer({
    id: "network-tram",
    type: "line",
    source: "network-edges",
    filter: ["==", ["get", "mode"], "tram"],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": "#0b6f69", // --line-tram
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
      "line-color": "#b8202f", // --line-izban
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
      "line-color": "#fbfaf5",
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
      "line-color": "#23408e", // --line-metro
      "line-width": 8,
    },
  });

  // Interchange plate: every verified walking transfer is at most 300 m, so its stops are one
  // station complex. A paper bar with an ink rim joins them, the way a transit diagram draws an
  // interchange, instead of separate rings piling up on top of each other (Konak, Halkapınar).
  map.addLayer({
    id: "network-transfer",
    type: "line",
    source: "network-edges",
    filter: ["==", ["get", "mode"], "transfer"],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": "#17202b",
      "line-width": 16,
    },
  });

  map.addLayer({
    id: "network-transfer-plate",
    type: "line",
    source: "network-edges",
    filter: ["==", ["get", "mode"], "transfer"],
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": "#fbfaf5",
      "line-width": 11,
    },
  });

  // Baseline comparison route (results screen only, thin ink dashed)
  map.addSource("baseline-route", {
    type: "geojson",
    data: EMPTY,
  });

  // Paper casing keeps the ink dash readable where it crosses lines and water.
  map.addLayer({
    id: "baseline-route-casing",
    type: "line",
    source: "baseline-route",
    paint: {
      "line-color": "#fbfaf5",
      "line-width": 7,
      "line-offset": 8,
    },
  });

  map.addLayer({
    id: "baseline-route-line",
    type: "line",
    source: "baseline-route",
    paint: {
      "line-color": "#17202b",
      "line-width": 4,
      "line-dasharray": [1.5, 1.5],
      "line-offset": 8,
    },
  });

  // Player's route: the only yellow on the map, 10px inside an 18px ink casing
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
      "line-color": "#17202b",
      "line-width": 18,
    },
  });

  map.addLayer({
    id: "selected-route-line",
    type: "line",
    source: "selected-route",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": "#ffc629",
      "line-width": 10,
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
      "circle-stroke-color": "#164a6e", // --sign: hover marks a choice, not the route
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
        "visit",
        9,
        "next",
        9,
        "interchange",
        4,
        5.5,
      ],
      // Yellow is the player only: where you are and where you started. Choices are sign blue,
      // the destination terracotta, visited stops ink.
      "circle-color": [
        "match",
        ["get", "role"],
        "current",
        "#ffc629",
        "start",
        "#ffc629",
        "destination",
        "#b6492c",
        "next",
        "#164a6e",
        "visited",
        "#17202b",
        "#fbfaf5",
      ],
      "circle-stroke-width": [
        "match",
        ["get", "role"],
        "destination",
        3.5,
        "visit",
        4,
        "next",
        3,
        "current",
        3,
        2,
      ],
      "circle-stroke-color": [
        "match",
        ["get", "role"],
        "destination",
        "#fbfaf5",
        "next",
        "#fbfaf5",
        "visit",
        "#b6492c",
        "#17202b",
      ],
    },
  });
}
