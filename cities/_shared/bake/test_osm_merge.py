"""UT-01 (Detroit) and the defence-site rule (Hyderabad) for osm_merge: the cut keeps a Detroit street and a Windsor street, drops what is far away, completes a way that
runs out of the box, and writes an object found in both extracts once.

    .geo/venv-world/bin/python -I cities/_shared/bake/test_osm_merge.py      (or any Python with pyosmium 4)
The two extracts are made up here, a handful of objects each; nothing is downloaded.
"""
import os, sys, tempfile, unittest, importlib.util
import osmium
from osmium.osm import mutable as m

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('osm_merge', os.path.join(HERE, 'osm_merge.py'))
osm_merge = importlib.util.module_from_spec(spec); spec.loader.exec_module(osm_merge)
BOX = (42.2, -83.3, 42.47, -82.86)  # the Detroit city.json bounds


def write(path, objs):
    with osmium.SimpleWriter(path, overwrite=True) as w:
        for o in objs:
            {m.Node: w.add_node, m.Way: w.add_way, m.Relation: w.add_relation}[type(o)](o)


def node(i, lat, lon): return m.Node(id=i, location=(lon, lat), version=1)
def way(i, refs, **tags): return m.Way(id=i, nodes=refs, tags=tags, version=1)


class OsmMerge(unittest.TestCase):
    def test_cut_and_merge(self):
        with tempfile.TemporaryDirectory() as d:
            mi, on, out = (os.path.join(d, f) for f in ('mi.osm.pbf', 'on.osm.pbf', 'out.osm.pbf'))
            write(mi, [node(1, 42.33, -83.05), node(2, 42.335, -83.04), node(3, 43.5, -84.0), node(4, 43.6, -84.1),
                       node(9, 42.31, -83.07), node(10, 42.80, -83.07),
                       way(100, [1, 2], highway='residential', name='Woodward Avenue'), way(101, [3, 4], highway='primary', name='Far Road'),
                       way(102, [9, 10], waterway='river', name='Long River'),
                       m.Relation(id=500, members=[('w', 102, 'outer')], tags={'type': 'waterway'}, version=1)])
            write(on, [node(9, 42.31, -83.07), node(20, 42.31, -83.03), node(21, 42.305, -83.02), node(22, 45.0, -79.0), node(23, 45.1, -79.1),
                       way(200, [20, 21], highway='residential', name='Ouellette Avenue'), way(201, [22, 23], highway='primary', name='Ottawa Road'),
                       way(202, [9, 20], highway='trunk', name='Bridge')])
            os.environ['MERGE_BOX'] = ','.join(map(str, BOX))
            osm_merge.main(['osm_merge.py', out, mi, on])
            got = [(o.type_str(), o.id, o.tags.get('name')) for o in osmium.FileProcessor(out)]
            names = {n for _, _, n in got if n}
            self.assertIn('Woodward Avenue', names)       # Detroit side
            self.assertIn('Ouellette Avenue', names)      # Windsor side
            self.assertNotIn('Far Road', names)
            self.assertNotIn('Ottawa Road', names)
            ids = [(t, i) for t, i, _ in got]
            self.assertEqual(len(ids), len(set(ids)))     # node 9 is in both extracts, written once
            self.assertIn(('n', 10), ids)                 # the river's far end, outside the box, completes the way
            self.assertIn(('r', 500), ids)
            self.assertEqual(ids, sorted(ids, key=lambda x: ('nwr'.index(x[0]), x[1])))  # sorted, as the engine's reader expects

    def test_unlabel_military(self):
        with tempfile.TemporaryDirectory() as d:
            src, out = os.path.join(d, 'in.osm.pbf'), os.path.join(d, 'out.osm.pbf')
            write(src, [node(1, 17.40, 78.48), node(2, 17.41, 78.49), node(3, 17.41, 78.48), node(4, 17.42, 78.50),
                        way(10, [1, 2, 3, 1], landuse='military', name='Some Cantonment', **{'name:en': 'Some Cantonment'}),
                        way(11, [3, 4], highway='primary', name='Tank Bund Road'),
                        m.Relation(id=20, members=[('w', 10, 'outer')], tags={'type': 'multipolygon', 'aeroway': 'aerodrome', 'aerodrome:type': 'military', 'name': 'Air Force Station'}, version=1)])
            os.environ['MERGE_BOX'] = '17.16,78.23,17.61,78.74'
            osm_merge.main(['osm_merge.py', '--unlabel-military', out, src])
            got = {(o.type_str(), o.id): dict(o.tags) for o in osmium.FileProcessor(out)}
            self.assertEqual(got[('w', 10)], {'landuse': 'military'})                      # shape kept, names gone
            self.assertNotIn('name', got[('r', 20)]); self.assertEqual(got[('r', 20)]['aeroway'], 'aerodrome')
            self.assertEqual(got[('w', 11)]['name'], 'Tank Bund Road')                       # everything else untouched

    def test_refuses_an_extract_that_misses_the_box(self):
        with tempfile.TemporaryDirectory() as d:
            src, out = os.path.join(d, 'in.osm.pbf'), os.path.join(d, 'out.osm.pbf')
            write(src, [node(1, 10.0, 76.0)])
            os.environ['MERGE_BOX'] = '17.16,78.23,17.61,78.74'
            with self.assertRaises(SystemExit):
                osm_merge.main(['osm_merge.py', out, src])


if __name__ == '__main__':
    unittest.main(verbosity=2)
