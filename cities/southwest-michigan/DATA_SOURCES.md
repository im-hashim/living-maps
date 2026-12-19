# Data sources

Generated 2026-12-19 18:28 UTC by `npm run registry` from the registry files. Do not edit by hand; edit the registry.

**27 sources investigated.** 23 integrated with no credentials, 3 integrated but waiting for a key, 0 baked into the city, 0 verified but not integrated, 1 restricted by terms or access, 0 unavailable, 0 rejected.

Classes: *live*, *near-real-time*, *scheduled*, *historical*, *static*, *simulated*. "Age" is how old the newest observation was when we last heard from the source. Full fields (endpoints, limits, licenses, caveats) are in the registry files and in the app under data sources.

## Waiting for a key

| Source | What it adds | To activate |
|---|---|---|
| Birds | JSON | EBIRD_API_KEY |
| AIS Stream | AIS position and static messages over websocket | AISSTREAM_API_KEY (free at aisstream.io) |
| AISHub data exchange | Latest vessel positions JSON | AISHUB_USERNAME (run and share an AIS receiver) |

## Integrated (23)

| Source | Provider | Class | State | Age | Response | License | Known limitations |
|---|---|---|---|---|---|---|---|
| [Gerald R. Ford International airport status](https://nasstatus.faa.gov/) | FAA | live | – | – | – | U.S. government work, public domain | Shows ground stops, ground delay programs and delays only when the FAA lists one. |
| [Pilot reports near Gerald R. Ford International](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | live | – | – | – | U.S. government work, public domain | Turbulence, icing and wind shear reports only. |
| [Live aircraft positions (adsb.fi, fallback adsb.lol)](https://github.com/adsbfi/opendata) | adsb.fi / adsb.lol | live | – | – | ~0.2 s HTTP, position a… | adsb.fi: personal, non-commercial use, must cite and link a… | PIA, LADD, military, government, police, medical and unowned rotorcraft are withheld. Private aircraft carry a salted id and no registratio… |
| [Earthquakes](https://earthquake.usgs.gov/fdsnws/event/1/) | USGS | live | – | – | 0.29 s | US Government work, public domain | Small events can appear hours later, after review. |
| [Local storm reports](https://mesonet.agron.iastate.edu/request/gis/lsrs.phtml) | NWS via the Iowa Environmental Mesonet | live | – | – | – | NWS reports are public domain; the Mesonet asks for credit | Spotter remarks are redacted of anything personal. |
| [Weather alerts](https://www.weather.gov/documentation/services-web-api) | National Weather Service, Grand Rapids … | live | – | – | – | U.S. government work, public domain | Kept by county SAME code or by polygon overlap with the box. |
| [Wildlife seen in the last 48 h](https://api.inaturalist.org/v2/docs/) | iNaturalist | near-real-time | – | – | 0.69 to 1.2 s | per observation, mostly CC BY-NC | People excluded by taxon. Positions rounded to 100 m, obscured ones to 0.1 degree and kept obscured. No observer names; photos only when CC… |
| [Asteroid close approaches](https://ssd-api.jpl.nasa.gov/doc/cad.html) | NASA JPL CNEOS | scheduled | – | – | 0.36 to 0.64 s | US Government work, public domain | Sizes are a range inferred from brightness. |
| [Moon, planets, meteor showers, eclipses](https://www.imo.net/) | Computed (Meeus; JPL approximate elemen… | scheduled | – | – | – | own computation | Moon 0.02 degree, planets a few arcminutes; planet magnitudes rough. |
| [Satellites overhead and ISS/Tiangong/Hubble passes](https://celestrak.org/NORAD/documentation/gp-data-formats.php) | CelesTrak + local SGP4 | live | – | – | 0.46 to 3.8 s | free, credit CelesTrak (as commonly published by the provid… | Basis is estimated. Near-Earth orbits only. Elements refreshed every 6 h (limit 1 per 2 h). Reboosts shift passes by seconds to minutes unt… |
| [Amtrak trains, by timetable](https://www.amtrak.com/) | Amtrak | scheduled | – | – | – | Amtrak publishes its GTFS openly; no separate licence read … | No realtime feed found. Placed by timetable and marked scheduled. At most 12 shown. Only trains inside the box are placed. |
| [Battle Creek Transit, by timetable](https://www.transit.land/feeds/f-cityofbattlecreek~mi~us) | City of Battle Creek | scheduled | – | – | – | Listed in the Transitland atlas with no licence given (read… | No realtime feed found. Placed by timetable and marked scheduled. At most 30 shown. |
| [Harbor Transit, by timetable](https://www.transit.land/feeds/f-harbortransit~mi~us) | Harbor Transit Multi-Modal Transportati… | scheduled | – | – | – | Listed in the Transitland atlas with no licence given (read… | No realtime feed found. Placed by timetable and marked scheduled. At most 20 shown. |
| [JATA buses, by timetable](https://www.mijata.org/) | Jackson Area Transportation Authority | scheduled | – | – | – | Listed in the Transitland atlas with no licence given (read… | No realtime feed found. Placed by timetable and marked scheduled. At most 30 shown. |
| [Kalamazoo Metro buses](https://www.kmetro.com/) | Central County Transportation Authority… | live | – | – | – | Listed in the Transitland atlas with no licence given (read… | No published licence. |
| [Macatawa Area Express, by timetable](https://catchamax.org/) | Macatawa Area Express | scheduled | – | – | – | Atlas record links the agency's routes page as its licence;… | No realtime feed found. Placed by timetable and marked scheduled. At most 30 shown. |
| [Muskegon Area Transit buses](https://www.transit.land/feeds/f-muskegon~area~transit) | Muskegon Area Transit System | live | – | – | – | Listed in the Transitland atlas with no licence given (read… | No published licence. Feed hosted by the vendor Connexionz. |
| [TCATA buses, by timetable](https://www.transit.land/feeds/f-twincitiesareatransportationauthority~mi~us) | Twin Cities Area Transportation Authori… | scheduled | – | – | – | Listed in the Transitland atlas with no licence given (read… | No realtime feed found. Placed by timetable and marked scheduled. At most 20 shown. |
| [The Rapid buses](https://www.ridetherapid.org/) | Interurban Transit Partnership (The Rap… | live | – | – | – | Listed in the Transitland atlas with no licence given (read… | No published licence. Feed hosted on the agency's InfoPoint server. |
| [Open Waters AIS](https://openwaters.io/api/ais/) | Open Waters | live | – | – | median 40 s, 90% under … | Free personal use, beta, no SLA. Volunteer-receiver data CC… | Depends on volunteer receivers near the harbor; one station supplies most positions. Aids to navigation and base stations are dropped. Boat… |
| [Lake Michigan level](https://api.tidesandcurrents.noaa.gov/api/prod/) | NOAA CO-OPS | live | – | – | – | U.S. government work, public domain | Heights above Low Water Datum. Shown as gauges only: the lakes have no tide, and the engine's tide setting would label lake level as tide. |
| [River gauges](https://api.waterdata.usgs.gov/docs/ogcapi/migration/) | U.S. Geological Survey | live | – | – | – | U.S. government work, public domain | Uses the new USGS Water Data API, since the old WaterServices close in early 2027. Field names were read from USGS's migration guide (2026-… |
| [Current weather at the airport nearest the city](https://aviationweather.gov/data/api/) | NOAA Aviation Weather Center | near-real-time | – | – | – | Public domain (US government work) | One airport stands for the whole city, and a METAR gives no snow depth. Rain and snow rates are rough, from the reported intensity. A city … |

## Restricted (1)

| Source | Provider | Tested | Why |
|---|---|---|---|
| [CATA buses](https://developers.cata.org/) | Capital Area Transportation Authority | not tested | Not used until a CATA developer key and its licence agreement are in place; the realtime feed is plain http. |
