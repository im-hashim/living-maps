import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';

// What must stay true of Living Ann Arbor. IDs refer to cities/ann-arbor/TRACEABILITY.md.
describe('Living Ann Arbor', async () => {
  const reg = loadRegistry(), ad = await loadAdapters(), b = CITY.bounds;
  const inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
  it('UT-07 holds downtown, the Diag, Michigan Stadium, North Campus and Ypsilanti inside the engine limits', () => {
    for (const [lat, lon] of [[42.28, -83.7485], [42.2768, -83.7382], [42.2658, -83.7487], [42.293, -83.716], [42.2411, -83.613]]) expect(inside(lat, lon)).toBe(true);
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km / 2).toBeLessThanOrEqual(60); expect(Math.ceil(km * 32) + 1).toBeLessThanOrEqual(4096);
  });
  it('AT-04 is a second Michigan city made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').length, f).toBeLessThan(12); }
  });
  it('SyR-06 runs Magic Bus live and TheRide by timetable, each with a record and the right basis', () => {
    expect(reg.find((r) => r.id === 'transit-umich')?.class).toBe('live');
    expect(reg.find((r) => r.id === 'transit-theride')?.class).toBe('scheduled');
    for (const t of CITY.transit ?? []) expect(ad.find((a) => a.id === `transit-${t.id}`), t.id).toBeDefined();
    expect(CITY.transit?.find((t) => t.id === 'theride')?.vehicles).toBeUndefined();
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
