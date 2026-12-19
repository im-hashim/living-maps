import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Southwest Michigan. IDs refer to cities/southwest-michigan/TESTS.md.
const b = CITY.bounds, inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8'));

describe('Living Southwest Michigan', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('SyR-01 holds Grand Rapids, Lansing, Kalamazoo, Battle Creek, Jackson, Holland, Muskegon, St. Joseph and Niles, each a named place', () => {
    const at: Record<string, [number, number]> = { 'Grand Rapids': [42.9634, -85.6681], Lansing: [42.7337, -84.5555], Kalamazoo: [42.2917, -85.5872], 'Battle Creek': [42.3212, -85.1797], Jackson: [42.2459, -84.4013], Holland: [42.7875, -86.1089], Muskegon: [43.2342, -86.2484], 'St. Joseph': [42.1095, -86.48], Niles: [41.8298, -86.2542], GRR: [CITY.airport!.lat, CITY.airport!.lon] };
    for (const [n, [lat, lon]] of Object.entries(at)) expect(inside(lat, lon), n).toBe(true);
    const names = (CITY.places ?? []).map(([n]) => n).join('|');
    for (const n of ['Grand Rapids', 'Lansing', 'Kalamazoo', 'Battle Creek', 'Jackson', 'Holland', 'Muskegon', 'St. Joseph', 'Niles']) expect(names).toContain(n);
  });
  it('UT-07 fits one world at 20 height samples a km and meets the south east region at 84.30 W', () => {
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km).toBeGreaterThan(120); expect(Math.ceil(km + 1) * bake.heightCellsPerKm + 1).toBeLessThanOrEqual(4096); expect(b.east).toBe(-84.3);
  });
  it('SyR-04 puts GRR\'s three runways on the airfield', () => {
    const a = CITY.airport!; expect(a.runways).toHaveLength(3);
    for (const [, la, lo, , lb, lob] of a.runways!) for (const [x, y] of [[la, lo], [lb, lob]]) expect(distM(x, y, a.lat, a.lon)).toBeLessThan(3000);
  });
  it('SyR-06 runs The Rapid, Kalamazoo Metro and Muskegon live, the rest by timetable, each with a record; CATA waits for its key', () => {
    const cls = (id: string) => reg.find((r) => r.id === `transit-${id}`)?.class;
    for (const id of ['therapid', 'kmetro', 'mats']) expect(cls(id), id).toBe('live');
    for (const id of ['max', 'battlecreek', 'jata', 'harbor', 'tcata', 'amtrak']) expect(cls(id), id).toBe('scheduled');
    for (const t of CITY.transit ?? []) { expect(ad.find((x) => x.id === `transit-${t.id}`), t.id).toBeDefined(); if (!t.vehicles) expect(t.max, t.id).toBeGreaterThan(0); }
    expect(reg.find((r) => r.id === 'cata')?.status).toBe('restricted');
  });
  it('SyR-07 places every gauge inside the region', () => {
    for (const f of ['water/levels.ts', 'water/rivers.ts']) {
      const pts = [...readFileSync(new URL(`../adapters/${f}`, import.meta.url), 'utf8').matchAll(/lat: ([\d.-]+), lon: ([\d.-]+)/g)];
      expect(pts.length, f).toBeGreaterThan(0); for (const [, lat, lon] of pts) expect(inside(+lat, +lon), `${f} ${lat},${lon}`).toBe(true);
    }
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').filter((l) => !/^\s*['{]/.test(l)).length, f).toBeLessThan(12); }
  });
});
