import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Makkah and Jeddah. IDs refer to cities/makkah-jeddah/TESTS.md.
const b = CITY.bounds, inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8'));
const HARAM: [number, number] = [21.4225, 39.8262];

describe('Living Makkah and Jeddah', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('SyR-01 holds Masjid al-Haram, Mina, Muzdalifah, Arafat, Jabal al-Nour, Al-Balad, the corniche and King Abdulaziz International in one world at full detail', () => {
    for (const [lat, lon] of [HARAM, [21.4133, 39.8933], [21.383, 39.937], [21.3549, 39.9842], [21.4575, 39.8617], [21.485, 39.187], [21.59, 39.11], [CITY.airport!.lat, CITY.airport!.lon]]) expect(inside(lat, lon), `${lat},${lon}`).toBe(true);
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km).toBeLessThanOrEqual(120); expect(bake.heightCellsPerKm).toBeUndefined();
  });
  it('SyR-02 draws no simulated traffic around Masjid al-Haram, Mina, Muzdalifah or Arafat, and says so', () => {
    const q = CITY.quiet ?? []; expect(q).toHaveLength(4);
    expect(q.some(([la, lo, r]) => distM(la, lo, ...HARAM) < 50 && r >= 2000)).toBe(true);
    for (const [lat, lon] of [[21.4133, 39.8933], [21.383, 39.937], [21.3549, 39.9842]]) expect(q.some(([la, lo, r]) => distM(la, lo, lat, lon) < r)).toBe(true);
    expect(JSON.stringify(CITY.text?.more)).toMatch(/No simulated street traffic is drawn around Masjid al-Haram/);
  });
  it('SyR-03 keeps Saudi time, metric units, right-hand traffic and evergreen trees, labels the map in English then Arabic, and drops military names', () => {
    expect([CITY.tz, CITY.units, CITY.drive ?? 'right', CITY.seasons]).toEqual(['Asia/Riyadh', 'metric', 'right', 'evergreen']);
    expect(bake.names).toEqual(['en', 'ar']); expect((CITY.places ?? []).filter(([n]) => /[\u0600-\u06FF]/.test(n)).length).toBeGreaterThan(4);
    expect(readFileSync(new URL('../bake.sh', import.meta.url), 'utf8')).toContain('--unlabel-military');
  });
  it('SyR-04 draws the Kaaba in black cloth with its gold band', () => {
    expect(bake.landmarks.find(([rx]: string[]) => new RegExp(rx, 'i').test('Kaaba'))?.[2]).toBe(7);
  });
  it('SyR-05 puts OEJN\'s three runways on the airfield', () => {
    const a = CITY.airport!; expect(a.runways).toHaveLength(3);
    for (const [, la, lo, , lb, lob] of a.runways!) { expect(distM(la, lo, lb, lob)).toBeGreaterThan(3500); for (const [x, y] of [[la, lo], [lb, lob]]) expect(distM(x, y, a.lat, a.lon)).toBeLessThan(4000); }
  });
  it('SyR-06 says plainly that no train or bus runs, and records why', () => {
    expect(CITY.transit ?? []).toEqual([]);
    for (const id of ['haramain-rail', 'makkah-bus', 'jeddah-bus', 'mashaaer-metro']) expect(reg.find((r) => r.id === id)?.status, id).toBe('unavailable');
    expect(ad.find((a) => a.id === 'metar')).toBeDefined(); expect(ad.find((a) => a.id === 'openaq')?.requires).toEqual(['OPENAQ_API_KEY']);
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').length, f).toBeLessThan(12); }
  });
});
