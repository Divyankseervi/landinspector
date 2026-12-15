"""Uniform inward offsets in the same local metre plane as the parcel report."""
import math
from shapely.geometry import Polygon
from parcel_core import EARTH_M, ParcelError, describe_parcel, validate_ring


def scenarios(coordinates):
    ring = validate_ring(coordinates)
    report = describe_parcel(coordinates)
    lat = sum(p[0] for p in ring) / len(ring)
    lon = sum(p[1] for p in ring) / len(ring)
    dy = math.radians(1) * EARTH_M
    dx = dy * math.cos(math.radians(lat))
    shape = Polygon([((x - lon) * dx, (y - lat) * dy) for y, x in ring])
    if not shape.is_valid or abs(lat) > 85:
        raise ParcelError("Use a simple parcel between 85° S and 85° N.")

    def feature(distance):
        inset = shape.buffer(-distance, quad_segs=16) if distance else shape
        parts = [] if inset.is_empty else list(getattr(inset, "geoms", [inset]))
        def geographic(boundary):
            return [[lon + x / dx, lat + y / dy] for x, y in boundary.coords]
        polygons = [[geographic(p.exterior), *map(geographic, p.interiors)] for p in parts]
        return {
            "type": "Feature",
            "properties": {
                "offset_m": distance, "remaining_m2": round(inset.area, 2),
                "removed_m2": round(shape.area - inset.area, 2),
                "retained_pct": round(100 * inset.area / shape.area, 2),
                "pieces": len(parts),
            },
            "geometry": {"type": "MultiPolygon", "coordinates": polygons} if parts else None,
        }

    return {"type": "FeatureCollection", "source_area_m2": report["area_m2"],
            "method": "Local equirectangular projection, uniform inward buffer in metres. Illustrative only.",
            "features": [feature(d) for d in (0, 3, 5, 8, 10, 15, 20, 30, 50)]}
