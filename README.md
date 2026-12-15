# Terravo · Field Atlas

[Launch Terravo](https://terravo-landinspector.harmoniousbarn128.chatgpt.site) · [Editable Figma study](https://www.figma.com/design/zbYjRqfngEhY8SHoB60ZWv)

[First version feature review and service limits](docs/first-version.md) · [Nearby places](https://terravo-landinspector.harmoniousbarn128.chatgpt.site/#/surroundings) · [Safety check](https://terravo-landinspector.harmoniousbarn128.chatgpt.site/#/safety-quick)

The public edition runs in the browser. Draw or import a simple polygon, measure edges, compare nine setbacks, and save two revisions to see their intersection, symmetric difference and intersection-over-union. The landing example is fictional. The map requests tiles from OpenStreetMap. If you opt in to a nearby search, the browser sends the centre and radius to Overpass. Clearing site data removes saved cases. Download evidence first.

To reproduce the public edition, run the following inside frontend with Node 22 or later.

```sh
npm ci
node field.test.mjs
npm run build -- --mode field
npm run preview
```

The default development build below uses the Python API and server-side cases. The overlay comparison is available in field mode. The historical dashboard is retained for research and is outside the public workflow.


## LandInspector TerraScope

LandInspector TerraScope is an evidence-first parcel inspection prototype. Its primary working feature is the **Parcel Evidence Workspace**: select a polygon on a map (or import GeoJSON), calculate its area and perimeter, optionally query mapped facilities through OpenStreetMap, then save, compare and export parcel investigations. It does not invent risk scores or claim to certify land ownership.

## Terravo · Setback lab

Open **Parcel workspace → Setback lab** with an empty canvas to try the fictional example. Switch from 3 m to 5 m. The narrow connection disappears and the remaining area splits in two. Draw, import or reopen a parcel in Explore to repeat the analysis on your own boundary. Clear the canvas to restore the example.

The lab calls `POST /api/parcel/setbacks` with the same latitude/longitude pairs and optional bearer token as the analysis endpoint. It never requests nearby facilities or saves a case. Export all nine scenarios as one GeoJSON FeatureCollection for GIS use. Each nonempty feature is a MultiPolygon in longitude/latitude order. A collapsed interior has null geometry.

Shapely applies a negative buffer in a local metre plane, with 16 segments per quarter circle. The distances are hypothetical and uniform. Results exclude zoning, easements, road access and terrain. Only single simple input polygons without holes are supported. Reinstall requirements-web.txt when upgrading.

## Getting started

Use **Python 3.11+** and **Node.js 22+**. Clone the repository and run:

```bash
python -m pip install -r requirements-web.txt
python -m uvicorn api:app --app-dir ml-backend --host 127.0.0.1 --port 8000
```

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open **http://localhost:3000/parcel-workspace**. The landing page is at `http://localhost:3000/`. All readouts in the new workspace are based on user-entered polygon coordinates and, when requested, real OpenStreetMap data. If OSM is not reachable, the workspace continues to return actual geometry and marks the external result **unavailable**.

For a single-host container deployment:

```bash
# PowerShell: $env:LANDINSPECTOR_ACCESS_TOKEN = '<strong-random-value>'
# Bash: export LANDINSPECTOR_ACCESS_TOKEN='<strong-random-value>'
docker compose up --build -d
```

Access **http://localhost:8000** (for local development only). Enter the token in the workspace when prompted. Docker Compose binds to loopback by default; add an HTTPS reverse proxy and complete a security review before remote publication.

## Working workflow

1. Click the map to add at least three vertices, enter coordinates manually or import a GeoJSON polygon.
2. **Analyze parcel** validates geography, calculates area and perimeter, and optionally attempts an Overpass query for mapped schools, hospitals and other points of interest.
3. Read the source availability/limitations; unavailable data is not reported as zero.
4. **Save case** persists the investigation in server-side SQLite; reopen, compare selected areas, or delete a case.
5. Download the original polygon as GeoJSON and the full report as JSON, or print the report.

The site has a redesigned responsive TerraScope home page and a dedicated field-intelligence workspace. Figma source: https://www.figma.com/design/rdS79TUBD2FiP2B3Cplrib

## Endpoints

- `GET /health` for readiness
- `GET /api/parcel/health` for parcel readiness
- `POST /api/parcel/analyze` for actual polygon geometry and optional mapped context
- `GET/POST /api/parcel/cases`, `GET/DELETE /api/parcel/cases/{id}` for the saved-case workflow

An optional `LANDINSPECTOR_ACCESS_TOKEN` bearer token protects the parcel API. For local development it may be unset. For Docker Compose it is required. Avoid storing credentials in Git, and use HTTPS for any non-local deployment.

## Tests

```bash
python -m unittest discover -s tests -v
cd frontend && npm ci && npm run build
```

GitHub Actions runs those checks. See `docs/TERRASCOPE_RUNBOOK.md` for operational details.

## Important limitations

The project uses **OpenStreetMap user-contributed data** for optional mapped surroundings. These data can be missing or outdated; an empty response does not prove that facilities are absent. Polygon area uses a local geometric approximation, not a government survey. The project does not provide title verification, zoning approval, guaranteed investment returns or certified public-safety assessments. The historical fixed-image `POST /analyze` endpoint was **retired (HTTP 410)** because it had produced responses from unrelated local sample photos. Other older research pages remain experimental, and some require separate APIs or third-party credentials; do not treat them as verified professional findings.

The original research code remains available as a reference. No proprietary or paid external data service is necessary for the new core parcel geometry functionality.

## Course submission

Software Engineering Lab Assessment 2 materials include a proposed schedule, Gantt chart, PERT, activity network, CPM, staff allocation and COCOMO. Those estimates are **planning exercises**, not claims that the development team actually spent that duration or salary.
## Terravo 3 · Parcel planning

Choose **Enter dimensions** for a rectangle at the current map centre, or draw or import your own polygon. The draft boundary survives navigation in the same tab. Use **Save case** to keep a named copy on the device. The public build keeps the active screens independent of the experimental dashboard.

- **Divide land** clips the measured polygon into 2–8 equal-area bands with a binary search on cumulative area. Change orientation to compare layouts. Disconnected lots are flagged. The export is a multi-feature GIS file, separate from the single-polygon importer.
- **Cost & fencing** uses your quotes, other charges and gate openings. It does not fetch prices.
- **Area converter** supports eight units, including grounds, cents and gunthas.
- **Survey export** lists initial bearings clockwise from north, distances and vertices in CSV. These local approximations are for planning only.

Run `node field.test.mjs` from frontend to verify rectangle rotation, unit conversion, cost arithmetic, both cutting directions, multipart lots and overlap.

## Terravo 4 · Field notebook

In the [public workspace](https://terravo-landinspector.harmoniousbarn128.chatgpt.site/#/parcel-workspace?view=book), record a visit date, mark five inspection items and enter observations. Open Cost & fencing to enter rates, then return to the notebook. Each revision stores its own notes and quotes. Older cases reopen with a blank checklist and zero rates.

Use Export field file to transfer a single draft. This JSON contains the boundary, title, notes, checklist, date and rates. Import validates them and recalculates geometry and cost before replacing the draft. Files contain location details in plain text. Keep them private. External facility observations are separate and can be exported from Explore parcel.

Run the notebook locally with **npm run dev -- --mode field** in frontend. The server-backed edition keeps its existing geometry and case API. [Editable draw.io diagrams](docs/Terravo.drawio) include the notebook workflow.
