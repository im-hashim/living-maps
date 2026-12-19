# Living Southeast Michigan

Ann Arbor, Ypsilanti, Canton, Plymouth, Northville, Farmington Hills and Dearborn as one world on the Living Boston
engine, with Detroit Metro airport in the middle. Living Detroit is a separate city in the same fork. Every feed here
is a short call into `cities/_shared/`.

```sh
CITY=southeast-michigan npm run bake    # the worldwide recipe from Michigan's OpenStreetMap extract
CITY=southeast-michigan npm run dev
CITY=southeast-michigan npm test
```

- **Magic Bus**: live, from the university's GTFS-realtime feed.
- **TheRide**: by timetable, each bus marked "Timetable position, not GPS", until TheRide grants realtime access.
- **SMART**: live once `SWIFTLY_API_KEY` is set in `.env` (a key from Swiftly).
- **Also**: NWS alerts and storm reports, Huron and Rouge river gauges (USGS), Detroit Metro status and pilot reports, and the
  engine's aircraft, weather, sky, earthquakes and wildlife.

TheRide's realtime API is given out on request (theride.org/business/software-developers). An optional
`USGS_API_KEY` lifts the river gauges' request limit. See `TESTS.md`.
