"""Small, dependency-free parcel geometry engine.

Input is a ring of latitude/longitude pairs. Outputs are approximate surface
measurements from a local spherical projection, NOT cadastral measurements.
"""
from __future__ import annotations
import math
from datetime import datetime, timezone

EARTH_M = 6371008.8


class ParcelError(ValueError):
    pass


def _orientation(a, b, c):
    return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])


def _on_segment(a, b, c):
    return (min(a[0], b[0]) <= c[0] <= max(a[0], b[0])
            and min(a[1], b[1]) <= c[1] <= max(a[1], b[1]))


def _intersects(a, b, c, d):
    eps = 1e-11
    o1, o2, o3, o4 = [_orientation(*p) for p in ((a,b,c),(a,b,d),(c,d,a),(c,d,b))]
    if ((o1 > eps and o2 < -eps) or (o1 < -eps and o2 > eps)) and ((o3 > eps and o4 < -eps) or (o3 < -eps and o4 > eps)):
        return True
    return ((abs(o1) <= eps and _on_segment(a,b,c)) or
            (abs(o2) <= eps and _on_segment(a,b,d)) or
            (abs(o3) <= eps and _on_segment(c,d,a)) or
            (abs(o4) <= eps and _on_segment(c,d,b)))


def validate_ring(coordinates):
    if not isinstance(coordinates, list) or not 3 <= len(coordinates) <= 100:
        raise ParcelError("Provide between 3 and 100 boundary points.")
    ring = []
    for i, pair in enumerate(coordinates):
        if not isinstance(pair, (list, tuple)) or len(pair) != 2:
            raise ParcelError(f"Point {i+1} must be [latitude, longitude].")
        if isinstance(pair[0], bool) or isinstance(pair[1], bool):
            raise ParcelError("Coordinates must be numbers.")
        try:
            lat, lon = float(pair[0]), float(pair[1])
        except (ValueError, TypeError, OverflowError):
            raise ParcelError(f"Point {i+1} must contain numeric coordinates.") from None
        if not (math.isfinite(lat) and math.isfinite(lon) and -90 <= lat <= 90 and -180 <= lon <= 180):
            raise ParcelError(f"Point {i+1} is outside geographic bounds.")
        ring.append((lat,lon))
    if ring[-1] == ring[0]:
        ring.pop()
    if len(ring) < 3 or len(set(ring)) < 3 or len(ring) != len(set(ring)):
        raise ParcelError("Parcel boundary must contain at least three distinct, non-repeated points.")
    if max(p[0] for p in ring)-min(p[0] for p in ring) > 1.0 or max(p[1] for p in ring)-min(p[1] for p in ring) > 1.0:
        raise ParcelError("Parcel boundary is too large for the local area approximation (max 1 degree span).")
    # Check nonadjacent edges for crossings, including collinear overlap.
    n=len(ring)
    for i in range(n):
        for j in range(i+1,n):
            if j == i+1 or (i == 0 and j == n-1):
                continue
            a,b=ring[i],ring[(i+1)%n]; c,d=ring[j],ring[(j+1)%n]
            if _intersects((a[1],a[0]),(b[1],b[0]),(c[1],c[0]),(d[1],d[0])):
                raise ParcelError("The polygon crosses itself. Edit the boundary points.")
    return ring


def haversine_m(a, b):
    lat1, lon1 = map(math.radians,a); lat2, lon2 = map(math.radians,b)
    delta_lat=lat2-lat1; delta_lon=lon2-lon1
    v=math.sin(delta_lat/2)**2+math.cos(lat1)*math.cos(lat2)*math.sin(delta_lon/2)**2
    return 2*EARTH_M*math.asin(min(1,math.sqrt(v)))


def describe_parcel(coordinates):
    ring=validate_ring(coordinates)
    center_lat=sum(p[0] for p in ring)/len(ring)
    center_lon=sum(p[1] for p in ring)/len(ring)
    ref=math.radians(center_lat)
    xy=[(EARTH_M*math.radians(lon-center_lon)*math.cos(ref),EARTH_M*math.radians(lat-center_lat)) for lat,lon in ring]
    cross_sum=sum(xy[i][0]*xy[(i+1)%len(xy)][1]-xy[(i+1)%len(xy)][0]*xy[i][1] for i in range(len(xy)))
    area=abs(cross_sum)/2
    if area < 1.0:
        raise ParcelError("Parcel area must be at least 1 square metre.")
    perimeter=sum(haversine_m(ring[i],ring[(i+1)%len(ring)]) for i in range(len(ring)))
    if area>150_000_000:
        raise ParcelError("Parcel exceeds the maximum supported area of 150 km².")
    edges=[haversine_m(ring[i],ring[(i+1)%len(ring)]) for i in range(len(ring))]
    width=max(p[0] for p in xy)-min(p[0] for p in xy)
    height=max(p[1] for p in xy)-min(p[1] for p in xy)
    compactness=4*math.pi*area/(perimeter**2)
    closed=[[lon,lat] for lat,lon in ring];closed.append(closed[0])
    return {
        "centroid":{"lat":round(center_lat,7),"lon":round(center_lon,7)},
        "area_m2":round(area,2),
        "area_hectares":round(area/10_000,4),
        "area_acres":round(area/4046.8564224,4),
        "perimeter_m":round(perimeter,2),
        "geojson":{"type":"Feature","properties":{},"geometry":{"type":"Polygon","coordinates":[closed]}},
        "boundary_points":len(ring),
        "shape_metrics":{"compactness":round(min(1,compactness),4),"east_west_m":round(width,2),"north_south_m":round(height,2),"longest_edge_m":round(max(edges),2),"shortest_edge_m":round(min(edges),2),"edge_lengths_m":[round(e,2) for e in edges],"bounding_box_fill_pct":round(100*area/(width*height),2)},
        "method":"Local equirectangular area approximation; haversine perimeter.",
        "limitations":["Approximate measurements only. Not a legal survey or title verification.",
                       "Centroid is the arithmetic mean of boundary vertices, not the area-weighted centroid."]
    }


def report_snapshot(geometry, facilities=None, availability="not_requested", warning=None):
    return {
        "version":"1.0",
        "created_at":datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "geometry":geometry,
        "facilities":facilities if facilities is not None else [],
        "external_data_status":availability,
        "external_data_warning":warning,
        "sources":[{"name":"User-entered or drawn polygon","description":"Geometric input is supplied by the user."}] +
                  ([{"name":"OpenStreetMap contributors via Overpass API",
                     "url":"https://www.openstreetmap.org/copyright",
                     "description":"Crowdsourced mapped facilities; not exhaustive or verified."}]
                   if availability=="available" else []),
        "disclaimer":"Analytical aid only. Not a cadastral survey, title check, safety certification or investment recommendation."
    }
