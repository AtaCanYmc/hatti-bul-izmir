"""Build apps/web/src/data/izmirLand.json from OpenStreetMap coastline ways.

The map board needs land polygons and a shoreline for the İzmir area. This script turns
OpenStreetMap `natural=coastline` ways into both, clipped to a box that holds every stop.
It is a one-off maintenance tool, not part of the build: the result is committed.

1. Download the coastline ways (OpenStreetMap data, © OpenStreetMap contributors, ODbL):

     curl -sS -A "hatti-bul-map-build/1.0" -o coast.json \
       --data-urlencode 'data=[out:json][timeout:150];way["natural"="coastline"](37.85,26.45,39.25,27.70);out geom;' \
       https://overpass-api.de/api/interpreter

2. Build (shapely is fetched for this run only; it is not a project dependency):

     uv run --with shapely python -I scripts/build-coastline.py coast.json \
       apps/web/src/data/izmirBundle.json apps/web/src/data/izmirLand.json

Validation (AGENTS.md: imported data passes schema and coordinate validation). The script exits
with an error and leaves the existing asset untouched when:
- the download is not an Overpass JSON response, has no coastline ways, or a way has fewer than
  two points or a coordinate that is not a finite longitude/latitude inside the download area;
- the result has no land, a polygon that is invalid or empty, or a coordinate outside the clip box;
- any stop other than a ferry pier lies off the land (piers may sit at the water's edge);
- a known open-water point (inner gulf, outer gulf, Aegean) comes out as land, which is what an
  incomplete download that fails to close the shoreline looks like.

The output carries its provenance as a GeoJSON foreign member, `metadata`: source, licence, the
OpenStreetMap data timestamp, the Overpass query, the transformation and the validation result.
"""

import json
import math
import os
import sys

from shapely.geometry import LineString, Point, box
from shapely.ops import polygonize, unary_union
from shapely.strtree import STRtree

# Clip box (south, west, north, east): every stop in the bundle, Aliağa to Selçuk.
S, W, N, E = 37.88, 26.50, 39.20, 27.65
# Douglas–Peucker tolerance in degrees, about 20 m.
TOLERANCE = 0.0002
# Drop islets smaller than this (square degrees, about 0.02 km²).
MIN_AREA = 2e-6
# The Overpass download box (south, west, north, east), a little wider than the clip box.
DOWNLOAD = (37.85, 26.45, 39.25, 27.70)
QUERY = '[out:json][timeout:150];way["natural"="coastline"](37.85,26.45,39.25,27.70);out geom;'
# A stop counts as on land within this margin (degrees, about 60 m): stops sit on the shore road.
STOP_MARGIN = 0.0006
# Points that are open water: an incomplete download closes into land over them and is refused.
SEA_PROBES = {
    "inner gulf (Konak–Karşıyaka)": (27.08, 38.44),
    "outer gulf": (26.85, 38.45),
    "Aegean west of Karaburun": (26.52, 38.70),
}
TRANSFORM = "scripts/build-coastline.py v2: polygonize + land-left test, Douglas-Peucker 0.0002 deg"


def fail(message: str) -> None:
    sys.exit(f"build-coastline: {message}; {sys.argv[3] if len(sys.argv) > 3 else 'output'} not written")


def read_ways(src: str) -> tuple[list, str]:
    try:
        data = json.load(open(src, encoding="utf-8"))
    except (OSError, ValueError) as err:
        fail(f"cannot read {src}: {err}")
    if not isinstance(data, dict) or not isinstance(data.get("elements"), list):
        fail("not an Overpass JSON response (no elements list)")
    timestamp = (data.get("osm3s") or {}).get("timestamp_osm_base")
    if not isinstance(timestamp, str):
        fail("response has no osm3s.timestamp_osm_base")
    south, west, north, east = DOWNLOAD
    ways = [w for w in data["elements"] if isinstance(w, dict) and w.get("type") == "way"]
    if not ways:
        fail("no coastline ways in the response")
    for way in ways:
        points = way.get("geometry")
        if not isinstance(points, list) or len(points) < 2:
            fail(f"way {way.get('id')} has fewer than two points")
        for p in points:
            lon, lat = p.get("lon") if isinstance(p, dict) else None, p.get("lat") if isinstance(p, dict) else None
            if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in (lon, lat)):
                fail(f"way {way.get('id')} has a non-numeric coordinate")
            # Ways may run past the box (out geom returns whole ways), but never off the planet.
            if not (-180 <= lon <= 180 and -90 <= lat <= 90):
                fail(f"way {way.get('id')} has an out-of-range coordinate {lon},{lat}")
        if not any(west <= p["lon"] <= east and south <= p["lat"] <= north for p in points):
            fail(f"way {way.get('id')} does not touch the download area")
    return ways, timestamp


def main(src: str, bundle: str, out: str) -> None:
    bb = box(W, S, E, N)
    ways, timestamp = read_ways(src)
    lines = [LineString([(p["lon"], p["lat"]) for p in w["geometry"]]) for w in ways]

    # Split the box by the coastline into faces.
    clipped = [g for g in (line.intersection(bb) for line in lines) if not g.is_empty]
    faces = list(polygonize(unary_union(clipped + [bb.boundary])))

    # OpenStreetMap draws coastline with land on the left: a face is land when its inner
    # point lies left of the nearest coastline segment.
    segments = [seg for line in lines for seg in zip(line.coords, list(line.coords)[1:])]
    seg_lines = [LineString(seg) for seg in segments]
    tree = STRtree(seg_lines)
    land = []
    for face in faces:
        p = face.representative_point()
        (x1, y1), (x2, y2) = segments[tree.nearest(p)]
        if (x2 - x1) * (p.y - y1) - (y2 - y1) * (p.x - x1) > 0:
            land.append(face)

    merged = unary_union(land).simplify(TOLERANCE, preserve_topology=True)
    polys = [g for g in getattr(merged, "geoms", [merged]) if g.area > MIN_AREA]
    land_union = unary_union(polys)

    # The shoreline alone: polygon edges minus the clip box edges.
    coast = land_union.boundary.difference(bb.boundary.buffer(1e-7))
    coast_lines = [g for g in getattr(coast, "geoms", [coast]) if g.length > 0]

    if not polys:
        fail("no land polygons")
    for g in polys:
        if g.is_empty or not g.is_valid:
            fail("a land polygon is empty or invalid")
        if not bb.buffer(1e-9).contains(g):
            fail("a land polygon leaves the clip box")
    if not coast_lines:
        fail("no shoreline")
    flooded = [name for name, (lon, lat) in SEA_PROBES.items() if land_union.contains(Point(lon, lat))]
    if flooded:
        fail(f"open water came out as land ({', '.join(flooded)}): the coastline download is incomplete")

    stops = json.load(open(bundle, encoding="utf-8"))["snapshot"]["stops"]
    off = [s for s in stops if not land_union.buffer(STOP_MARGIN).contains(Point(s["lon"], s["lat"]))]
    piers = [f"{s['mode']}:{s['name']}" for s in off if s["mode"] == "ferry"]
    wet = [f"{s['mode']}:{s['name']}" for s in off if s["mode"] != "ferry"]
    if wet:
        fail(f"{len(wet)} non-ferry stops lie off the land: {wet}")
    print(f"land polygons {len(polys)}; ferry piers at the water's edge: {piers}")

    def ring(coords):
        return [[round(x, 5), round(y, 5)] for x, y in coords]

    features = [
        {
            "type": "Feature",
            "properties": {"kind": "land"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [ring(g.exterior.coords)] + [ring(i.coords) for i in g.interiors],
            },
        }
        for g in polys
    ]
    features.append(
        {
            "type": "Feature",
            "properties": {"kind": "coast"},
            "geometry": {"type": "MultiLineString", "coordinates": [ring(line.coords) for line in coast_lines]},
        }
    )
    metadata = {
        "source": "OpenStreetMap natural=coastline via the Overpass API",
        "license": "ODbL-1.0",
        "attribution": "© OpenStreetMap contributors",
        "osmTimestamp": timestamp,
        "query": QUERY,
        "transform": TRANSFORM,
        "clipBox": [W, S, E, N],
        "validation": {
            "status": "passed",
            "landPolygons": len(polys),
            "stopsChecked": len(stops),
            "seaProbes": list(SEA_PROBES),
            "ferryPiersAtWaterEdge": piers,
        },
    }
    collection = {"type": "FeatureCollection", "metadata": metadata, "features": features}
    for feature in features:
        for ring in [c for c in (feature["geometry"]["coordinates"])]:
            for lon, lat in ring:
                if not (W - 1e-6 <= lon <= E + 1e-6 and S - 1e-6 <= lat <= N + 1e-6):
                    fail("an output coordinate leaves the clip box")
    # Write beside the target and rename, so a failure never leaves a half-written asset.
    tmp = f"{out}.tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(collection, f, separators=(",", ":"))
    os.replace(tmp, out)


if __name__ == "__main__":
    main(*sys.argv[1:4])
