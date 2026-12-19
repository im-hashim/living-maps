"""Local metric frame shared with shared/geo.ts. x = east, n = north, metres from the city's centre.
The place comes from cities/<CITY>/city.json, the same file the app reads."""
import json, math, os, re, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CITY_ID = os.environ.get('CITY') or 'boston'
CITY_DIR = os.path.join(ROOT, 'cities', CITY_ID)
CITY = json.load(open(os.path.join(CITY_DIR, 'city.json'), encoding='utf8'))
_BAKE = os.path.join(CITY_DIR, 'bake.json')
BAKE_CFG = json.load(open(_BAKE, encoding='utf8')) if os.path.exists(_BAKE) else {}
LAT0, LON0 = CITY['center']['lat'], CITY['center']['lon']
_p = math.radians(LAT0)
M_LAT = 111132.954 - 559.822 * math.cos(2 * _p) + 1.175 * math.cos(4 * _p)
M_LON = 111412.84 * math.cos(_p) - 93.5 * math.cos(3 * _p) + 0.118 * math.cos(5 * _p)
S, W, N, E = (CITY['bounds'][k] for k in ('south', 'west', 'north', 'east'))
TILE = 1000
def fwd(lon, lat): return (np.asarray(lon) - LON0) * M_LON, (np.asarray(lat) - LAT0) * M_LAT
def inv(x, n): return np.asarray(x) / M_LON + LON0, np.asarray(n) / M_LAT + LAT0
def to_local(geom):
    import shapely
    return shapely.transform(geom, lambda c: np.column_stack(fwd(c[:, 0], c[:, 1])))
X0, N0 = (float(v) for v in fwd(W, S)); X1, N1 = (float(v) for v in fwd(E, N))
TX0, TY0, TX1, TY1 = math.floor(X0 / TILE), math.floor(N0 / TILE), math.floor(X1 / TILE), math.floor(N1 / TILE)
# global height grid: 32 cells per 1 km tile, or fewer when bake.json sets "heightCellsPerKm" for a wide region.
# The grid is one texture on the phone, so neither side may pass MAX_GRID samples.
MAX_GRID = 4096
def cells_per_km(cfg):
    k = cfg.get('heightCellsPerKm', 32)
    if not (isinstance(k, int) and not isinstance(k, bool) and 4 <= k <= 32): raise SystemExit('bake.json "heightCellsPerKm" must be a whole number from 4 to 32')
    return k
def grid(tiles_x, tiles_y, k):
    """cell size in metres and the grid's width and height in samples"""
    gw, gh = tiles_x * k + 1, tiles_y * k + 1
    if max(gw, gh) > MAX_GRID:
        fit = (MAX_GRID - 1) // max(tiles_x, tiles_y)
        raise SystemExit(f'the height grid would be {gw} by {gh} samples, over {MAX_GRID}: set bake.json "heightCellsPerKm" to {fit} or less' if fit >= 4 else f'the bounds span {max(tiles_x, tiles_y)} km, too wide for one world')
    return TILE / k, gw, gh
K = cells_per_km(BAKE_CFG)
# bake.json "names": languages to label the map in, in order of preference (OpenStreetMap name:<lang>, Overture
# names.common), for a place whose plain name is in a script most visitors do not read. Towns and districts also
# carry the next listed language after a middle dot. Left out, the plain name is used.
NAMES = BAKE_CFG.get('names') or []
if not (isinstance(NAMES, list) and all(isinstance(l, str) and l.isalpha() and l.islower() and 2 <= len(l) <= 3 for l in NAMES)): raise SystemExit('bake.json "names" is a list of language codes such as ["en", "ar"]')
def label(tags, both=False):
    """the name to show for an OpenStreetMap object's tags, with the second listed language when both"""
    found = [tags[f'name:{l}'] for l in NAMES if f'name:{l}' in tags]
    if not found: return tags.get('name', '')
    if both and len(found) > 1 and found[1] != found[0]: return f'{found[0]} · {found[1]}'
    return found[0]
GX0, GN0 = TX0 * TILE, TY0 * TILE
CELL, GW, GH = grid(TX1 - TX0 + 1, TY1 - TY0 + 1, K)
# the ground raster the grid is sampled from (10 m at full detail) and the shore field, coarser with the grid
DTM_STEP = 10 * 32 / K
SHORE_STEP = max(25 * 32 / K, max(GW, GH) * CELL / 4000)

def route_ref(r):
    """a road's route number as signed: one-letter systems written with a space take a hyphen ("I 94" -> "I-94", "M 14" -> "M-14"), others stay ("US 23")"""
    return re.sub(r'^([A-Z]) (\d)', r'\1-\2', r.strip())
def speed_limit(ms):
    """a road's posted limit from its OpenStreetMap maxspeed: (number, 'mph' or 'km/h'), or None for none, a zone or a variable limit"""
    m = re.match(r'^\s*(\d{1,3})\s*(mph|km/h|kmh|kph)?\s*$', str(ms or ''), re.I)
    if not m or not 5 <= int(m.group(1)) <= 160: return None
    return int(m.group(1)), 'mph' if (m.group(2) or '').lower() == 'mph' else 'km/h'
