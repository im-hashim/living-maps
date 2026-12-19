"""Cut several OpenStreetMap extracts to the city's box and merge them into one file.

    python osm_merge.py OUT.osm.pbf IN1.osm.pbf [IN2.osm.pbf ...]

A box that crosses a border (Detroit's takes in Windsor, Ontario) needs two Geofabrik extracts, and the engine's bake
reads one. For each input this keeps every node inside the box (with a margin), every way that touches one, and every
relation with a member kept, then completes them from the same file (osmium.BackReferenceWriter), so ways and
multipolygons that run out of the box stay whole. The cut files are then merged in id order with duplicates dropped
(objects on both sides of the border appear in both extracts). Memory stays flat: ids are held in compact id sets,
and nothing but the cut is ever written.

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


def cut(src, dst, s, w, n, e):
    """Write the part of src that touches the box to dst, with ways and relations completed from src."""
    nodes, ways = osmium.index.IdSet(), osmium.index.IdSet()
    kept = 0
    with osmium.BackReferenceWriter(dst, ref_src=src, overwrite=True) as out:
        for o in osmium.FileProcessor(src):  # PBF order: nodes, then ways, then relations
            if o.is_node():
                loc = o.location
                if loc.valid() and s - PAD <= loc.lat <= n + PAD and w - PAD <= loc.lon <= e + PAD:
                    nodes.set(o.id); out.add_node(o); kept += 1
            elif o.is_way():
                if any(nodes.get(r.ref) for r in o.nodes):
                    ways.set(o.id); out.add_way(o); kept += 1
            elif o.is_relation():
                if any((m.type == 'n' and nodes.get(m.ref)) or (m.type == 'w' and ways.get(m.ref)) for m in o.members):
                    out.add_relation(o); kept += 1
    return kept


def merge(parts, dst):
    """Merge cut files in id order; an object found in more than one is written once."""
    reader = osmium.MergeInputReader()
    for p in parts:
        reader.add_file(p)
    with osmium.SimpleWriter(dst, overwrite=True) as w:
        reader.apply(w)


def main(argv):
    if len(argv) < 3:
        sys.exit(__doc__)
    out, inputs = argv[1], argv[2:]
    s, w, n, e = box()
    with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(out))) as tmp:
        parts = []
        for i, src in enumerate(inputs):
            p = os.path.join(tmp, f'part_{i}.osm.pbf')
            print(f'{src}: {cut(src, p, s, w, n, e)} objects touch the box', flush=True)
            parts.append(p)
        merge(parts, os.path.join(tmp, 'merged.osm.pbf'))
        os.replace(os.path.join(tmp, 'merged.osm.pbf'), out)  # same folder, so the swap is atomic
    print(f'merged into {out}')


if __name__ == '__main__':
    main(sys.argv)
