# Living Southeast Michigan

Southeast Michigan from Saginaw and Port Huron to Monroe, with Windsor and Sarnia across the border and the edge of Toledo, as one world on the
Living Boston engine: about 156 by 201 km. The ground is kept at 20 height samples a km so the region fits one world;
buildings, streets and water keep full detail. Living Detroit is a separate, closer city in the same fork. Every feed
here is a short call into `cities/_shared/`.

```sh
CITY=southeast-michigan npm run bake    # Michigan, Ontario and Ohio extracts, cut to the box and merged, then the worldwide recipe
CITY=southeast-michigan npm run dev
CITY=southeast-michigan npm test
```

- **Live buses**: Magic Bus, DDOT, the QLine, Transit Windsor and MTA Flint, from their GTFS-realtime feeds.
- **By timetable**: TheRide, Blue Water Area Transit, Lake Erie Transit and STARS, each bus marked "Timetable position, not GPS".
- **SMART**: live once `SWIFTLY_API_KEY` is set in `.env` (a key from Swiftly).
- **Also**: border waits at the three Windsor crossings and the Blue Water Bridge, MoGo docks, NWS alerts and storm reports,
  NOAA water levels, seven USGS river gauges, Detroit Metro status and pilot reports, Ontario 511 once
  `ONTARIO_511_KEY` is set, and the engine's aircraft, ships, weather, sky, earthquakes and wildlife.

TheRide's realtime API is given out on request (theride.org/business/software-developers). An optional
`USGS_API_KEY` lifts the river gauges' request limit. See `TESTS.md`.
