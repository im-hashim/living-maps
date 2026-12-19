import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';

// What must stay true of Living Southeast Michigan. IDs refer to cities/southeast-michigan/TESTS.md.
describe('Living Southeast Michigan', async () => {
  const reg = loadRegistry(), ad = await loadAdapters(), b = CITY.bounds;
  const inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
  it('UT-07 keeps the box inside the engine limits: half-width at most 60 km, height texture at most 4,096 px', () => {
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km / 2).toBeLessThanOrEqual(60); expect(Math.ceil(km * 32) + 1).toBeLessThanOrEqual(4096);
  });
  it('SyR-01 holds Ann Arbor, Ypsilanti, Canton, Plymouth, Northville, Farmington Hills, Dearborn and the airport', () => {
    const at: Record<string, [number, number]> = { 'Ann Arbor': [42.28, -83.7485], 'North Campus': [42.293, -83.716], Ypsilanti: [42.2411, -83.613], Canton: [42.3087, -83.4821], Plymouth: [42.3714, -83.4702], Northville: [42.4311, -83.4833], 'Farmington Hills': [42.4853, -83.3771], Dearborn: [42.3223, -83.1763], DTW: [CITY.airport!.lat, CITY.airport!.lon] };
    for (const [name, [lat, lon]] of Object.entries(at)) expect(inside(lat, lon), name).toBe(true);
  });
  it('SyR-01 names each town as a place with its own view', () => {
    const names = (CITY.places ?? []).map(([n]) => n);
    for (const n of ['Ann Arbor', 'Ypsilanti', 'Canton', 'Northville', 'Farmington Hills', 'Dearborn']) expect(names).toContain(n);
    for (const [, p] of CITY.places ?? []) expect(Math.abs(p.x ?? 0) < 32000 && Math.abs(p.z ?? 0) < 20000).toBe(true);
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').length, f).toBeLessThan(12); }
  });
  it('SyR-06 runs Magic Bus live, TheRide by timetable and SMART only with its key', () => {
    expect(reg.find((r) => r.id === 'transit-umich')?.class).toBe('live');
    expect(reg.find((r) => r.id === 'transit-theride')?.class).toBe('scheduled');
    expect(reg.find((r) => r.id === 'transit-smart')?.status).toBe('needs-key');
    for (const t of CITY.transit ?? []) { const a = ad.find((x) => x.id === `transit-${t.id}`); expect(a, t.id).toBeDefined(); if (t.key) expect(a!.requires).toEqual([t.key]); }
  });
  it('StR-06 gives TheRide its required credit and says the university is not involved', () => {
    const s = JSON.stringify(CITY.text?.credits);
    for (const w of ['openstreetmap.org/copyright', 'provided by permission of AAATA/TheRide', 'not by GPS', 'Not affiliated with the University of Michigan']) expect(s).toContain(w);
  });
  it('shares Detroit Metro with Living Detroit, runway for runway', () => {
    const det = JSON.parse(readFileSync(new URL('../../detroit/city.json', import.meta.url), 'utf8'));
    expect(CITY.airport).toEqual(det.airport);
  });
});
