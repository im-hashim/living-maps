# Living Southeast Michigan: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 42.19–42.54 N, 83.84–83.12 W (about 59 x 39 km): Ann Arbor, Ypsilanti, Canton, Plymouth, Northville, Farmington Hills, Dearborn and Detroit Metro airport, each a named place with its own view | `city.json` | UT-07 and SyR-01 in `tests/southeast-michigan.test.ts` | Pass |
| SyR-02 | Baked from Michigan's OpenStreetMap extract with the worldwide recipe; the box is inside the state, so no merge step | `bake.json` | full bake | Not yet run |
| SyR-06 | Magic Bus live; TheRide placed by its timetable and marked "Timetable position, not GPS"; SMART live once a Swiftly key is set | `city.json` transit | `tests/southeast-michigan.test.ts`, `tests/schedule.test.ts`, `tests/transit-key.test.ts` | Pass |
| SyR-07 | Weather alerts and storm reports for Washtenaw, Wayne and Oakland counties; Huron and Rouge river gauges from the USGS Water Data API | `adapters/env/alerts.ts`, `adapters/water/rivers.ts` | `cities/_shared/tests/shared.test.ts` | Pass |
| SyR-09 | Every feed has a source record; TheRide's required credit is shown | `registry/*.json`, `city.json` | `npm test`, `tests/southeast-michigan.test.ts` | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/`, with no engine change | `adapters/` | `tests/southeast-michigan.test.ts` | Pass |

Run: `CITY=southeast-michigan npm test` (94 tests pass).

Not yet run: the full bake, live probes and the server. The USGS field names come from USGS's migration guide and are
confirmed by the first live probe.

## Known limits

- Living Detroit is its own city. The two boxes share a strip from Dearborn to the Detroit city line; downtown Detroit and Windsor are only in Living Detroit.
- TheRide's realtime API is given out on request, so its buses are timetable positions.
- Magic Bus publishes no licence for its feeds. SMART needs a Swiftly key.
- No camera source with clear reuse terms is known.
