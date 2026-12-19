# Living Hyderabad: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SYS-01 | Box 17.16–17.61 N, 78.23–78.74 E: the old city, HITEC City, the Financial District, the three lakes and Rajiv Gandhi International | `city.json`, `bake.json`, `bake.sh` | UT-01 in `tests/hyderabad.test.ts`; full bake | Unit test passes; full bake not yet run |
| SYS-02, SYS-03 | Hyderabad Metro and TGSRTC buses placed by their timetables, each marked "Timetable position, not GPS"; MMTS drawn as lines | engine `server/src/adapters/transit/gtfs-scheduled.ts`, `_schedule.ts`; `city.json` transit | UT-02 in `tests/schedule.test.ts`; `tests/hyderabad.test.ts` | Pass |
| SYS-04 | Aircraft and runway use at VOHS: runway ends to 0.01′, geoid −77 m (EGM2008) | `city.json` airport | `tests/hyderabad.test.ts` | Pass |
| SYS-05 | Observed weather at VOHS and Begumpet beside the model weather | `adapters/env/metar.ts`, `cities/_shared/metar.ts` | `cities/_shared/tests/shared.test.ts` | Pass |
| SYS-07 | Air quality from CPCB and TSPCB monitors (OpenAQ key) | `adapters/env/air-quality.ts`, `cities/_shared/openaq.ts` | `cities/_shared/tests/shared.test.ts` | Pass; off until a key is set |
| SYS-08 | Every feed has a source record, and the map shows the credits its data needs | `registry/*.json`, `city.json` credits | `npm test`, `tests/hyderabad.test.ts` | Pass |
| SYS-09 | India Geospatial Guidelines 2021: defence sites drawn but not named, open 30 m terrain, no national outline | `bake.sh` with `osm_merge.py --unlabel-military` | `cities/_shared/bake/test_osm_merge.py`, `tests/hyderabad.test.ts` | Pass |
| SYS-10 | Metric units, 24-hour clock, Asia/Kolkata, left-hand traffic, a monsoon year | engine `drive`, `seasons`; `city.json` | `tests/city.test.ts`, `tests/hyderabad.test.ts` | Pass |
| SYS-11 | What any Indian city needs is general: timetable transit, monsoon seasons, left-hand traffic, METAR, OpenAQ | engine; `cities/_shared/` | `tests/schedule.test.ts`, `tests/city.test.ts` | Pass |

Run: `CITY=hyderabad npm test` (93 tests pass) and `.geo/venv-world/bin/python -I cities/_shared/bake/test_osm_merge.py`.

Not yet run: the full bake, live probes and the server. The left-hand traffic has not yet been checked on screen.

## Known limits

- No realtime transit exists for the Metro, TGSRTC or MMTS; vehicles are timetable positions.
- The MMTS timetable dates from 2019, so MMTS is drawn as lines without trains.
- The TGSRTC file comes from the OpenCity mirror; the official download sits behind TGSRTC's form.
- Building heights come from OpenStreetMap and Overture, so many towers in HITEC City come out short.
- No public camera feed for Hyderabad is known.
