# Terravo first version review

Baseline: keshavjjwala/Terravo at cfd6bad. The public build uses hash routing. The previous build registered only the workspace and a catch-all landing page. These are the entry points in the field build.

| Original entry | Field build | Data and differences |
| --- | --- | --- |
| / | Atlas and /original | The original landing page, sections and feature links are available from Original Terravo. |
| /dashboard | Explore parcel | Street and satellite layers, map selection, undo, editing, measurement, analyse, cases, reports, exports and links to the dedicated tools. The original polygon drawing and deletion controls are also available in verification. |
| /surroundings | Nearby places and Land use | Point, parcel or map selection. Category totals, dominant category, map markers, search, distance, directions, evidence export and eight use profiles. Each profile lists its reasons and next field check. Ranking uses coverage with mean nearest distance to break ties. |
| /safety and /safety-quick | Safety check | Quick coordinates or parcel. Police, hospital, fire and clinic coverage, incident headline search, follow-up checklist and the original experimental score when both sources have observations. Missing coverage stays unknown. |
| /verify-land and /consistency-check | Document check | Survey number, state, declared use, upload preview, NDVI, comparison, flags, integrity snapshot and SHA-256 hash. The record file is sample data. Attachments are previews only. Hashing does not prove title or publish to a blockchain. |
| /land-verification | Land analysis | Polygon or coordinates, vegetation, weather and soil inputs, classification, consistency, compatibility and risk. Weather fields are editable. An optional Open-Meteo lookup is available on Nearby places. |
| /roi-analysis | ROI analysis | Price, fees, annual change, income, holding period, 5 and 10 year comparison, sale value, net return and JSON. The original growth and momentum model can be explored separately with explicit input assumptions. |

## Original dashboard and service dependencies

The original dashboard expected a land trust percentage and flood, drought and soil scores which the original /analyze response did not supply. That handler ran classification and suitability on test.jpg and compared old.jpg and new.jpg independently of the drawn location. The public app uses uploaded aligned images for change and colour classification, separate red and near-infrared bands for computed NDVI, and manual hazard evidence under Safety. The green tint in the original map is labelled as a visual effect. Soil estimates in the verification lab are rules applied to entered data. No default trust percentage, automated parcel hazard assessment or legal land-use certification is provided.

The original React components, ROI engine, safety, satellite and surroundings service source remain in the repository. The static build does not provide a Python or Node server, server credentials, automatic satellite acquisition, Gemini advice, government registry access or automated market forecasts. The retired fixed-image endpoint remains disabled. The site offers explainable checks and projection scenarios locally. These are functional alternatives with different outputs.

## Reproduction

Run node field.test.mjs and npm run build -- --mode field in frontend. The new tests cover deduplication, distance filtering, absent signals, rate compounding and the map fallback. Browser checks used Chromium at 1440 and 390 CSS pixels. They exercised original routes, both forms, offline observations, export, a synthetic pixel pair and parcel workflows. Live requests depend on network access.

Scans request the selected coordinates and radius from Overpass. If both queries fail, the browser requests a small OpenStreetMap bounding box and limits coverage to 500 m. The fallback uses nodes and average way vertices and omits relations without centres. Source and coverage accompany each result. OpenStreetMap data © OpenStreetMap contributors under ODbL. Optional weather sends the point to Open-Meteo. News sends a typed city to GDELT. Directions links open Google Maps. No API secrets belong in the public bundle.
