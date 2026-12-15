"""LandInspector API entry point.

Primary /api/parcel endpoints use real polygon input, optional OSM lookups and
SQLite saved cases. The former fixed-image /analyze endpoint is retired rather
than returning predictions from unrelated sample pictures.
"""
from pathlib import Path
import os
import sys
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
for folder in (HERE,ROOT,ROOT/"Safety"):
    if str(folder) not in sys.path:
        sys.path.insert(0,str(folder))

from parcel_service import router as parcel_router

app=FastAPI(title="LandInspector TerraScope API",version="2.0.0")
app.include_router(parcel_router)

# Preserve the existing analytical modules when their dependencies are installed.
from Safety.main import router as safety_router
from surroundings.main import router as surroundings_router
app.include_router(safety_router)
app.include_router(surroundings_router)

default_origins="http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173"
origins=[x.strip() for x in os.getenv("LANDINSPECTOR_ALLOWED_ORIGINS",default_origins).split(",") if x.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=False,
                   allow_methods=["GET","POST","DELETE"],allow_headers=["Content-Type","Authorization"])

@app.get("/health")
def health():
    return {"ok":True,"name":"LandInspector TerraScope","evidence_engine":"real boundary geometry",
            "demo_data":False,"external_data":"optional, may be unavailable"}

@app.post("/analyze",status_code=410)
def legacy_fixed_image_analysis_retired():
    raise HTTPException(status_code=410,detail=(
        "The older image-analysis endpoint used fixed test.jpg, old.jpg and new.jpg files "
        "rather than imagery for the selected parcel. It has been retired to prevent "
        "misleading results. Use POST /api/parcel/analyze with actual polygon coordinates."))

# The Docker build places a real Vite bundle here. Serve it from the same host
# as the API so no hardcoded localhost endpoint is needed in production.
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
DIST=ROOT/"frontend"/"dist"
if DIST.exists() and (DIST/"index.html").exists():
    if (DIST/"assets").exists():
        app.mount("/assets",StaticFiles(directory=DIST/"assets"),name="frontend-assets")

    @app.get("/favicon.svg",include_in_schema=False)
    def favicon():
        path=DIST/"favicon.svg"
        if not path.exists():
            raise HTTPException(status_code=404,detail="Not found")
        return FileResponse(path,media_type="image/svg+xml")

    @app.get("/{path:path}",include_in_schema=False)
    def frontend_app(path:str):
        if path.startswith(("api/","assets/")):
            raise HTTPException(status_code=404,detail="Route not found")
        # React-router handles actual page paths client-side.
        return FileResponse(DIST/"index.html",media_type="text/html")
