# Living Ann Arbor: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 42.20–42.34 N, 83.84–83.56 W (about 16 x 23 km): Ann Arbor, the university's campuses and Ypsilanti | `city.json` | UT-07 in `tests/ann-arbor.test.ts` | Pass |
| SyR-02 | Baked from Michigan's OpenStreetMap extract with the worldwide recipe; the box is inside the state, so no merge step | `bake.json` | full bake | Not yet run |
| SyR-06 | Magic Bus live; TheRide placed by its timetable and marked "Timetable position, not GPS" | `city.json` transit | `tests/ann-arbor.test.ts`, `tests/schedule.test.ts` | Pass |
| SyR-07 | Weather alerts and storm reports for Washtenaw County; the Huron River gauge from the USGS Water Data API | `adapters/env/alerts.ts`, `adapters/water/huron.ts` | `cities/_shared/tests/shared.test.ts` | Pass |
| SyR-09 | Every feed has a source record; TheRide's required credit is shown | `registry/*.json`, `city.json` | `npm test`, `tests/ann-arbor.test.ts` | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/`, with no engine change | `adapters/` | AT-04 in `tests/ann-arbor.test.ts` | Pass |

Run: `CITY=ann-arbor npm test` (92 tests pass).

Not yet run: the full bake, live probes and the server. The USGS field names come from USGS's migration guide and are
confirmed by the first live probe.

## Known limits

- TheRide's realtime API is given out on request, so its buses are timetable positions.
- Magic Bus publishes no licence for its feeds.
- No camera source with clear reuse terms is known.
