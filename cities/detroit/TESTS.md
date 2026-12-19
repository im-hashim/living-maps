# Living Detroit: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.
The IDs appear in test names and commit messages, so `git log --grep UT-07` finds the history of one check.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 42.20–42.48 N, 83.30–82.86 W (about 31 x 36 km): the whole city, Hamtramck, Highland Park, Dearborn's east side, the Grosse Pointes, Belle Isle and Windsor's riverfront | `city.json` | UT-07 in `tests/detroit.test.ts` | Pass |
| SyR-02 | The Windsor side is baked too: Michigan and Ontario OpenStreetMap are cut to the box and merged | `bake.sh`, `cities/_shared/bake/osm_merge.py` | UT-01 in `cities/_shared/bake/test_osm_merge.py`; full bake | Unit test passes; full bake not yet run |
| SyR-06 | Buses, streetcars and bikes on live data: DDOT, QLine, Transit Windsor, MoGo; SMART with a key | `city.json` transit, `adapters/transit/mogo.ts` | `tests/detroit.test.ts`, `tests/transit-key.test.ts`, `cities/_shared/tests/shared.test.ts` | Pass |
| SyR-07 | Weather alerts, storm reports, Detroit River and Lake St. Clair levels (gauges only; the lakes have no tide) | `adapters/env/alerts.ts`, `adapters/water/levels.ts` | UT-03, UT-04 in `cities/_shared/tests/shared.test.ts` | Pass |
| SyR-08 | Camera stills only from Ontario 511, on click; none from MDOT or WeatherBug | `adapters/roads/ontario511.ts` | UT-05 in `tests/detroit.test.ts` | Pass |
| SyR-09 | Every feed has a source record; feeds that need a key stay off without it | `registry/*.json` | `npm test` | Pass |
| SyR-11 | City code stays in this folder; engine changes are separate commits | — | `npm test` ("keeps the engine free of any one city") | Pass |

Run: `CITY=detroit npm test` (93 tests pass) and `.geo/venv-world/bin/python -I cities/_shared/bake/test_osm_merge.py`.

Not yet run: the full bake (`CITY=detroit npm run bake`), live probes (`CITY=detroit npm run probe -- .`) and the
server (`CITY=detroit npm run dev`). Of the live feeds, only the QLine has been probed so far: HTTP 200, decoded, no
trains in service at 1 am.

## Known limits

- The U.S. border plaza markers are placed by hand to about 200 m; replace them with OpenStreetMap border_control nodes after a bake.
- The People Mover publishes no vehicle positions, so its loop is drawn without trains.
- DDOT and QLine publish no licence for their realtime feeds.
- MDOT traffic events need a MiLogin for Business account; MDOT camera stills need MDOT's written permission.
