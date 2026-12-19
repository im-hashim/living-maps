# Data sources

Generated 2026-12-19 06:10 UTC by `npm run registry` from the registry files. Do not edit by hand; edit the registry.

**19 sources investigated.** 11 integrated with no credentials, 4 integrated but waiting for a key, 1 baked into the city, 0 verified but not integrated, 2 restricted by terms or access, 1 unavailable, 0 rejected.

Classes: *live*, *near-real-time*, *scheduled*, *historical*, *static*, *simulated*. "Age" is how old the newest observation was when we last heard from the source. Full fields (endpoints, limits, licenses, caveats) are in the registry files and in the app under data sources.

## Waiting for a key

| Source | What it adds | To activate |
|---|---|---|
| Air quality monitors | JSON | Set OPENAQ_API_KEY in .env |
| Birds | JSON | EBIRD_API_KEY |
| AIS Stream | AIS position and static messages over websocket | AISSTREAM_API_KEY (free at aisstream.io) |
| AISHub data exchange | Latest vessel positions JSON | AISHUB_USERNAME (run and share an AIS receiver) |

## Integrated (11)

| Source | Provider | Class | State | Age | Response | License | Known limitations |
|---|---|---|---|---|---|---|---|
| [Live aircraft positions (adsb.fi, fallback adsb.lol)](https://github.com/adsbfi/opendata) | adsb.fi / adsb.lol | live | – | – | ~0.2 s HTTP, position a… | adsb.fi: personal, non-commercial use, must cite and link a… | PIA, LADD, military, government, police, medical and unowned rotorcraft are withheld. Private aircraft carry a salted id and no registratio… |
| [Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/) | USGS | live | – | – | 0.29 s | US Government work, public domain | Small events can appear hours later, after review. |
| [Airport weather (METAR)](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | live | – | – | – | U.S. government work, public domain; the reports are the ai… | Shown beside the engine's model weather; it does not drive the sky. IMD's own API needs a whitelisted address and is not used. |
| [Wildlife seen in the last 48 h](https://api.inaturalist.org/v2/docs/) | iNaturalist | near-real-time | – | – | 0.69 to 1.2 s | per observation, mostly CC BY-NC | People excluded by taxon. Positions rounded to 100 m, obscured ones to 0.1 degree and kept obscured. No observer names; photos only when CC… |
| [Asteroid close approaches](https://ssd-api.jpl.nasa.gov/doc/cad.html) | NASA JPL CNEOS | scheduled | – | – | 0.36 to 0.64 s | US Government work, public domain | Sizes are a range inferred from brightness. |
| [Moon, planets, meteor showers, eclipses](https://www.imo.net/) | Computed (Meeus; JPL approximate elemen… | scheduled | – | – | – | own computation | Moon 0.02 degree, planets a few arcminutes; planet magnitudes rough. |
| [Satellites overhead and ISS/Tiangong/Hubble passes](https://celestrak.org/NORAD/documentation/gp-data-formats.php) | CelesTrak + local SGP4 | live | – | – | 0.46 to 3.8 s | free, credit CelesTrak (as commonly published by the provid… | Basis is estimated. Near-Earth orbits only. Elements refreshed every 6 h (limit 1 per 2 h). Reboosts shift passes by seconds to minutes unt… |
| [Hyderabad Metro trains, by timetable](https://hmrl.co.in/open-data.html) | Hyderabad Metro Rail Ltd. (L&T Metro Ra… | scheduled | – | – | – | HMRL open data licence: redistribution, derived products an… | No realtime feed exists. Trains are placed where the timetable puts them and every one is marked scheduled. The file is served from Google … |
| [TGSRTC city buses, by timetable](https://data.opencity.in/dataset/hyderabad-bus-stops) | Telangana State Road Transport Corporat… | scheduled | – | – | – | TGSRTC open data, credit "Contains data provided by TGSRTC"… | No realtime feed. At most 500 buses are shown at once (city.json max). If the mirror moves, take the official file through TGSRTC's form an… |
| [Open Waters AIS](https://openwaters.io/api/ais/) | Open Waters | live | – | – | median 40 s, 90% under … | Free personal use, beta, no SLA. Volunteer-receiver data CC… | Depends on volunteer receivers near the harbor; one station supplies most positions. Aids to navigation and base stations are dropped. Boat… |
| [Current weather at the city's centre](https://open-meteo.com/en/docs) | Open-Meteo | near-real-time | – | – | – | CC BY 4.0, non-commercial free tier | A weather model, not a station: readings are marked estimated. A city with its own weather service replaces this feed with one of the same … |

## Baked into the city (1)

| Source | Provider | License | Result | Limitations |
|---|---|---|---|---|
| [MMTS suburban rail lines](https://data.telangana.gov.in/dataset/gtfs-mmts-hyderabad) | South Central Railway (MMTS) | Telangana Open Data; credit "Contains data provid… |  | Drawn as lines on the map from the bake. Not animated: the timetable is from 2019 and its calendar has most likely ended, so no t… |

## Restricted (2)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [IMD observations](https://mausam.imd.gov.in/) | India Meteorological Department | not tested | Not used: needs IMD to whitelist the server's address. Engine Open-Meteo weather and the METARs cover the sky. |
| [RailRadar train positions](https://railradar.in/) | RailRadar (third party) | not tested | Not usable on a public map. |

## Unavailable (1)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [Windy webcams](https://api.windy.com/webcams) | Windy.com | not tested | No adapter: no Hyderabad camera is confirmed, and the key waits for Hash's yes. Hyderabad traffic police cameras are not public. |
