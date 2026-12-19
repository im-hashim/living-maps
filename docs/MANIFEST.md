# Reading a published city from another program

A city published as a static site (tools/static-site.mjs, docs/CLOUDFLARE.md) carries a description of itself that
other programs can read. These files are sent with `Access-Control-Allow-Origin: *`, so a page on any site can fetch them:

| Path | What it is |
| --- | --- |
| `/manifest.json` | the cities in this site and where each one's manifest is |
| `<city>/manifest.json` | one city: its bounds, frame, formats and where its tiles are |
| `<city>/meta.json` | the full frame and tile list the app itself reads |
| `<city>/pk/index.json` | every tile pack, by kind |
| `<city>/pk/<kind>/<px>_<py>.bin` | the packs |

`<city>` is `/city` for a site of one city, or `/<region>/city` for a site of regions (for example `/southeast/city`).
Everything else on the site is the app and is not meant to be read this way.

## Versions

Check these before reading anything else. A change that an older reader would misread gets a new value.

- `version` in both manifests: 1.
- `tiles.format`: `LBT2`, also the first four bytes of every tile once it is ungzipped.
- `packs.format`: `LBP1`, also the first four bytes of every pack.
- `meta.json` repeats them as `format: {"manifest": 1, "tile": "LBT2", "pack": "LBP1"}`.

New fields may be added without a new version; a reader ignores fields it does not know.

## /manifest.json

```json
{ "format": "living-site", "version": 1,
  "cities": [ { "id": "southeast-michigan", "name": "Southeast Michigan", "path": "/southeast/",
                "manifest": "/southeast/city/manifest.json",
                "bounds": { "south": 41.69, "west": -84.3, "north": 43.5, "east": -82.4 } } ] }
```

## <city>/manifest.json

```json
{ "format": "living-city", "version": 1,
  "id": "detroit", "name": "Detroit", "built": "2026-12-19", "v": "3f1c0a9b2e",
  "bounds": { "south": 42.2, "west": -83.3, "north": 42.48, "east": -82.86 },
  "origin": { "lat": 42.3314, "lon": -83.0458 },
  "frame": { "units": "m", "x": "east", "y": "north", "metresPerDegree": { "lat": 111073.3, "lon": 82354.1 } },
  "tiles": { "format": "LBT2", "size": 1000, "encoding": "gzip", "kinds": { "g": "ground, 1 km", "b": "buildings" } },
  "height": { "path": "height.bin", "cell": 31.25, "x0": -21000, "y0": -15000, "width": 1281, "height": 1025 },
  "packs": { "format": "LBP1", "side": 4, "path": "pk/{kind}/{px}_{py}.bin", "index": "pk/index.json", "count": 812 },
  "files": { "meta": "meta.json", "places": "places.json", "shapes": "shapes.json" } }
```

- Paths inside are relative to the manifest's own folder.
- `v` changes whenever the baked content changes; use it to refresh a cache.
- The frame is flat: `x = (lon - origin.lon) * metresPerDegree.lon`, `y = (lat - origin.lat) * metresPerDegree.lat`.
- Tile `(tx, ty)` of a kind covers `x` from `tx * size` to `(tx + 1) * size` metres, and the same for `y`. The far kinds
  (`f`, `l`: 4 km, `w`: 16 km) are indexed on their own coarser grid; `meta.json` lists which tiles exist.
- `height.bin` is int16, 1/16 m, `width` by `height` samples starting at (`x0`, `y0`), `cell` metres apart.

## Packs

Tile `(tx, ty)` of kind `k` is in pack `k/<px>_<py>.bin` with `px = floor(tx / side)` and `py = floor(ty / side)`.
A pack is little-endian: `"LBP1"`, a uint32 count, then per tile an int32 x, int32 y, uint32 offset and uint32 length,
then the tiles. Offsets count from the end of that table. Each tile is a gzip of an `LBT2` tile, as in the repository's
web/src/engine/codec.ts. `pk/index.json` is `{"format": "LBP1", "side": 4, "packs": {"g": [[px, py], ...], ...}}`.

Pages does not answer range requests, so fetch a whole pack.

## Speed limits and signs in the ground tiles

A ground tile (`g`) may carry two extra fields in its JSON header, beside `s`, for programs that drive the map.
Positions are metres from the tile's south-west corner, `x` east and `y` north.

- `lim`: `[[limit, unit, class, [x0, y0, x1, y1, ...]], ...]`, the posted limit of each road that has one in
  OpenStreetMap (`maxspeed`), along the road's centreline as clipped to the tile. `unit` is `mph` or `km/h`, as
  posted. `class` runs from 0 (motorway) through 1 trunk, 2 primary, 3 secondary, 4 tertiary, 5 residential,
  6 service, 7 pedestrian, 8 footway or cycleway to 9 track. A road with no limit mapped is left out.
- `sg`: `[[kind, x, y], ...]`, the stop (`s`) and give-way or yield (`y`) signs mapped in OpenStreetMap.

`places.json` also lists `speeds` (`[limit, unit, x, y]`, a sign about every 5 km along highways) and `signs`
(`[kind, x, y]`), in the city's frame, as the page draws them.

