# Living Hyderabad

Hyderabad from Charminar to HITEC City and Rajiv Gandhi International, on the Living Boston engine. The first Living
city in India, in the Living Michigan fork.

```sh
CITY=hyderabad npm run bake    # India southern-zone OpenStreetMap (about 540 MB), cut to the box, defence sites unnamed
CITY=hyderabad npm run dev     # http://localhost:5173
CITY=hyderabad npm test
```

## What moves, and on what

- **Hyderabad Metro and TGSRTC city buses**: placed by their published timetables, because neither publishes live
  positions. Every vehicle's card says "Timetable position, not GPS". At most 500 buses are shown at once.
- **MMTS**: drawn as lines. Its open timetable dates from 2019, so no trains are shown rather than wrong ones.
- **Aircraft, weather, sky, earthquakes, wildlife**: the engine's worldwide feeds, plus observed weather from the VOHS and
  Begumpet METARs.

The engine gained three general settings for this city, each in its own commit: `seasons: "monsoon"`, `drive: "left"`
and timetable transit (a `transit` entry with `gtfs` and no `vehicles`). The next Indian city uses them as they are.

## Waiting on a sign-up or a yes

| Feed | Variable | Note |
|---|---|---|
| Air quality (CPCB and TSPCB monitors through OpenAQ) | `OPENAQ_API_KEY` | free key; the feed starts by itself |
| Camera stills (Windy) | none yet | no Hyderabad camera confirmed; the key needs your yes |

See `TESTS.md` for what each part does, its tests and known limits.
