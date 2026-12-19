# Living Madinah: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 24.33–24.62 N, 39.45–39.82 E (about 37 x 32 km) at full ground detail: the Prophet's Mosque, Quba Mosque, Masjid al-Qiblatayn, Mount Uhud and Prince Mohammad bin Abdulaziz International, each a named place | `city.json` | SyR-01 in `tests/madinah.test.ts` | Pass |
| SyR-02 | No simulated street traffic within 2 km of the Prophet's Mosque or around Quba Mosque; the card says so | `city.json` quiet | SyR-02; `tests/quiet.test.ts` | Pass |
| SyR-03 | Saudi time, metric units, right-hand traffic, evergreen trees; labels in English then Arabic; military names dropped in the bake | `city.json`, `bake.json`, `bake.sh` | SyR-03; `tools/bake/test_geo.py` | Pass |
| SyR-05 | The airport's two runways from SkyVector's runway ends, 650 m above sea level; geoid +9 m (EGM2008, GeographicLib) | `city.json` airport | SyR-05 | Pass |
| SyR-06 | No train or bus runs: the Haramain railway and Madinah Buses publish no open data. Airport weather from OEMA; air quality once an OpenAQ key is set | `registry/`, `adapters/env/` | SyR-06 | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=madinah npm test` (98 tests pass).

Not yet run: the full bake, live probes and the server.

## Known limits

- No transit runs: the lines are drawn from OpenStreetMap and the card says why.
- The first bake shows whether the Haramain railway's Madinah station and its line fall inside the box.
- The National Center for Meteorology publishes no open API; airport weather and Open-Meteo stand in.
