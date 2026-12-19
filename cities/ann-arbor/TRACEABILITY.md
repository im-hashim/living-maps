# Living Ann Arbor: requirements, design and tests (V-model)

Ann Arbor is the second Michigan city and the proof of SyR-10 in the Southeast Michigan plan: a new city made from a
folder and the shared module (AT-04, "second city drill"). IDs follow that plan. Status is as of 19 December 2026.

| SyR | Requirement | Design | Tests | Status |
|---|---|---|---|---|
| SyR-01 | Box 42.20–42.34 N, 83.84–83.56 W (about 16 x 23 km): Ann Arbor, the university's campuses and Ypsilanti | `city.json` | UT-07 (`tests/ann-arbor.test.ts`) | Met in config; bake not run (R12) |
| SyR-02 | Every land tile baked | `bake.json` (Michigan extract; the box is inside the state, so no merge step) | IT-01 bake | Not run (R12) |
| SyR-06 | Vehicles current and marked by basis | Magic Bus GTFS-realtime (engine); TheRide by timetable (engine `gtfs-scheduled.ts`), marked scheduled | `tests/ann-arbor.test.ts`, `tests/schedule.test.ts` | Built; live run blocked (R12) |
| SyR-07 | Weather, alerts, water | NWS DTX for Washtenaw County; Huron River on the new USGS Water Data API (`cities/_shared/us/usgs.ts`) | `cities/_shared/tests/shared.test.ts` | Built; live run blocked (R12) |
| SyR-08 | Camera stills only with reuse terms | none: no camera source with clear terms; MDOT waits for written permission | — | Open |
| SyR-09 | Records, keys, credits | `registry/*.json`; TheRide's required credit in `city.json` | `tests/ann-arbor.test.ts`, `npm test` | Met |
| SyR-10 | A second city by folder only | every feed file is one call into `cities/_shared/`; no engine edit for this city | AT-04 in `tests/ann-arbor.test.ts` | Met |
| SyR-11 | No Claude attribution; engine edits separate | — | ST-07: `git log` audit | Met |

Results today: `CITY=ann-arbor npm test` passes (92). Live probes (IT-02) could not run: the build machine's network
refuses mbus.ltp.umich.edu, theride.org, api.waterdata.usgs.gov and api.weather.gov (R12). The Boston, Seattle, Detroit
and Hyderabad suites still pass on this branch.

| Risk | Now |
|---|---|
| R12 build machine network | Bake, probes and server start run on another machine |
| Magic Bus and TheRide publish no licence for realtime | Magic Bus integrated as the university's public tracker feed; ask before going public. TheRide by timetable until it grants API access |
| USGS API field names read from the migration guide, not a live response | Probe once on another machine; the adapter throws rather than guessing if the fields differ |
