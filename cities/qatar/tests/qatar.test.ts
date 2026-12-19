import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Qatar. IDs refer to cities/qatar/TESTS.md.
const b = CITY.bounds, inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8'));

describe('Living Qatar', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('SyR-01 holds the whole peninsula: Doha, Lusail, Al Khor, Ras Laffan, Ruwais, Zubarah, Dukhan, Mesaieed, Khor Al Adaid and Hamad International', () => {
    const at: Record<string, [number, number]> = { Doha: [25.2867, 51.5333], Lusail: [25.42, 51.49], 'Al Khor': [25.6839, 51.5058], 'Ras Laffan': [25.905, 51.53], Ruwais: [26.129, 51.2], Zubarah: [25.978, 51.029], Dukhan: [25.425, 50.785], Mesaieed: [24.99, 51.55], 'Khor Al Adaid': [24.6, 51.33], OTHH: [CITY.airport!.lat, CITY.airport!.lon] };
    for (const [n, [lat, lon]] of Object.entries(at)) expect(inside(lat, lon), n).toBe(true);
    for (const [n, p] of CITY.places ?? []) expect(Math.abs(p.x ?? 0) < 52000 && Math.abs(p.z ?? 0) < 100000, n).toBe(true);
  });
  it('UT-07 fits one world at 20 height samples a km', () => {
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km).toBeGreaterThan(120); expect(bake.heightCellsPerKm).toBe(20); expect(Math.ceil(km + 1) * bake.heightCellsPerKm + 1).toBeLessThanOrEqual(4096);
  });
  it('SyR-03 keeps Qatar time, metric units, right-hand traffic and evergreen trees, and labels the map in English then Arabic', () => {
    expect([CITY.tz, CITY.units, CITY.drive ?? 'right', CITY.seasons]).toEqual(['Asia/Qatar', 'metric', 'right', 'evergreen']);
    expect(bake.names).toEqual(['en', 'ar']);
    expect((CITY.places ?? []).some(([n]) => /[\u0600-\u06FF]/.test(n))).toBe(true);
  });
  it('SyR-04 puts OTHH\'s runway ends on the airfield, about 4.3 and 4.9 km long', () => {
    const a = CITY.airport!; expect(a.icao).toBe('OTHH'); expect(a.geoidM).toBe(-30);
    const len = a.runways!.map(([, la, lo, , lb, lob]) => distM(la, lo, lb, lob));
    expect(len[0]).toBeGreaterThan(4700); expect(len[0]).toBeLessThan(5000); expect(len[1]).toBeGreaterThan(4100); expect(len[1]).toBeLessThan(4400);
    for (const [, la, lo, , lb, lob] of a.runways!) for (const [x, y] of [[la, lo], [lb, lob]]) expect(distM(x, y, a.lat, a.lon)).toBeLessThan(4000);
  });
  it('SyR-05 says plainly that no metro or bus runs, and records why', () => {
    expect(CITY.transit ?? []).toEqual([]);
    for (const id of ['doha-metro', 'karwa-bus']) expect(reg.find((r) => r.id === id)?.status, id).toBe('unavailable');
    expect(JSON.stringify(CITY.text?.more)).toMatch(/no trains or buses run here yet/);
  });
  it('SyR-06 reads airport weather, and air quality only with its key', () => {
    expect(ad.find((a) => a.id === 'metar')).toBeDefined();
    expect(ad.find((a) => a.id === 'openaq')?.requires).toEqual(['OPENAQ_API_KEY']);
  });
  it('SyR-07 credits the map and drops military names', () => {
    const s = JSON.stringify(CITY.text?.credits); for (const w of ['openstreetmap.org/copyright', 'Overture', 'Street traffic is simulated', 'Military sites are drawn but not named']) expect(s).toContain(w);
    expect(readFileSync(new URL('../bake.sh', import.meta.url), 'utf8')).toContain('--unlabel-military');
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').length, f).toBeLessThan(12); }
  });
});
