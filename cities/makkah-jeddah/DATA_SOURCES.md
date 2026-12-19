# Data sources

Generated 2026-12-19 18:28 UTC by `npm run registry` from the registry files. Do not edit by hand; edit the registry.

**18 sources investigated.** 9 integrated with no credentials, 4 integrated but waiting for a key, 0 baked into the city, 0 verified but not integrated, 1 restricted by terms or access, 4 unavailable, 0 rejected.

Classes: *live*, *near-real-time*, *scheduled*, *historical*, *static*, *simulated*. "Age" is how old the newest observation was when we last heard from the source. Full fields (endpoints, limits, licenses, caveats) are in the registry files and in the app under data sources.

## Waiting for a key

| Source | What it adds | To activate |
|---|---|---|
| Air quality monitors | JSON | Set OPENAQ_API_KEY in .env |
| Birds | JSON | EBIRD_API_KEY |
| AIS Stream | AIS position and static messages over websocket | AISSTREAM_API_KEY (free at aisstream.io) |
| AISHub data exchange | Latest vessel positions JSON | AISHUB_USERNAME (run and share an AIS receiver) |

## Integrated (9)

| Source | Provider | Class | State | Age | Response | License | Known limitations |
|---|---|---|---|---|---|---|---|
| [Live aircraft positions (adsb.fi, fallback adsb.lol)](https://github.com/adsbfi/opendata) | adsb.fi / adsb.lol | live | – | – | ~0.2 s HTTP, position a… | adsb.fi: personal, non-commercial use, must cite and link a… | PIA, LADD, military, government, police, medical and unowned rotorcraft are withheld. Private aircraft carry a salted id and no registratio… |
| [Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/) | USGS | live | – | – | 0.29 s | US Government work, public domain | Small events can appear hours later, after review. |
| [Airport weather (METAR)](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | live | – | – | – | U.S. government work, public domain; the reports are the ai… | Shown beside the engine's model weather; it does not drive the sky. IMD's own API needs a whitelisted address and is not used. |
| [Wildlife seen in the last 48 h](https://api.inaturalist.org/v2/docs/) | iNaturalist | near-real-time | – | – | 0.69 to 1.2 s | per observation, mostly CC BY-NC | People excluded by taxon. Positions rounded to 100 m, obscured ones to 0.1 degree and kept obscured. No observer names; photos only when CC… |
| [Asteroid close approaches](https://ssd-api.jpl.nasa.gov/doc/cad.html) | NASA JPL CNEOS | scheduled | – | – | 0.36 to 0.64 s | US Government work, public domain | Sizes are a range inferred from brightness. |
| [Moon, planets, meteor showers, eclipses](https://www.imo.net/) | Computed (Meeus; JPL approximate elemen… | scheduled | – | – | – | own computation | Moon 0.02 degree, planets a few arcminutes; planet magnitudes rough. |
| [Satellites overhead and ISS/Tiangong/Hubble passes](https://celestrak.org/NORAD/documentation/gp-data-formats.php) | CelesTrak + local SGP4 | live | – | – | 0.46 to 3.8 s | free, credit CelesTrak (as commonly published by the provid… | Basis is estimated. Near-Earth orbits only. Elements refreshed every 6 h (limit 1 per 2 h). Reboosts shift passes by seconds to minutes unt… |
| [Open Waters AIS](https://openwaters.io/api/ais/) | Open Waters | live | – | – | median 40 s, 90% under … | Free personal use, beta, no SLA. Volunteer-receiver data CC… | Depends on volunteer receivers near the harbor; one station supplies most positions. Aids to navigation and base stations are dropped. Boat… |
| [Current weather at the airport nearest the city](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | near-real-time | – | – | – | Public domain (US government work) | One airport stands for the whole city, and a METAR gives no snow depth. Rain and snow rates are rough, from the reported intensity. A city … |

## Restricted (1)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [National Center for Meteorology observations and warnings](https://ncm.gov.sa/) | National Center for Meteorology (Saudi … | not tested | Not used. Airport METARs from NOAA give the weather. |

## Unavailable (4)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [Al Mashaaer Al Mugaddassah metro](https://www.rcmc.gov.sa/) | Royal Commission for Makkah City and Ho… | not tested | Lines are drawn from OpenStreetMap; nothing runs on them until a timetable is published or shared. |
| [Haramain High Speed Railway](https://sar.hhr.sa/) | Saudi Arabia Railways (SAR) | not tested | Lines are drawn from OpenStreetMap; nothing runs on them until a timetable is published or shared. |
| [Jeddah public buses](https://www.tga.gov.sa/) | SAPTCO for the Transport General Author… | not tested | Lines are drawn from OpenStreetMap; nothing runs on them until a timetable is published or shared. |
| [Makkah Bus](https://www.rcmc.gov.sa/) | Royal Commission for Makkah City and Ho… | not tested | Lines are drawn from OpenStreetMap; nothing runs on them until a timetable is published or shared. |
