#!/bin/sh
# Hyderabad: the worldwide recipe (tools/bake/world.sh) with one step in front of it. Geofabrik's India southern-zone
# extract (about 540 MB) is cut to the box and the names of defence sites are dropped (cities/_shared/bake/osm_merge.py
# --unlabel-military), so cantonments and air force stations are drawn but not labelled, as India's Geospatial
# Guidelines 2021 ask. Terrain stays the worldwide bake's open 30 m elevation, inside the guidelines' limits.
# The step stops if the extract has nothing inside the box (a wrong zone). The extract is deleted after the cut unless KEEP_OSM=1.
set -e
: "${ROOT:?run this with: npm run bake}"; cd "$ROOT"; C=cities/$CITY; V=$ROOT/.geo/venv-world
[ -x "$V/bin/python" ] || { uv venv -q --python 3.12 "$V"; uv pip install -q --python "$V/bin/python" -r tools/bake/requirements.txt; }
mkdir -p "$G/osm"
if [ ! -s "$G/osm/region.osm.pbf" ]; then
  u=$("$V/bin/python" -c "import json; print(json.load(open('$C/bake.json'))['osm'])"); f="$G/osm/src.osm.pbf"
  [ -s "$f" ] || { echo "downloading $u"; curl -fSL --retry 8 --retry-delay 60 --retry-all-errors --connect-timeout 30 --speed-limit 20000 --speed-time 120 -o "$f.part" "$u" && mv "$f.part" "$f"; }
  "$V/bin/python" cities/_shared/bake/osm_merge.py --unlabel-military "$G/osm/region.osm.pbf" "$f"
  [ "$KEEP_OSM" = 1 ] || rm -f "$f"
fi
exec sh tools/bake/world.sh
