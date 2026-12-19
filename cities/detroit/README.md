# Living Detroit

The City of Detroit and its riverfront, with Windsor's across the river, on the Living Boston engine. Part of the
Living Michigan fork; feeds it shares with other Michigan cities are in `cities/_shared/`.

```sh
CITY=detroit npm run bake      # Michigan + Ontario OpenStreetMap, cut and merged (bake.sh), then the worldwide recipe
CITY=detroit npm run dev       # http://localhost:5173
CITY=detroit npm test
```

The bake downloads about 1.3 GB of OpenStreetMap (Michigan and Ontario) and keeps only the box.

## Live now, with no key

DDOT buses, the QLine, Transit Windsor buses, MoGo docks, NWS alerts and storm reports, Detroit River and Lake St.
Clair levels, border waits both ways at the tunnel and both bridges, FAA status and pilot reports at Detroit Metro, and
the engine's worldwide feeds (aircraft, ships, weather, sky, earthquakes, wildlife).

## Waiting on a sign-up (put the key in `.env`; the feed starts by itself)

| Feed | Variable | Where |
|---|---|---|
| SMART buses | `SWIFTLY_API_KEY` | https://goswift.ly/realtime-api-key |
| Ontario 511 roads and camera stills (Windsor side) | `ONTARIO_511_KEY` | https://511on.ca/developers |
| MDOT traffic events and signs | none yet: no adapter until the account shows the format | MiLogin for Business, terms from MDOT-ITS-Data@Michigan.gov |
| MDOT camera stills | none: needs MDOT's written permission first | MDOT |

Nothing on the map is simulated. The People Mover publishes no vehicle positions, so its loop is drawn without trains.
See `TESTS.md` for what each part does, its tests and known limits.
