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

The script prints how many stops fall outside the land (with a small margin). Ferry piers at
the water's edge may appear there; any other stop means the clip box or the data is wrong.
"""

import json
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


def main(src: str, bundle: str, out: str) -> None:
    bb = box(W, S, E, N)
    ways = [w for w in json.load(open(src, encoding="utf-8"))["elements"] if w["type"] == "way"]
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

    stops = json.load(open(bundle, encoding="utf-8"))["snapshot"]["stops"]
    wet = [f"{s['mode']}:{s['name']}" for s in stops if not land_union.buffer(0.0006).contains(Point(s["lon"], s["lat"]))]
    print(f"land polygons {len(polys)}; stops off land {len(wet)}: {wet}")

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
    with open(out, "w", encoding="utf-8") as f:
        json.dump({"type": "FeatureCollection", "features": features}, f, separators=(",", ":"))


if __name__ == "__main__":
    main(*sys.argv[1:4])
