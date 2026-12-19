import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Upper Peninsula. IDs refer to cities/upper-peninsula/TESTS.md.
const b = CITY.bounds, inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8'));

describe('Living Upper Peninsula', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('SyR-01 holds the Upper Peninsula from Ironwood to Drummond Island, and Isle Royale, each a named place', () => {
    const at: Record<string, [number, number]> = { Ironwood: [46.4547, -90.171], Houghton: [47.1211, -88.5694], 'Copper Harbor': [47.4689, -87.8887], Marquette: [46.5436, -87.3954], 'Iron Mountain': [45.8202, -88.066], Menominee: [45.1078, -87.6143], Escanaba: [45.7453, -87.0646], Munising: [46.4111, -86.6479], 'Sault Ste. Marie': [46.4953, -84.3453], 'St. Ignace': [45.8664, -84.7277], 'Drummond Island': [46.01, -83.7], SAW: [CITY.airport!.lat, CITY.airport!.lon] };
    for (const [n, [lat, lon]] of Object.entries(at)) expect(inside(lat, lon), n).toBe(true);
    for (const [lat, lon] of [[47.912, -89.155], [48.146, -88.486], [48.22, -88.37]]) expect(inside(lat, lon), `${lat},${lon}`).toBe(true);
    const names = (CITY.places ?? []).map(([n]) => n).join('|');
    for (const n of ['Marquette', 'Houghton', 'Ironwood', 'Pictured Rocks', 'Tahquamenon', 'Soo Locks', 'St. Ignace', 'Isle Royale']) expect(names).toContain(n);
  });
  it('UT-07 fits one world at 7 height samples a km and meets the northern Lower Peninsula across the Straits', () => {
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km).toBeGreaterThan(480); expect(bake.heightCellsPerKm).toBe(7); expect(Math.ceil(km + 2) * bake.heightCellsPerKm + 1).toBeLessThanOrEqual(4096);
    expect(b.south).toBeLessThan(45.9);
  });
  it('SyR-02 merges the Wisconsin, Minnesota and Ontario extracts for the parts of the box outside Michigan', () => {
    expect(bake.osm_more.map((u: string) => u.split('/').pop())).toEqual(['wisconsin-latest.osm.pbf', 'minnesota-latest.osm.pbf', 'ontario-latest.osm.pbf']);
    expect(readFileSync(new URL('../bake.sh', import.meta.url), 'utf8')).toContain('osm_merge.py');
  });
  it("SyR-04 puts Sawyer's runway on the airfield", () => {
    const a = CITY.airport!; for (const [, la, lo, , lb, lob] of a.runways!) for (const [x, y] of [[la, lo], [lb, lob]]) expect(distM(x, y, a.lat, a.lon)).toBeLessThan(2500);
  });
  it('SyR-06 places the Sault, EUPTA and Houghton buses by timetable, each with a record', () => {
    for (const t of CITY.transit ?? []) { expect(t.vehicles, t.id).toBeUndefined(); expect(t.max, t.id).toBeGreaterThan(0); expect(ad.find((x) => x.id === `transit-${t.id}`), t.id).toBeDefined(); expect(reg.find((r) => r.id === `transit-${t.id}`)?.class, t.id).toBe('scheduled'); }
  });
  it('SyR-07 places every gauge inside the region', () => {
    for (const f of ['water/levels.ts', 'water/rivers.ts']) {
      const pts = [...readFileSync(new URL(`../adapters/${f}`, import.meta.url), 'utf8').matchAll(/lat: ([\d.-]+), lon: ([\d.-]+)/g)];
      expect(pts.length, f).toBeGreaterThan(2); for (const [, lat, lon] of pts) expect(inside(+lat, +lon), `${f} ${lat},${lon}`).toBe(true);
    }
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').filter((l) => !/^\s*['{]/.test(l)).length, f).toBeLessThan(12); }
  });
});
