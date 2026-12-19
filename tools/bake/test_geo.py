"""python3 -m unittest tools/bake/test_geo.py: the height grid's size rules."""
import os, sys, unittest
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('CITY', 'boston')
import geo


class Grid(unittest.TestCase):
    def test_default_is_32_a_km(self):
        self.assertEqual(geo.cells_per_km({}), 32)
        self.assertEqual(geo.grid(51, 48, 32), (31.25, 1633, 1537))  # Boston as baked

    def test_setting_is_a_whole_number_from_4_to_32(self):
        for k in (4, 7, 16, 32): self.assertEqual(geo.cells_per_km({'heightCellsPerKm': k}), k)
        for k in (3, 33, 16.5, '16', True):
            with self.assertRaises(SystemExit): geo.cells_per_km({'heightCellsPerKm': k})

    def test_wide_regions_fit_one_texture(self):
        self.assertEqual(geo.grid(120, 120, 32)[1], 3841)            # the widest world at full detail
        self.assertEqual(geo.grid(201, 157, 16)[1:], (3217, 2513))  # 200 km at 16 a km
        self.assertEqual(geo.grid(541, 270, 7)[1:], (3788, 1891))    # 540 km at 7 a km
        with self.assertRaises(SystemExit) as e: geo.grid(201, 157, 32)
        self.assertIn('"heightCellsPerKm" to 20', str(e.exception))
        with self.assertRaises(SystemExit) as e: geo.grid(1100, 10, 4)
        self.assertIn('too wide', str(e.exception))

    def test_rasters_follow_the_grid(self):
        self.assertEqual(geo.K, 32); self.assertEqual(geo.DTM_STEP, 10); self.assertEqual(geo.SHORE_STEP, 25)


class Names(unittest.TestCase):
    def test_labels_follow_the_listed_languages(self):
        t = {'name': 'الدوحة', 'name:en': 'Doha', 'name:ar': 'الدوحة'}
        self.assertEqual(geo.label(t), 'الدوحة')  # Boston lists none: the plain name
        old = geo.NAMES; geo.NAMES = ['en', 'ar']
        try:
            self.assertEqual(geo.label(t), 'Doha'); self.assertEqual(geo.label(t, True), 'Doha · الدوحة')
            self.assertEqual(geo.label({'name': 'Souq Waqif', 'name:en': 'Souq Waqif'}, True), 'Souq Waqif')
            self.assertEqual(geo.label({'name': 'شارع'}), 'شارع')
        finally: geo.NAMES = old


class Routes(unittest.TestCase):
    def test_route_numbers_read_as_signed(self):
        for a, b in (('I 94', 'I-94'), ('I-94', 'I-94'), ('M 14', 'M-14'), ('M14', 'M14'), ('US 23', 'US 23'), (' US 131 ', 'US 131'), ('A1', 'A1'), ('MA 2', 'MA 2')):
            self.assertEqual(geo.route_ref(a), b)


if __name__ == '__main__': unittest.main()


class SpeedLimit(unittest.TestCase):
    def test_posted_limits_in_their_units(self):
        self.assertEqual(geo.speed_limit('65 mph'), (65, 'mph'))
        self.assertEqual(geo.speed_limit('80'), (80, 'km/h'))     # OpenStreetMap's default unit
        self.assertEqual(geo.speed_limit('100 km/h'), (100, 'km/h'))

    def test_no_sign_for_what_is_not_a_number(self):
        for v in ('none', 'signals', 'US:urban', '', None, '60;80', '2', '999'): self.assertIsNone(geo.speed_limit(v))
