# Living Hyderabad: requirements, design and tests (V-model)

IDs follow the plan "Living Hyderabad: V-model build plan" (19 December 2026). This build covers M1 (base city), M2
(engine settings for India) and the core of M3 (timetable transit) and M4 (airport weather, air quality behind a key).
Keep IDs in commit messages and test names. Status is as of 19 December 2026.

## Requirements to design to tests

| System req | Software req | Where it lives | Tests | Status |
|---|---|---|---|---|
| SYS-01 3D city, 17.16–17.61 N, 78.23–78.74 E, with RGIA | SW-01 | `city.json`, `bake.json`, `bake.sh` | UT-01 (`tests/hyderabad.test.ts`), IT-02 bake | Config met; bake not run (R-net) |
| SYS-01 building heights | SW-02 Google 2.5D height fusion | not yet | UT-03 | Open (M4) |
| SYS-02 Metro by timetable | SW-03 | engine `server/src/adapters/transit/gtfs-scheduled.ts`, `_schedule.ts`; `city.json` transit `hmrl` | UT-02 (`tests/schedule.test.ts`), SQT-02 | Built and unit tested; live run blocked (R-net) |
| SYS-03 TGSRTC buses and MMTS by timetable | SW-03 | same; `tgsrtc` capped at 500; MMTS lines baked only | UT-02, IT-01 | Buses built; MMTS drawn as lines, not animated (2019 timetable) |
| SYS-04 aircraft and runway use at RGIA | SW-04 | `city.json` airport: runway ends from SkyVector (to 0.01′), geoid −77 m from EGM2008 | `tests/hyderabad.test.ts` | Met in config |
| SYS-05 live weather | SW-05 | engine Open-Meteo; `adapters/env/metar.ts` (VOHS, VOHY) via `cities/_shared/metar.ts` | `cities/_shared/tests/shared.test.ts`, IT-01 | Built; live run blocked (R-net) |
| SYS-06 camera stills | SW-06 | none | UT-04 | Open: no public Hyderabad camera confirmed; Windy key waits for Hash |
| SYS-07 local layers: wards, lakes, air quality | SW-08 | lakes from OSM in the bake; `adapters/env/air-quality.ts` (OpenAQ, key) | `cities/_shared/tests/shared.test.ts` | Air quality built, dormant; GHMC wards (areas.geojson) open |
| SYS-08 records and credits | SW-08 | `registry/*.json`, `city.json` credits | SQT-01 (`npm test`), `tests/hyderabad.test.ts` | Met |
| SYS-09 India Geospatial Guidelines | SW-01 | `bake.sh` with `osm_merge.py --unlabel-military`; 30 m open terrain; no national outline | `cities/_shared/bake/test_osm_merge.py`, `tests/hyderabad.test.ts` | Met in code; check on the baked map (SYQ-03) |
| SYS-10 metric, 24 h, IST, left-hand traffic, wet and dry seasons | SW-07 | engine: `drive: "left"` (ambient traffic), `seasons: "monsoon"`; `city.json` | `tests/city.test.ts`, `tests/hyderabad.test.ts` | Met; traffic flip not seen on a GPU yet |
| SYS-11 national pieces reusable | SW-03, SW-07 | engine settings above; `cities/_shared/metar.ts`, `openaq.ts` | `tests/schedule.test.ts` | Met: a second Indian city needs only its folder |

## Test results

| ID | What | Result |
|---|---|---|
| UT-01 | city.json valid; centre, Charminar, HITEC City and VOHS inside; engine limits | Pass |
| UT-02 | A metro train between the right two stations; dwell; frequencies; past midnight; calendar exceptions | Pass (11 cases) |
| — | Defence-site names dropped by the bake step; an extract that misses the box is refused | Pass |
| — | METAR to metric readings; OpenAQ current pollutants only | Pass |
| IT-01 | `npm run probe` on each feed | Not possible here: the build machine's network refuses drive.google.com, data.opencity.in and aviationweather.gov |
| IT-02 | Bake under 30 min and 4 GB; meta says hyderabad | Not run: Geofabrik is refused here too |
| SQT-01 | `CITY=hyderabad npm test` | Pass (93) |
| SQT-02, SYQ-01–03 | Trains on all three lines by day, none at night; views; credits; no sensitive labels | After a bake, on Hash's machine |

## Risks

| Risk | Now |
|---|---|
| R-net: the build machine refuses most data hosts | Bake, probes and server start run on another machine |
| No realtime transit | Every vehicle says "Timetable position, not GPS" on its card |
| MMTS timetable from 2019 | Lines only; no trains rather than wrong ones |
| TGSRTC mirror address may move | Record says so; the official file is behind TGSRTC's form |
| Sparse OSM heights in HITEC City | Google 2.5D fusion is the next step (M4) |
| Telangana ward data licence unclear | Wards not added yet |
