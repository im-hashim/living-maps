# Living Upper Peninsula: what it does and how it is checked

Each line is one thing the region must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 45.08–47.50 N, 90.42–83.40 W (about 540 x 269 km): the Upper Peninsula from Ironwood and the Porcupine Mountains to Copper Harbor, Marquette, Pictured Rocks, Tahquamenon Falls, the Soo Locks, St. Ignace and Drummond Island, each a named place. Isle Royale is left out | `city.json` | SyR-01 in `tests/upper-peninsula.test.ts` | Pass |
| UT-07 | One world at 7 height samples a km (a 3,795 x 1,891 grid); it overlaps the northern Lower Peninsula across the Straits | `bake.json`, `city.json` | UT-07; `tools/bake/test_geo.py` | Pass |
| SyR-02 | Baked from Michigan's, Wisconsin's and Ontario's extracts, cut to the box and merged, then the worldwide recipe with 16 km far tiles; the ground raster is 46 m | `bake.json`, `bake.sh` | SyR-02; `cities/_shared/bake/test_osm_merge.py`; full bake | Merge passes; bake not yet run |
| SyR-04 | Sawyer's runway from SkyVector's runway ends; geoid -35 m (EGM2008, GeographicLib) | `city.json` airport | SyR-04 | Pass |
| SyR-06 | Sault Ste. Marie, EUPTA and Houghton buses by timetable, marked "Timetable position, not GPS" | `city.json` transit, `registry/transit.json` | SyR-06 | Pass |
| SyR-07 | NWS alerts for 15 Upper Peninsula and 11 Wisconsin counties and three lakes; three NOAA water levels; five USGS river gauges; SAW status and pilot reports | `adapters/` | SyR-07 | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=upper-peninsula npm test` (99 tests pass).

Not yet run: the full bake, live probes and the server. The river gauge positions are to about 1 km and are confirmed
by the first live probe.

## Known limits

- Sault Ste. Marie, Ontario serves its timetable only over plain http, so its buses are not shown.
- Marquette's Marq-Tran and most rural services publish no timetable feed.
- Isle Royale, about 70 km north of the Keweenaw, would double the box; it is left out.
