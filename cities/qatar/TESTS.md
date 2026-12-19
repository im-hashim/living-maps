# Living Qatar: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 24.45–26.20 N, 50.72–51.70 E (about 99 x 194 km): the whole peninsula, from Ruwais and Zubarah to Mesaieed and Khor Al Adaid, with Doha, Lusail, Al Khor, Ras Laffan, Dukhan and Hamad International, each a named place | `city.json` | SyR-01 in `tests/qatar.test.ts` | Pass |
| UT-07 | One world: 20 height samples a km keeps the grid inside one 4,096-sample texture | `bake.json` | UT-07; `tools/bake/test_geo.py` | Pass |
| SyR-02 | Baked from Geofabrik's GCC States extract cut to the box, military names dropped, then the worldwide recipe with 16 km far tiles | `bake.json`, `bake.sh` | `cities/_shared/bake/test_osm_merge.py`; full bake | Merge passes; bake not yet run |
| SyR-03 | Qatar time, metric units, right-hand traffic, evergreen trees; map labels in English, then Arabic, and towns in both | `city.json`, `bake.json` | SyR-03; `tools/bake/test_geo.py` | Pass |
| SyR-04 | Hamad International's two runways from SkyVector's runway ends; geoid -30 m (EGM2008, GeographicLib) | `city.json` airport | SyR-04 | Pass |
| SyR-05 | No metro, tram or bus runs: none publishes an open timetable or live positions. The card says so and the registry records why | `city.json`, `registry/transit.json` | SyR-05 | Pass |
| SyR-06 | Airport weather from OTHH and OTBD; air quality through OpenAQ once its key is set | `adapters/env/` | SyR-06 | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=qatar npm test` (97 tests pass).

Not yet run: the full bake, live probes and the server.

## Known limits

- Doha Metro, the Lusail tram and Karwa buses have no open data, so their lines are drawn but nothing moves on them.
- The Qatar Meteorology Department publishes no open API; airport METARs and Open-Meteo give the weather.
- Halul Island and the far offshore fields are outside the box.
