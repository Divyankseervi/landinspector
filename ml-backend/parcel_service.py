"""Parcel evidence API. Geometry works without third-party services.

External OpenStreetMap features are never substituted with dummy data.
Set LANDINSPECTOR_ACCESS_TOKEN to restrict the workspace endpoints.
"""
from __future__ import annotations
import json
import os
import secrets
import sqlite3
from contextlib import closing
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib import request as urlrequest
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field

from parcel_core import ParcelError, describe_parcel, haversine_m, report_snapshot

router=APIRouter(prefix="/api/parcel",tags=["Parcel Evidence"])
DB_PATH=Path(os.environ.get("LANDINSPECTOR_DB",str(Path(__file__).resolve().parent.parent/"data"/"parcels.sqlite3")))
OSM_ENDPOINTS=("https://overpass.kumi.systems/api/interpreter",
               "https://overpass-api.de/api/interpreter")

class GeometryRequest(BaseModel):
    coordinates:list[list[float]]=Field(min_length=3,max_length=100)
    include_osm:bool=True
    radius_m:int=Field(default=1200,ge=200,le=3000)

class CaseRequest(GeometryRequest):
    title:str=Field(min_length=3,max_length=100)

def auth(authorization:str|None=Header(default=None)):
    required=os.environ.get("LANDINSPECTOR_ACCESS_TOKEN","")
    if required and not secrets.compare_digest(authorization or "",f"Bearer {required}"):
        raise HTTPException(status_code=401,detail="Valid bearer token required.")

def _db():
    DB_PATH.parent.mkdir(parents=True,exist_ok=True)
    con=sqlite3.connect(str(DB_PATH),timeout=10)
    con.row_factory=sqlite3.Row
    con.execute("PRAGMA busy_timeout=10000")
    con.execute("""CREATE TABLE IF NOT EXISTS parcel_cases (
     id TEXT PRIMARY KEY, title TEXT NOT NULL, created_at TEXT NOT NULL,
     coordinates_json TEXT NOT NULL, report_json TEXT NOT NULL)""")
    con.commit()
    return con

def nearby_osm(lat,lon,radius):
    """Return mapped points; empty list means successful empty OSM result only."""
    query=f'''[out:json][timeout:15];(
       nwr(around:{radius},{lat:.7f},{lon:.7f})["amenity"~"^(hospital|clinic|school|college|university|pharmacy|police|fire_station|bank|marketplace|restaurant)$"];
       nwr(around:{radius},{lat:.7f},{lon:.7f})["shop"~"^(supermarket|convenience)$"];
       nwr(around:{radius},{lat:.7f},{lon:.7f})["leisure"="park"];
    );out center tags 120;'''
    errors=[]
    for endpoint in OSM_ENDPOINTS:
        try:
            data=urlencode({"data":query}).encode("utf-8")
            req=urlrequest.Request(endpoint,data=data,headers={"User-Agent":"LandInspector-TerraScope/1.0 academic parcel assessment","Content-Type":"application/x-www-form-urlencoded"})
            with urlrequest.urlopen(req,timeout=18) as resp:
                payload=json.loads(resp.read(2_000_000).decode("utf-8"))
            if not isinstance(payload,dict) or not isinstance(payload.get("elements"),list):
                raise ValueError("Unexpected Overpass response")
            items=[]
            for element in payload["elements"]:
                c=element.get("center") or element
                plat,plon=c.get("lat"),c.get("lon")
                if not isinstance(plat,(float,int)) or not isinstance(plon,(float,int)):
                    continue
                tags=element.get("tags") or {}
                kind=tags.get("amenity") or tags.get("shop") or tags.get("leisure") or "other"
                dist=haversine_m((lat,lon),(plat,plon))
                if dist>radius+100:
                    continue
                items.append({"id":f'{element.get("type","")}/{element.get("id","")}',
                              "name":str(tags.get("name") or "Unnamed mapped feature")[:120],
                              "category":str(kind)[:60],
                              "distance_m":round(dist),
                              "lat":round(plat,7),"lon":round(plon,7)})
            items.sort(key=lambda x:x["distance_m"])
            return items[:120], "available",None
        except (OSError,ValueError,KeyError,TimeoutError,HTTPError,URLError) as exc:
            errors.append(type(exc).__name__)
    return None, "unavailable","OpenStreetMap data could not be reached; mapped facilities have not been assessed."

def _analyze(coordinates, include_osm, radius_m):
    try:
        geometry=describe_parcel(coordinates)
    except ParcelError as err:
        raise HTTPException(status_code=422,detail=str(err)) from err
    if include_osm:
        center=geometry["centroid"]
        facilities, status, warning=nearby_osm(center["lat"],center["lon"],radius_m)
    else:
        facilities,status,warning=None,"not_requested","Nearby feature lookup was not requested."
    report=report_snapshot(geometry,facilities,status,warning)
    report["radius_m"]=radius_m if include_osm else None
    report["facility_count"]=len(facilities) if facilities is not None else None
    report["count_is_complete"]=False if facilities is not None else None
    return report

@router.get("/health")
def health(_:None=Depends(auth)):
    return {"ok":True,"persistence":"sqlite","external_source":"OpenStreetMap / Overpass when requested",
            "external_data_guaranteed":False}

@router.post("/analyze")
def analyze(payload:GeometryRequest,_:None=Depends(auth)):
    return _analyze(payload.coordinates,payload.include_osm,payload.radius_m)

@router.get("/cases")
def list_cases(_:None=Depends(auth),limit:int=Query(default=30,ge=1,le=100)):
    with closing(_db()) as con, con:
        rows=con.execute("SELECT id,title,created_at,report_json FROM parcel_cases ORDER BY created_at DESC,id DESC LIMIT ?",(limit,)).fetchall()
    return [{"id":r["id"],"title":r["title"],"created_at":r["created_at"],
             "area_m2":json.loads(r["report_json"])["geometry"]["area_m2"]} for r in rows]

@router.post("/cases",status_code=201)
def save_case(payload:CaseRequest,_:None=Depends(auth)):
    report=_analyze(payload.coordinates,payload.include_osm,payload.radius_m)
    item_id=uuid.uuid4().hex
    created_at=datetime.now(timezone.utc).isoformat(timespec="seconds")
    with closing(_db()) as con, con:
        con.execute("INSERT INTO parcel_cases VALUES (?,?,?,?,?)",
                    (item_id,payload.title.strip(),created_at,
                     json.dumps(payload.coordinates,separators=(",",":")),
                     json.dumps(report,separators=(",",":"))))
        con.commit()
    return {"id":item_id,"title":payload.title.strip(),"created_at":created_at,"report":report}

@router.get("/cases/{item_id}")
def get_case(item_id:str,_:None=Depends(auth)):
    if len(item_id)!=32 or not all(c in "0123456789abcdef" for c in item_id):
        raise HTTPException(status_code=404,detail="Case not found")
    with closing(_db()) as con, con:
        row=con.execute("SELECT * FROM parcel_cases WHERE id=?",(item_id,)).fetchone()
    if not row:raise HTTPException(status_code=404,detail="Case not found")
    return {"id":row["id"],"title":row["title"],"created_at":row["created_at"],
            "coordinates":json.loads(row["coordinates_json"]),
            "report":json.loads(row["report_json"])}

@router.delete("/cases/{item_id}")
def delete_case(item_id:str,_:None=Depends(auth)):
    if len(item_id)!=32 or not all(c in "0123456789abcdef" for c in item_id):
        raise HTTPException(status_code=404,detail="Case not found")
    with closing(_db()) as con, con:
        cursor=con.execute("DELETE FROM parcel_cases WHERE id=?",(item_id,))
        con.commit()
    if cursor.rowcount==0:raise HTTPException(status_code=404,detail="Case not found")
    return {"deleted":True}

@router.post("/setbacks")
def setback_analysis(payload: GeometryRequest, _: None = Depends(auth)):
    from setbacks import scenarios
    try:
        return scenarios(payload.coordinates)
    except ParcelError as err:
        raise HTTPException(status_code=422, detail=str(err)) from err
