# Living Makkah and Jeddah: what it does and how it is checked

Each line is one thing the city must do, where it lives, the test that checks it, and the result on 19 December 2026.

| ID | What it does | Where | Test | Result |
|---|---|---|---|---|
| SyR-01 | Box 21.20–21.80 N, 39.05–40.00 E (about 98 x 66 km), one world at full ground detail: Masjid al-Haram, Jabal al-Nour, Mina, Muzdalifah, Arafat, Jeddah's Al-Balad, corniche and port, and King Abdulaziz International, each a named place | `city.json` | SyR-01 in `tests/makkah-jeddah.test.ts` | Pass |
| SyR-02 | No simulated street traffic within 2.5 km of Masjid al-Haram, or at Mina, Muzdalifah and Arafat; the card says so | `city.json` quiet | SyR-02; `tests/quiet.test.ts` | Pass |
| SyR-03 | Saudi time, metric units, right-hand traffic, evergreen trees; labels in English then Arabic; military names dropped in the bake | `city.json`, `bake.json`, `bake.sh` | SyR-03; `tools/bake/test_geo.py`; `cities/_shared/bake/test_osm_merge.py` | Pass |
| SyR-04 | The Kaaba in black cloth with its gold band; Masjid al-Haram in white stone | `bake.json` landmarks | SyR-04 | Pass |
| SyR-05 | King Abdulaziz International's three runways from SkyVector's runway ends; geoid +5 m (EGM2008, GeographicLib) | `city.json` airport | SyR-05 | Pass |
| SyR-06 | No train or bus runs: the Haramain railway, Makkah Bus, Jeddah's buses and the Al Mashaaer metro publish no open data. Airport weather from OEJN; air quality once an OpenAQ key is set | `registry/`, `adapters/env/` | SyR-06 | Pass |
| SyR-10 | Made from a folder: every feed file is a short call into `cities/_shared/` | `adapters/` | SyR-10 | Pass |

Run: `CITY=makkah-jeddah npm test` (99 tests pass).

Not yet run: the full bake, live probes and the server. The Kaaba's and the mosques' names are matched against the
baked OpenStreetMap names; the first bake confirms each landmark was found.

## Known limits

- No transit runs: the lines are drawn from OpenStreetMap and the card says why.
- Dott's scooters publish a public GBFS feed, but the shared adapter reads docked stations only, so they are not shown.
- The National Center for Meteorology publishes no open API; airport weather and Open-Meteo stand in.
- Taif and the coast south of Jeddah are outside the box.
