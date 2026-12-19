# Living Detroit: requirements, design and tests (V-model)

This city is milestone 1 of the Southeast Michigan plan ("Living Southeast Michigan: V-model build plan"), cut to the
City of Detroit, its riverfront and Windsor's. IDs follow that plan. Keep them in commit messages and test names, so
`git log --grep UT-07` gives the trace. Status is as of 19 December 2026.

## Stakeholder needs (StR) and system requirements (SyR)

| SyR | Requirement | From | Design (where it lives) | Status |
|---|---|---|---|---|
| SyR-01 | Box 42.20–42.48 N, 83.30–82.86 W (about 31 x 36 km): the whole city, Hamtramck, Highland Park, Dearborn's east side, the Grosse Pointes, Belle Isle and Windsor's riverfront; height texture far under 4,096 px | StR-01 | `city.json` | Met in config; bake not run (R12) |
| SyR-02 | Every land tile baked, the Ontario side included, from merged Michigan and Ontario OSM plus Overture | StR-01 | `bake.sh`, `cities/_shared/bake/osm_merge.py` | Merge step built and unit tested; full bake not run (R12) |
| SyR-03 | Building heights from 3DEP LiDAR | StR-01 | not yet (milestone 3 of the plan) | Open |
| SyR-04 | Interactive within 8 s on a mid-range phone, 30 fps | StR-01 | engine, unchanged | Needs a bake and a device test |
| SyR-06 | Vehicles drawn within two reporting intervals; quiet feeds marked stale | StR-02 | `city.json` transit (engine GTFS-RT), `adapters/transit/mogo.ts` | DDOT, QLine, Transit Windsor, MoGo integrated; SMART waits on a key |
| SyR-07 | Weather, alerts and water levels at the provider's rate; lake level drives the water plane | StR-03 | `adapters/env/alerts.ts`, `adapters/water/levels.ts` | Alerts and gauges done. The water plane is not driven: the engine's `tide` is a sea level and is labelled "tide" in the header, wrong for a lake. Needs an engine setting (offered upstream later) |
| SyR-08 | Camera stills only from sources whose terms allow reuse, on click, credited | StR-04, StR-06 | `adapters/roads/ontario511.ts` (Ontario 511, key) | Built, dormant until a key. MDOT cameras left off until MDOT agrees in writing; WeatherBug rejected |
| SyR-09 | Every feed has a source record; keyed feeds dormant without a key; civic data delayed and generalized | StR-06 | `registry/*.json` | Met; no civic feed yet |
| SyR-10 | A second Michigan city needs only a folder and the shared module | StR-07 | `cities/_shared/` | Met by design; Ann Arbor will prove it (AT-04) |
| SyR-11 | City work in `cities/detroit/`; engine changes in their own commits; no Claude attribution | StR-08 | one engine commit (keyed GTFS-RT) | Met |

## Tests, by level

| Level | ID | Test | Where | Result |
|---|---|---|---|---|
| Unit | UT-01 | OSM merge keeps both sides, drops far objects, completes ways, writes shared objects once | `cities/_shared/bake/test_osm_merge.py` | Pass |
| Unit | UT-03 | NWS alerts by county and polygon, storm reports, CBP and CBSA waits, GBFS 1–3 | `cities/_shared/tests/shared.test.ts` | Pass |
| Unit | UT-04 | Great Lakes levels: datum named, change over an hour, no tide | `cities/_shared/tests/shared.test.ts` | Pass |
| Unit | UT-05 | Camera stills only from https://511on.ca | `tests/detroit.test.ts` | Pass |
| Unit | UT-07 | Half-width at most 60 km, height texture at most 4,096 px | `tests/detroit.test.ts` | Pass |
| Unit | — | A keyed GTFS-RT feed takes its key from the environment only | `tests/transit-key.test.ts` | Pass |
| Integration | IT-01 | Bake of the box; every land tile present; meta.json names detroit | `CITY=detroit npm run bake`, then `npm test` (the engine's "baked city" checks) | Not run (R12) |
| Integration | IT-02 | `npm run probe` against live endpoints | see below | QLine passed (HTTP 200, decoded, no trains at 1 am); the rest blocked by the build machine's network (R12) |
| Integration | IT-03 | Server starts with CITY=detroit; every adapter healthy or dormant with a reason | `CITY=detroit npm run dev` | Adapters load in `npm test` ("loads every feed file"); live start not run (R12) |
| System | ST-01…ST-07 | Full bake size, phone performance, soak, height error, repository audit | plan doc | Open, except ST-07: `git log` has no Claude attribution |
| Acceptance | AT-01 | Hash's walkthrough on phone and desktop | — | After the bake |
| Acceptance | AT-02 | Listed on Living World as "building" | draft PR, after Hash's yes to its text | Waiting on Hash |

Run them: `CITY=detroit npm test` and `.geo/venv-world/bin/python -I cities/_shared/bake/test_osm_merge.py`.

## Risks (from the plan, with what changed)

| ID | Risk | Now |
|---|---|---|
| R1 | Ontario side bakes empty | Handled by `cities/_shared/bake/osm_merge.py` |
| R3 | DDOT realtime has no licence | Integrated as DDOT's own public tracker feed; ask DDOT before going public |
| R4 | Camera reuse not allowed | Ontario 511 only; MDOT waits for written permission |
| R5 | SMART key or MDOT account delayed | Shipped without both; they switch on when the keys are set |
| R11 | U.S. border plaza markers placed by hand to about 200 m | Replace with OSM border_control nodes after the bake |
| R12 | The build machine's network refuses Geofabrik, NOAA, NWS, CBP, DDOT and most feed hosts | The bake (IT-01), live probes (IT-02) and server start (IT-03) must run on another machine |
| R13 | People Mover publishes no vehicle positions | Drawn as a line from its static GTFS; no trains shown, none simulated |
