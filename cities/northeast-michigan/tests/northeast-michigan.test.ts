import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Northern Michigan. IDs refer to cities/northeast-michigan/TESTS.md.
const b = CITY.bounds, inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8'));

describe('Living Northern Michigan', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('SyR-01 holds the northern Lower Peninsula from Bay City and Ludington to the Straits, each town a named place', () => {
    const at: Record<string, [number, number]> = { 'Traverse City': [44.7631, -85.6206], 'Sleeping Bear': [44.881, -86.043], Petoskey: [45.3736, -84.9553], 'Mackinaw City': [45.784, -84.728], 'Mackinac Island': [45.8492, -84.6189], Alpena: [45.0617, -83.4327], 'Bay City': [43.5945, -83.8889], Midland: [43.6156, -84.2472], Ludington: [43.9553, -86.4526], Cadillac: [44.2519, -85.4012], TVC: [CITY.airport!.lat, CITY.airport!.lon] };
    for (const [n, [lat, lon]] of Object.entries(at)) expect(inside(lat, lon), n).toBe(true);
    const names = (CITY.places ?? []).map(([n]) => n).join('|');
    for (const n of ['Traverse City', 'Sleeping Bear', 'Petoskey', 'Mackinac Bridge', 'Mackinac Island', 'Alpena', 'Bay City', 'Midland', 'Ludington']) expect(names).toContain(n);
  });
  it('UT-07 fits one world at 12 height samples a km and meets both southern regions at 43.50 N', () => {
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km).toBeGreaterThan(240); expect(bake.heightCellsPerKm).toBe(12); expect(Math.ceil(km + 2) * bake.heightCellsPerKm + 1).toBeLessThanOrEqual(4096); expect(b.south).toBe(43.5);
  });
  it("SyR-04 puts TVC's two runways on the airfield", () => {
    const a = CITY.airport!; expect(a.runways).toHaveLength(2);
    for (const [, la, lo, , lb, lob] of a.runways!) for (const [x, y] of [[la, lo], [lb, lob]]) expect(distM(x, y, a.lat, a.lon)).toBeLessThan(2500);
  });
  it('SyR-06 runs BATA live and Bay Metro and DART by timetable, each with a record; the Mackinac ferries are recorded as having no feed', () => {
    expect(reg.find((r) => r.id === 'transit-bata')?.class).toBe('live');
    for (const id of ['baymetro', 'dart']) expect(reg.find((r) => r.id === `transit-${id}`)?.class, id).toBe('scheduled');
    for (const t of CITY.transit ?? []) { expect(ad.find((x) => x.id === `transit-${t.id}`), t.id).toBeDefined(); if (!t.vehicles) expect(t.max, t.id).toBeGreaterThan(0); }
    expect(reg.find((r) => r.id === 'mackinac-ferries')?.status).toBe('unavailable');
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
