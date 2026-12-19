# Data sources

Generated 2026-12-19 18:28 UTC by `npm run registry` from the registry files. Do not edit by hand; edit the registry.

**29 sources investigated.** 19 integrated with no credentials, 7 integrated but waiting for a key, 0 baked into the city, 0 verified but not integrated, 1 restricted by terms or access, 1 unavailable, 1 rejected.

Classes: *live*, *near-real-time*, *scheduled*, *historical*, *static*, *simulated*. "Age" is how old the newest observation was when we last heard from the source. Full fields (endpoints, limits, licenses, caveats) are in the registry files and in the app under data sources.

## Waiting for a key

| Source | What it adds | To activate |
|---|---|---|
| Ontario 511 road events | JSON | Set ONTARIO_511_KEY in .env |
| Ontario 511 traffic camera stills | JSON list; JPEG stills shown on click | Set ONTARIO_511_KEY in .env |
| MDOT traffic events, work zones and message signs | not seen: needs an account | MiLogin for Business account |
| SMART buses | GTFS-realtime vehicle positions | Set SWIFTLY_API_KEY in .env |
| Birds | JSON | EBIRD_API_KEY |
| AIS Stream | AIS position and static messages over websocket | AISSTREAM_API_KEY (free at aisstream.io) |
| AISHub data exchange | Latest vessel positions JSON | AISHUB_USERNAME (run and share an AIS receiver) |

## Integrated (19)

| Source | Provider | Class | State | Age | Response | License | Known limitations |
|---|---|---|---|---|---|---|---|
| [Detroit Metro airport status](https://nasstatus.faa.gov/) | FAA | live | – | – | – | U.S. government work, public domain | Shows ground stops, ground delay programs and delays only when the FAA lists one. |
| [Pilot reports near Detroit Metro](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | live | – | – | – | U.S. government work, public domain | Turbulence, icing and wind shear reports only. |
| [Live aircraft positions (adsb.fi, fallback adsb.lol)](https://github.com/adsbfi/opendata) | adsb.fi / adsb.lol | live | – | – | ~0.2 s HTTP, position a… | adsb.fi: personal, non-commercial use, must cite and link a… | PIA, LADD, military, government, police, medical and unowned rotorcraft are withheld. Private aircraft carry a salted id and no registratio… |
| [Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/) | USGS | live | – | – | 0.29 s | US Government work, public domain | Small events can appear hours later, after review. |
| [Local storm reports](https://mesonet.agron.iastate.edu/request/gis/lsrs.phtml) | NWS via the Iowa Environmental Mesonet | live | – | – | – | NWS reports are public domain; the Mesonet asks for credit | Spotter remarks are redacted of anything personal. |
| [Weather alerts](https://www.weather.gov/documentation/services-web-api) | National Weather Service, Detroit/Ponti… | live | – | – | – | U.S. government work, public domain | Kept by county SAME code or by polygon overlap with the box. |
| [Wildlife seen in the last 48 h](https://api.inaturalist.org/v2/docs/) | iNaturalist | near-real-time | – | – | 0.69 to 1.2 s | per observation, mostly CC BY-NC | People excluded by taxon. Positions rounded to 100 m, obscured ones to 0.1 degree and kept obscured. No observer names; photos only when CC… |
| [Border wait times into Canada](https://www.cbsa-asfc.gc.ca/bwt-taf/menu-eng.html) | Canada Border Services Agency | near-real-time | – | – | – | Open Government Licence – Canada, credit "Contains informat… | Canada-bound only. |
| [Border wait times into the U.S.](https://bwt.cbp.gov/) | U.S. Customs and Border Protection | near-real-time | – | – | – | U.S. government work, public domain | CBP has refused data-centre addresses (Windsor-Essex fork); CBP_URL can point at a relay. |
| [Asteroid close approaches](https://ssd-api.jpl.nasa.gov/doc/cad.html) | NASA JPL CNEOS | scheduled | – | – | 0.36 to 0.64 s | US Government work, public domain | Sizes are a range inferred from brightness. |
| [Moon, planets, meteor showers, eclipses](https://www.imo.net/) | Computed (Meeus; JPL approximate elemen… | scheduled | – | – | – | own computation | Moon 0.02 degree, planets a few arcminutes; planet magnitudes rough. |
| [Satellites overhead and ISS/Tiangong/Hubble passes](https://celestrak.org/NORAD/documentation/gp-data-formats.php) | CelesTrak + local SGP4 | live | – | – | 0.46 to 3.8 s | free, credit CelesTrak (as commonly published by the provid… | Basis is estimated. Near-Earth orbits only. Elements refreshed every 6 h (limit 1 per 2 h). Reboosts shift passes by seconds to minutes unt… |
| [DDOT buses](https://detroitmi.gov/departments/detroit-department-transportation) | Detroit Department of Transportation | live | – | – | – | Static GTFS: City of Detroit open data, use and derived pro… | No licence for the realtime feed yet (risk R3). The static zip is on detroitmi.gov. |
| [MoGo bike share docks](https://mogodetroit.org/) | MoGo (Detroit Bike Share) | live | – | – | – | Published as a public GBFS feed and listed in the GBFS syst… | Docked stations only; free-floating scooters (Lime, Bird, Spin) also publish GBFS and are left out. |
| [QLine streetcar](https://qlinedetroit.com/) | QLine Detroit (M-1 Rail) | live | – | – | – | Static GTFS: use and derived products allowed without attri… | Served from the vendor's S3 bucket; the address may change with the vendor. |
| [Transit Windsor buses](https://www.citywindsor.ca/residents/transitwindsor) | Transit Windsor | live | – | – | – | Open Government Licence – The Corporation of the City of Wi… | The Windsor side of the box. Served by the city's vendor host, mapstrat.com. |
| [Open Waters AIS](https://openwaters.io/api/ais/) | Open Waters | live | – | – | median 40 s, 90% under … | Free personal use, beta, no SLA. Volunteer-receiver data CC… | Depends on volunteer receivers near the harbor; one station supplies most positions. Aids to navigation and base stations are dropped. Boat… |
| [Detroit River and Lake St. Clair levels](https://api.tidesandcurrents.noaa.gov/api/prod/) | NOAA CO-OPS | live | – | – | – | U.S. government work, public domain | Heights above Low Water Datum. Shown as gauges only: the lakes have no tide, and the engine's tide setting would label lake level as tide. |
| [Current weather at the airport nearest the city](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | near-real-time | – | – | – | Public domain (US government work) | One airport stands for the whole city, and a METAR gives no snow depth. Rain and snow rates are rough, from the reported intensity. A city … |

## Restricted (1)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [MDOT Mi Drive camera stills](https://www.michigan.gov/en/mdot/About/Mi-Drive-Disclaimer) | Michigan Department of Transportation | not tested | Left off until MDOT gives written permission to relay stills. |

## Unavailable (1)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [Detroit People Mover](https://detroitdata.org/dataset/detroit-people-mover-gtfs-rt) | Detroit Transportation Corporation | not tested | No vehicle positions are published, only service alerts. The loop is drawn on the map from its static GTFS (bake.json); trains are not shown rather t… |

## Rejected (1)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [WeatherBug traffic cameras](https://www.weatherbug.com/) | WeatherBug | not tested | Not usable. Camera previews come from the agencies that own the cameras. |
