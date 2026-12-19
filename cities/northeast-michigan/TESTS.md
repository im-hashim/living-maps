# Living Northern Michigan: what it does and how it is checked

Each line is one thing the region must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 43.50–45.90 N, 86.60–82.40 W (about 332 x 267 km), out to Little Sable Point: the northern Lower Peninsula from Bay City, Midland, Mount Pleasant, Big Rapids and Ludington to Traverse City, Sleeping Bear, Petoskey, Alpena, Mackinaw City, the Mackinac Bridge and Mackinac Island, each a named place | `city.json` | SyR-01 in `tests/northeast-michigan.test.ts` | Pass |
| UT-07 | One world at 12 height samples a km (a 4,009 x 3,217 grid); its south edge meets both southern regions at 43.50 N | `bake.json`, `city.json` | UT-07; `tools/bake/test_geo.py` | Pass |
| SyR-02 | Baked from Michigan's OpenStreetMap extract with the worldwide recipe and 16 km far tiles; the ground raster is 27 m | `bake.json` | full bake | Not yet run |
| SyR-04 | Cherry Capital's two runways from SkyVector's runway ends; geoid -35 m (EGM2008, GeographicLib) | `city.json` airport | SyR-04 | Pass |
| SyR-06 | BATA live; Bay Metro and Big Rapids DART by timetable, marked "Timetable position, not GPS"; the Mackinac Island ferries publish no feed | `city.json` transit, `registry/transit.json` | SyR-06 | Pass |
| SyR-07 | NWS alerts for 37 counties and Lakes Michigan and Huron; four NOAA water levels; four USGS river gauges; TVC status and pilot reports | `adapters/` | SyR-07 | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=northeast-michigan npm test` (103 tests pass).

Not yet run: the full bake, live probes and the server.

## Known limits

- Most of the region's transit is dial-a-ride, which publishes no fixed timetable to place.
- The Mackinac Island ferries publish no feed; those with AIS transponders may show among the ships once an AIS key is set.
- The Upper Peninsula side of the Straits, St. Ignace included, is in Living Upper Peninsula.
