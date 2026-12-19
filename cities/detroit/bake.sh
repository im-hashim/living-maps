#!/bin/sh
# Detroit: the worldwide recipe (tools/bake/world.sh) with one step in front of it. The box takes in Windsor, across the
# river, so the map needs Ontario's OpenStreetMap extract as well as Michigan's, and the engine reads one file. This
# downloads every extract in bake.json ("osm", then "osm_more"), cuts each to the box with ways and relations kept
# whole (cities/_shared/bake/osm_merge.py, pyosmium only, no osmium-tool), merges them into region.osm.pbf, and hands over to the
# worldwide recipe, which then skips its own download. Ontario's extract is about 1 GB; it is deleted after the cut
# unless KEEP_OSM=1.
set -e
: "${ROOT:?run this with: npm run bake}"; cd "$ROOT"; C=cities/$CITY; V=$ROOT/.geo/venv-world
[ -x "$V/bin/python" ] || { uv venv -q --python 3.12 "$V"; uv pip install -q --python "$V/bin/python" -r tools/bake/requirements.txt; }
mkdir -p "$G/osm"
if [ ! -s "$G/osm/region.osm.pbf" ]; then
  parts=""; i=0
  for u in $("$V/bin/python" -c "import json; d=json.load(open('$C/bake.json')); print(' '.join([d['osm']] + d.get('osm_more', [])))"); do
    f="$G/osm/src_$i.osm.pbf"; i=$((i + 1)); parts="$parts $f"
    [ -s "$f" ] || { echo "downloading $u"; curl -fSL --retry 8 --retry-delay 60 --retry-all-errors --connect-timeout 30 --speed-limit 20000 --speed-time 120 -o "$f.part" "$u" && mv "$f.part" "$f"; }
  done
  # shellcheck disable=SC2086  # the list is ours and holds no spaces
  "$V/bin/python" cities/_shared/bake/osm_merge.py "$G/osm/region.osm.pbf" $parts
  [ "$KEEP_OSM" = 1 ] || rm -f $parts
fi
exec sh tools/bake/world.sh
