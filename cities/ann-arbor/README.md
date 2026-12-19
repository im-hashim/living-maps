# Living Ann Arbor

Ann Arbor and Ypsilanti on the Living Boston engine, the second Michigan city in this fork. Every feed is a short call
into `cities/_shared/`, so this folder is also the test that a new Michigan city needs no engine change.

```sh
CITY=ann-arbor npm run bake    # the worldwide recipe from Michigan's OpenStreetMap extract
CITY=ann-arbor npm run dev
CITY=ann-arbor npm test
```

- **Magic Bus**: live, from the university's GTFS-realtime feed.
- **TheRide**: by timetable, each bus marked "Timetable position, not GPS", until TheRide grants realtime access.
- **Also**: NWS alerts and storm reports, the Huron River gauge (USGS), Detroit Metro status and pilot reports, and the
  engine's aircraft, weather, sky, earthquakes and wildlife.

Waiting on you: TheRide's realtime API is by request (theride.org/business/software-developers). An optional
`USGS_API_KEY` lifts the river gauge's request limit. See `TRACEABILITY.md`.
