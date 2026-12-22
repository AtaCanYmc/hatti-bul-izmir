import izmirLandRaw from "./izmirLand.json";

/**
 * İzmir land and coastline for the map board, from OpenStreetMap `natural=coastline`
 * (© OpenStreetMap contributors, ODbL), simplified to about 20 m by scripts/build-coastline.py.
 * Land polygons are clipped to the area that holds every stop; the `coast` feature is the
 * shoreline alone, without the clip box edges, so the shore line never draws a box.
 */
export const IZMIR_LAND_GEOJSON = izmirLandRaw;

/** When the coastline's OpenStreetMap data was taken (ISO time), from the asset's provenance. */
export const IZMIR_LAND_OSM_TIMESTAMP: string = izmirLandRaw.metadata.osmTimestamp;

/** District names drawn on the map board. */
export const IZMIR_DISTRICTS_GEOJSON = {
  type: "FeatureCollection" as const,
  features: [
    { type: "Feature" as const, properties: { name: "KARŞIYAKA" }, geometry: { type: "Point" as const, coordinates: [27.112, 38.468] } },
    { type: "Feature" as const, properties: { name: "BAYRAKLI" }, geometry: { type: "Point" as const, coordinates: [27.168, 38.466] } },
    { type: "Feature" as const, properties: { name: "BORNOVA" }, geometry: { type: "Point" as const, coordinates: [27.215, 38.462] } },
    { type: "Feature" as const, properties: { name: "ALSANCAK" }, geometry: { type: "Point" as const, coordinates: [27.148, 38.435] } },
    { type: "Feature" as const, properties: { name: "KONAK" }, geometry: { type: "Point" as const, coordinates: [27.133, 38.413] } },
    { type: "Feature" as const, properties: { name: "BALÇOVA" }, geometry: { type: "Point" as const, coordinates: [27.055, 38.388] } },
    { type: "Feature" as const, properties: { name: "BUCA" }, geometry: { type: "Point" as const, coordinates: [27.175, 38.392] } },
  ],
};
