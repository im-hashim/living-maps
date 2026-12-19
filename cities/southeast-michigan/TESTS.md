# Living Southeast Michigan: what it does and how it is checked

Each line is one thing the region must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 41.69–43.50 N, 84.30–82.40 W (about 156 x 201 km), down to the Ohio line: Saginaw, Flint, Lapeer, Port Huron, Pontiac, Troy, Brighton, Ann Arbor, Ypsilanti, Canton, Plymouth, Northville, Farmington Hills, Dearborn, downtown Detroit, Windsor, Monroe and Detroit Metro airport, each a named place with its own view | `city.json` | SyR-01 in `tests/southeast-michigan.test.ts` | Pass |
| UT-07 | One world: 20 height samples a km keeps the grid at 3,121 x 4,041, inside one 4,096-sample texture | `bake.json`, `tools/bake/geo.py` | UT-07; `tools/bake/test_geo.py`; `tests/world-size.test.ts` | Pass |
| SyR-02 | Baked from Michigan's, Ontario's and Ohio's OpenStreetMap extracts, cut to the box and merged, then the worldwide recipe with 16 km far tiles | `bake.json`, `bake.sh` | `cities/_shared/bake/test_osm_merge.py`; full bake | Merge passes; bake not yet run |
| SyR-06 | Magic Bus, DDOT, QLine, Transit Windsor and MTA Flint live; TheRide, Blue Water Area Transit, Lake Erie Transit and STARS by timetable, marked "Timetable position, not GPS"; SMART live once a Swiftly key is set | `city.json` transit | SyR-06; `tests/schedule.test.ts`; `tests/transit-key.test.ts` | Pass |
| SyR-07 | NWS alerts for sixteen counties and three lakes; NOAA water levels from Fort Gratiot to Lake Erie; seven USGS river gauges; waits at four border crossings, both ways; MoGo docks; Ontario 511 once its key is set | `adapters/` | SyR-07; `cities/_shared/tests/shared.test.ts` | Pass |
| SyR-09 | Every feed has a source record; TheRide's and Windsor's required credits are shown | `registry/*.json`, `city.json` | `npm test`; StR-06 | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=southeast-michigan npm test` (105 tests pass) and `python3 -m unittest tools/bake/test_geo.py`.

Not yet run: the full bake, live probes and the server. The Blue Water Bridge's CBP port number and CBSA name, the
USGS field names and the newer gauges are confirmed by the first live probe.

## Known limits

- Living Detroit stays its own close-up city at full ground detail; this region covers the same streets with a coarser ground.
- TheRide's realtime API is given out on request, so its buses are timetable positions. BWAT, Lake Erie Transit and STARS publish no realtime feed.
- Magic Bus, MTA Flint, BWAT, Lake Erie Transit and STARS publish no licence for their feeds. SMART needs a Swiftly key.
- The STARS timetable file is dated October 2021.
- MDOT cameras are not used. No camera source with clear reuse terms is known.
