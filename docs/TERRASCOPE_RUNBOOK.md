# TerraScope: build, use and deploy

**Status:** evidence-oriented academic land inspection prototype. It is not a land-registry verifier or cadastral survey. The existing 'safety', 'ROI' and historical NDVI pages are *legacy experimental modules*. The primary supported workflow is the new Parcel Evidence Workspace.

## Local development

Requires Python 3.11+ and Node 22+. From repository root:

```bash
python -m pip install -r requirements-web.txt
python -m uvicorn api:app --app-dir ml-backend --host 127.0.0.1 --port 8000
# In a second terminal:
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000/parcel-workspace. Clicking the map creates a polygon. You can also type points or import GeoJSON. Use **Analyze parcel** to calculate real geometry. The app asks OpenStreetMap Overpass for mapped facilities only when the checkbox is enabled. Source errors are explicitly reported, and there is no fabricated fallback data. **Save case** writes to SQLite; reopen or delete from Saved cases.

## Container deployment

```bash
# Linux/macOS:
export LANDINSPECTOR_ACCESS_TOKEN="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')"
docker compose up --build -d
```

The server then serves the built frontend and API from **http://localhost:8000**. Open `/parcel-workspace`. Enter the same bearer token in the Workspace's access-token field. The token remains in browser session storage, not in your repository. Docker Compose refuses to start without a configured token. Use a TLS reverse proxy and properly restrict network access for public deployment; the Compose default publishes port 8000 on all interfaces, so for a local-only deployment change the mapping to `127.0.0.1:8000:8000`. Never expose this academic prototype without access controls, TLS, and security review.

## API contracts

- `GET /health`: backend status
- `GET /api/parcel/health`: geometry service readiness
- `POST /api/parcel/analyze`: `{"coordinates":[[lat,lon],...],"include_osm":false,"radius_m":1200}`
- `POST /api/parcel/cases`: same request plus title; saved SQLite report
- `GET /api/parcel/cases`: list saved reports
- `GET /api/parcel/cases/{id}`: retrieve a report
- `DELETE /api/parcel/cases/{id}`: remove an entry

All `/api/parcel` endpoints require `Authorization: Bearer <token>` when `LANDINSPECTOR_ACCESS_TOKEN` is set. No token needed when the variable is unset for localhost development.

## Honest interpretation

- Polygon input from the user: known source; no claim of legal ownership.
- Area: projected shoelace approximation, bounded to roughly neighbourhood-scale parcels; verify in a cadastral survey before legal use.
- Perimeter: haversine distances along polygon edges.
- OSM observations: near selected parcel; crowdsourced data may be incomplete, delayed or absent.
- No satellite-based NDVI is calculated for this selected parcel, no crime prediction and no guaranteed ROI; the legacy image endpoint was deliberately retired because it processed hard-coded images.

## Tests

```bash
python -m unittest discover -s tests -v
cd frontend && npm ci && npm run build
```

CI runs the same checks on Python 3.12 and Node 22. Connectivity to OSM is not required for unit tests.

## Design and coursework

Figma: https://www.figma.com/design/rdS79TUBD2FiP2B3Cplrib

Assessment planning schedule, PERT, Gantt, activity network, CPM, staffing and COCOMO use *documented planning assumptions*, not fictional historic project records. See the separate assessment report.
