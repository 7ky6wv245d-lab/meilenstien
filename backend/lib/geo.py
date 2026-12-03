"""Berlin's 12 districts (Bezirke): GeoJSON for the impact map + point-in-polygon for dropped pins."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Optional

_FILE = Path(__file__).parent.parent / "data" / "bezirke.geojson"


def _round(coords):
    if isinstance(coords[0], (int, float)):
        return [round(coords[0], 5), round(coords[1], 5)]
    return [_round(c) for c in coords]


@lru_cache(maxsize=1)
def geojson() -> dict:
    raw = json.loads(_FILE.read_text())
    features = []
    for f in raw["features"]:
        g = f["geometry"]
        features.append({"type": "Feature", "properties": {"name": f["properties"]["name"]},
                         "geometry": {"type": g["type"], "coordinates": _round(g["coordinates"])}})
    return {"type": "FeatureCollection", "features": features}


def _polygons(geometry: dict) -> list:
    return geometry["coordinates"] if geometry["type"] == "MultiPolygon" else [geometry["coordinates"]]


def _in_ring(lng: float, lat: float, ring: list) -> bool:
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i][0], ring[i][1]
        xj, yj = ring[j][0], ring[j][1]
        if (yi > lat) != (yj > lat) and lng < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def district_at(lat: float, lng: float) -> Optional[str]:
    for f in geojson()["features"]:
        for poly in _polygons(f["geometry"]):
            if _in_ring(lng, lat, poly[0]) and not any(_in_ring(lng, lat, hole) for hole in poly[1:]):
                return f["properties"]["name"]
    return None


@lru_cache(maxsize=16)
def centroid(name: str) -> tuple[float, float]:
    """Vertex mean of the district's largest outer ring — good enough to place a crest."""
    for f in geojson()["features"]:
        if f["properties"]["name"] == name:
            ring = max((poly[0] for poly in _polygons(f["geometry"])), key=len)
            return round(sum(p[1] for p in ring) / len(ring), 5), round(sum(p[0] for p in ring) / len(ring), 5)
    return 52.52, 13.405


@lru_cache(maxsize=1)
def districts() -> list[str]:
    return [f["properties"]["name"] for f in geojson()["features"]]


def resolve(district: Optional[str], lat: Optional[float], lng: Optional[float]) -> tuple[Optional[str], Optional[float], Optional[float]]:
    """A dropped pin wins (its district is computed); otherwise a picked district must be one of the 12."""
    if lat is not None and lng is not None:
        found = district_at(lat, lng)
        if found:
            return found, lat, lng
        return (district if district in districts() else None), None, None  # pin outside Berlin is ignored
    return (district if district in districts() else None), None, None
