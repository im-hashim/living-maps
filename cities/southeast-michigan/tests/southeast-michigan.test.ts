import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';

// What must stay true of Living Southeast Michigan. IDs refer to cities/southeast-michigan/TESTS.md.
describe('Living Southeast Michigan', async () => {
  const reg = loadRegistry(), ad = await loadAdapters(), b = CITY.bounds;
  const inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
  it('UT-07 fits one world: the height grid at its setting stays within one 4,096-sample texture, and it is wide enough to need the coarser grid', () => {
    const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8')), k = bake.heightCellsPerKm;
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(Number.isInteger(k) && k >= 4 && k < 32).toBe(true); expect(km).toBeGreaterThan(120); expect(Math.ceil(km + 1) * k + 1).toBeLessThanOrEqual(4096);
  });
  it('SyR-01 holds the towns from Saginaw and Port Huron to Monroe, Windsor and the airport', () => {
    const at: Record<string, [number, number]> = { 'Ann Arbor': [42.28, -83.7485], Ypsilanti: [42.2411, -83.613], Canton: [42.3087, -83.4821], Northville: [42.4311, -83.4833], 'Farmington Hills': [42.4853, -83.3771], Dearborn: [42.3223, -83.1763], Flint: [43.0125, -83.6875], Saginaw: [43.4195, -83.9508], 'Port Huron': [42.9709, -82.4249], Pontiac: [42.6389, -83.291], Monroe: [41.9164, -83.3977], Windsor: [42.3149, -83.0364], DTW: [CITY.airport!.lat, CITY.airport!.lon] };
    for (const [name, [lat, lon]] of Object.entries(at)) expect(inside(lat, lon), name).toBe(true);
  });
  it('SyR-01 names each town as a place with its own view, inside the region', () => {
    const names = (CITY.places ?? []).map(([n]) => n), wx = (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180) * 500, wz = (b.north - b.south) * 111.2 * 500;
    for (const n of ['Ann Arbor', 'Ypsilanti', 'Canton', 'Northville', 'Farmington Hills', 'Dearborn', 'Flint', 'Saginaw', 'Pontiac', 'Monroe', 'Windsor']) expect(names).toContain(n);
    for (const [n, p] of CITY.places ?? []) expect(Math.abs(p.x ?? 0) < wx && Math.abs(p.z ?? 0) < wz, n).toBe(true);
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').filter((l) => !/^\s*['{]/.test(l)).length, f).toBeLessThan(12); }
  });
  it('SyR-06 runs the live feeds live, the rest by timetable, and SMART only with its key', () => {
    const cls = (id: string) => reg.find((r) => r.id === `transit-${id}`)?.class;
    for (const id of ['umich', 'ddot', 'qline', 'windsor', 'mtaflint']) expect(cls(id), id).toBe('live');
    for (const id of ['theride', 'bwat', 'lakeerie', 'stars']) expect(cls(id), id).toBe('scheduled');
    expect(reg.find((r) => r.id === 'transit-smart')?.status).toBe('needs-key');
    for (const t of CITY.transit ?? []) { const a = ad.find((x) => x.id === `transit-${t.id}`); expect(a, t.id).toBeDefined(); expect(reg.find((r) => r.id === `transit-${t.id}`), t.id).toBeDefined(); if (t.key) expect(a!.requires).toEqual([t.key]); if (!t.vehicles) expect(t.max, t.id).toBeGreaterThan(0); }
  });
  it('SyR-07 places every gauge and border plaza inside the region', () => {
    for (const f of ['water/levels.ts', 'water/rivers.ts', 'roads/border.ts']) {
      const pts = [...readFileSync(new URL(`../adapters/${f}`, import.meta.url), 'utf8').matchAll(/lat: ([\d.-]+), lon: ([\d.-]+)/g)];
      expect(pts.length, f).toBeGreaterThan(2); for (const [, lat, lon] of pts) expect(inside(+lat, +lon), `${f} ${lat},${lon}`).toBe(true);
    }
  });
  it('StR-06 gives TheRide its required credit and says the university is not involved', () => {
    const s = JSON.stringify(CITY.text?.credits);
    for (const w of ['openstreetmap.org/copyright', 'provided by permission of AAATA/TheRide', 'not by GPS', 'Not affiliated with the University of Michigan', 'Open Government Licence – The Corporation of the City of Windsor', 'Open Government Licence – Canada']) expect(s).toContain(w);
  });
  it('shares Detroit Metro with Living Detroit, runway for runway', () => {
    const det = JSON.parse(readFileSync(new URL('../../detroit/city.json', import.meta.url), 'utf8'));
    expect(CITY.airport).toEqual(det.airport);
  });
});
