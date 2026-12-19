# Living Southwest Michigan: what it does and how it is checked

Each line is one thing the region must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 41.69–43.50 N, 86.60–84.30 W (about 188 x 201 km), down to the Ohio and Indiana lines: Grand Rapids, Lansing and East Lansing, Kalamazoo, Battle Creek, Jackson, Holland, Saugatuck, South Haven, St. Joseph and Benton Harbor, Niles, Grand Haven, Muskegon and Gerald R. Ford International, each a named place | `city.json` | SyR-01 in `tests/southwest-michigan.test.ts` | Pass |
| UT-07 | One world at 20 height samples a km; its east edge meets the south east region's west edge at 84.30 W | `bake.json`, `city.json` | UT-07; `tools/bake/test_geo.py` | Pass |
| SyR-02 | Baked from Michigan's, Indiana's and Ohio's extracts, cut to the box and merged, then the worldwide recipe with 16 km far tiles | `bake.json` | `cities/_shared/bake/test_osm_merge.py`; full bake | Merge passes; bake not yet run |
| SyR-04 | GRR's three runways from SkyVector's runway ends; geoid -34 m (EGM2008, GeographicLib) | `city.json` airport | SyR-04 | Pass |
| SyR-06 | The Rapid, Kalamazoo Metro and Muskegon Area Transit live; MAX, Battle Creek Transit, JATA, Harbor Transit, TCATA and Amtrak by timetable, marked "Timetable position, not GPS"; CATA waits for a developer key | `city.json` transit, `registry/transit.json` | SyR-06; `tests/schedule.test.ts` | Pass |
| SyR-07 | NWS alerts for 21 counties and Lake Michigan; Lake Michigan's level at Holland; five USGS river gauges; GRR status and pilot reports | `adapters/` | SyR-07; `cities/_shared/tests/shared.test.ts` | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=southwest-michigan npm test` (103 tests pass).

Not yet run: the full bake, live probes and the server. The river gauge positions and the newer feeds are confirmed by
the first live probe.

## Known limits

- CATA (Lansing) needs a developer key and its licence agreement, so Lansing's buses are not shown yet.
- No agency here publishes a licence for its feeds; the registry says so for each.
- MDOT cameras are not used. No camera source with clear reuse terms is known.
