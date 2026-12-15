# Assessment 2 – TerraScope project scheduling and estimation

This planning sheet complements the editable Word report and Draw.io diagrams. **Dates, staffing and COCOMO cost are modelling assumptions, not an invoice or history of actual development.** The Assessment 2 reference PDF required a Gantt chart, PERT, activity network, CPM, staff allocation and COCOMO.

## Requirements and justification

The earlier `POST /analyze` endpoint classified fixed sample pictures regardless of the submitted parcel. TerraScope retires that endpoint (410). The supported workspace instead uses user-drawn or GeoJSON polygon coordinates, validates the shape, calculates approximate area and perimeter, optionally queries OpenStreetMap and records explicit source availability; SQLite saves reproducible investigations. No title verification, public safety certification or investment guarantee is claimed.

## Task network

| Task | Activity | O | M | P | Predecessors | Expected PERT (days) |
|---|---|---:|---:|---:|---|---:|
| A | Problem definition and scope | 3 | 4 | 6 | – | 4.17 |
| B | Requirements and evidence audit | 4 | 6 | 9 | A | 6.17 |
| C | UI design and Figma | 5 | 7 | 11 | B | 7.33 |
| D | Geometry API and validation | 6 | 9 | 14 | B | 9.33 |
| E | OSM integration and provenance | 5 | 8 | 13 | D | 8.33 |
| F | React map and report workspace | 8 | 12 | 18 | C,D | 12.33 |
| G | SQLite saved cases | 4 | 6 | 9 | D | 6.17 |
| H | Integration and UX refinement | 5 | 8 | 13 | E,F,G | 8.33 |
| I | Testing and security hardening | 6 | 9 | 14 | H | 9.33 |
| J | Deployment and documentation | 4 | 6 | 10 | I | 6.33 |

PERT expected time: `(O+4M+P)/6`. CPM uses M durations. Start date 16 December 2026, weekdays only, *ignoring holidays*. Proposed finish date 1 March 2027. **Critical path: A → B → D → F → H → I → J = 54 workdays**. Expected PERT critical path = **56.00 workdays**.

## CPM

| Activity | ES | EF | LS | LF | Slack |
|---|---:|---:|---:|---:|---:|
| A | 0 | 4 | 0 | 4 | 0 |
| B | 4 | 10 | 4 | 10 | 0 |
| C | 10 | 17 | 12 | 19 | 2 |
| D | 10 | 19 | 10 | 19 | 0 |
| E | 19 | 27 | 23 | 31 | 4 |
| F | 19 | 31 | 19 | 31 | 0 |
| G | 19 | 25 | 25 | 31 | 6 |
| H | 31 | 39 | 31 | 39 | 0 |
| I | 39 | 48 | 39 | 48 | 0 |
| J | 48 | 54 | 48 | 54 | 0 |

## Staff allocation (proposed)

Divyank Seervi: planning, geometry API, mapped-source integration, SQLite; Vidushi Negi: UI/Figma and React interaction. Requirements, integration, testing and documentation are shared. This is a **proposed** plan, not an audit of personal contributions.

## COCOMO estimation

The branch contained **7,588 physical lines** in 64 production/research Python, JavaScript and JSX files (6,752 nonblank lines), excluding dedicated test files, CSS and dependency lock files, at the time of measurement. **KLOC = 7.588** for the full repository source size model, *not the incremental TerraScope code alone*.

The reference PDF uses Intermediate COCOMO coefficients:

- Organic: a=3.2, b=1.05, c=2.5, d=0.38
- Semi-detached: a=3.0, b=1.12, c=2.5, d=0.35
- Embedded: a=2.8, b=1.20, c=2.5, d=0.32

Effort = `a × KLOC^b × EAF`, time = `c × Effort^d`. Unknown team factors are **nominal EAF=1.0**. Semi-detached (preferred for this mixed web/API/external-service application) gives approximately **29.03 person-months**, **8.13 calendar months**, **3.57 average staff**. If a purely hypothetical **₹75,000 per person-month** is applied, labour cost would be approximately **₹21.77 lakh**, *not actual spend*. An optimistic sensitivity model with the reference PDF's `0.91×0.86×0.91×0.91=0.64807106` gives approximately **18.81 person-months**, **6.98 months**. The optimistic cost drivers are not measured team facts.

The 54-workday Gantt plans the targeted TerraScope upgrade; COCOMO estimates the *entire* 7.588-KLOC repository. Their scopes differ and the durations must not be reported as interchangeable.

## Editable design and documentation

- Figma: https://www.figma.com/design/rdS79TUBD2FiP2B3Cplrib
- Deployment: [TERRASCOPE_RUNBOOK.md](TERRASCOPE_RUNBOOK.md)
- Frontend: `frontend/src/components/ParcelWorkspace.jsx`
- Geometry: `ml-backend/parcel_core.py`
- API: `ml-backend/parcel_service.py`
- Tests: `tests/test_parcel.py`

Gantt, PERT, CPM, staff allocation and architecture are also supplied as editable Draw.io source with the final assessment download.
