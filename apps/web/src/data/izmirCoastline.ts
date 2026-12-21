/**
 * Simplified real-coordinate İzmir Gulf coastline polygon (land surrounding the Inner Gulf)
 * and district labels for the KÖRFEZ map board.
 */
export const IZMIR_LAND_GEOJSON = {
  type: "FeatureCollection" as const,
  features: [
    {
      type: "Feature" as const,
      properties: { kind: "land" },
      geometry: {
        type: "Polygon" as const,
        coordinates: [
          [
            // Outer bounding box (counter-clockwise)
            [26.85, 38.28],
            [27.38, 38.28],
            [27.38, 38.58],
            [26.85, 38.58],
            [26.85, 38.28],
          ],
          [
            // Inner Gulf cutout (clockwise): recognizable İzmir Körfezi shoreline
            [26.85, 38.49],
            [26.98, 38.485],
            [27.04, 38.472],
            [27.082, 38.462], // Bostanlı
            [27.115, 38.456], // Karşıyaka
            [27.145, 38.461], // Alaybey / Turan
            [27.163, 38.458], // Bayraklı
            [27.168, 38.447], // Salhane
            [27.164, 38.439], // Halkapınar / Liman
            [27.146, 38.441], // Alsancak Liman
            [27.139, 38.434], // Kordon
            [27.131, 38.426], // Pasaport
            [27.125, 38.419], // Konak İskele
            [27.106, 38.409], // Karataş / Göztepe
            [27.081, 38.403], // Güzelyalı
            [27.065, 38.401], // Üçkuyular
            [27.035, 38.404], // İnciraltı
            [26.985, 38.409], // Narlıdere
            [26.92, 38.412],  // Güzelbahçe
            [26.85, 38.41],
            [26.85, 38.49],
          ],
        ],
      },
    },
  ],
};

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
