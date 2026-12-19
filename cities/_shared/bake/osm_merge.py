"""Cut one or more OpenStreetMap extracts to the city's box and merge them into one file.

    python osm_merge.py [--unlabel-military] OUT.osm.pbf IN1.osm.pbf [IN2.osm.pbf ...]

A box that crosses a border (Detroit's takes in Windsor, Ontario) needs two Geofabrik extracts, and the engine's bake
reads one. For each input this keeps every node inside the box (with a margin), every way that touches one, and every
relation with a member kept, then completes them from the same file (osmium.BackReferenceWriter), so ways and
multipolygons that run out of the box stay whole. The cut files are then merged in id order with duplicates dropped
(objects on both sides of the border appear in both extracts). Memory stays flat: ids are held in compact id sets,
and nothing but the cut is ever written.

--unlabel-military drops the names of military land, bases and air force stations (landuse=military, military=*,
aerodrome:type=military), so the map draws their shapes but labels none of them. India's Geospatial Guidelines ask
that defence sites are not labelled; Hyderabad uses it.

The box comes from cities/$CITY/city.json through tools/bake/geo.py (S, W, N, E), padded as osm_extract.py pads it.
Needs pyosmium 4 or newer (tools/bake/requirements.txt).
"""
import os, sys, tempfile, osmium

PAD = 0.02  # degrees: a little more than osm_extract.py's 0.015, so nothing it reads is cut


def box():
    if os.environ.get('MERGE_BOX'):  # S,W,N,E: for tests, without a city
        return tuple(float(v) for v in os.environ['MERGE_BOX'].split(','))
    sys.path.insert(0, os.path.join(os.environ.get('ROOT', '.'), 'tools', 'bake'))
    from geo import S, W, N, E  # noqa: E402  (reads the city's bounds)
    return S, W, N, E


def military(tags):
    """True for a defence site: military land, a base, a range, an air force station."""
    return tags.get('landuse') == 'military' or 'military' in tags or tags.get('aerodrome:type') == 'military' or tags.get('aerodrome') == 'military'


def unlabelled(o):
    """The object without any name tags, for a defence site; the object itself otherwise."""
    if not military(o.tags):
        return o
    return o.replace(tags={t.k: t.v for t in o.tags if not (t.k == 'name' or t.k.startswith('name:') or t.k in ('official_name', 'alt_name', 'short_name', 'old_name'))})


def cut(src, dst, s, w, n, e, unlabel=False):
    """Write the part of src that touches the box to dst, with ways and relations completed from src."""
    nodes, ways = osmium.index.IdSet(), osmium.index.IdSet()
    kept, inside = 0, 0
    fix = unlabelled if unlabel else (lambda o: o)
    with osmium.BackReferenceWriter(dst, ref_src=src, overwrite=True) as out:
        for o in osmium.FileProcessor(src):  # PBF order: nodes, then ways, then relations
            if o.is_node():
                loc = o.location
                if loc.valid() and s - PAD <= loc.lat <= n + PAD and w - PAD <= loc.lon <= e + PAD:
                    nodes.set(o.id); out.add_node(fix(o)); kept += 1
                    inside += s <= loc.lat <= n and w <= loc.lon <= e
            elif o.is_way():
                if any(nodes.get(r.ref) for r in o.nodes):
                    ways.set(o.id); out.add_way(fix(o)); kept += 1
            elif o.is_relation():
                if any((m.type == 'n' and nodes.get(m.ref)) or (m.type == 'w' and ways.get(m.ref)) for m in o.members):
                    out.add_relation(fix(o)); kept += 1
    return kept, inside


def merge(parts, dst):
    """Merge cut files in id order; an object found in more than one is written once."""
    reader = osmium.MergeInputReader()
    for p in parts:
        reader.add_file(p)
    with osmium.SimpleWriter(dst, overwrite=True) as w:
        reader.apply(w)


def main(argv):
    unlabel = '--unlabel-military' in argv
    argv = [a for a in argv if a != '--unlabel-military']
    if len(argv) < 3:
        sys.exit(__doc__)
    out, inputs = argv[1], argv[2:]
    s, w, n, e = box()
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(out))) as tmp:
        parts, inside = [], 0
        for i, src in enumerate(inputs):
            p = os.path.join(tmp, f'part_{i}.osm.pbf')
            k, ins = cut(src, p, s, w, n, e, unlabel)
            print(f'{src}: {k} objects touch the box, {ins} nodes inside it', flush=True)
            parts.append(p); inside += ins
        if not inside:
            sys.exit('none of the extracts has anything inside the box: check "osm" in bake.json')
        merge(parts, os.path.join(tmp, 'merged.osm.pbf'))
        os.replace(os.path.join(tmp, 'merged.osm.pbf'), out)  # same folder, so the swap is atomic
    print(f'merged into {out}')


if __name__ == '__main__':
    main(sys.argv)
