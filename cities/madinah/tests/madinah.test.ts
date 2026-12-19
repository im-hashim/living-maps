import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Madinah. IDs refer to cities/madinah/TESTS.md.
const b = CITY.bounds, inside = (lat: number, lon: number) => lat > b.south && lat < b.north && lon > b.west && lon < b.east;
const bake = JSON.parse(readFileSync(new URL('../bake.json', import.meta.url), 'utf8'));
const NABAWI: [number, number] = [24.4672, 39.6111];

describe('Living Madinah', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it("SyR-01 holds the Prophet's Mosque, Quba, Al-Qiblatayn, Mount Uhud and the airport at full detail", () => {
    for (const [lat, lon] of [NABAWI, [24.4393, 39.6173], [24.4843, 39.5791], [24.507, 39.615], [CITY.airport!.lat, CITY.airport!.lon]]) expect(inside(lat, lon), `${lat},${lon}`).toBe(true);
    const km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km).toBeLessThanOrEqual(120); expect(bake.heightCellsPerKm).toBeUndefined();
  });
  it("SyR-02 draws no simulated traffic around the Prophet's Mosque or Quba, and says so", () => {
    const q = CITY.quiet ?? [];
    expect(q.some(([la, lo, r]) => distM(la, lo, ...NABAWI) < 50 && r >= 1500)).toBe(true);
    expect(q.some(([la, lo, r]) => distM(la, lo, 24.4393, 39.6173) < r)).toBe(true);
    expect(JSON.stringify(CITY.text?.more)).toMatch(/No simulated street traffic is drawn around the Prophet/);
  });
  it('SyR-03 keeps Saudi time, metric units, right-hand traffic and evergreen trees, labels the map in English then Arabic, and drops military names', () => {
    expect([CITY.tz, CITY.units, CITY.drive ?? 'right', CITY.seasons]).toEqual(['Asia/Riyadh', 'metric', 'right', 'evergreen']);
    expect(bake.names).toEqual(['en', 'ar']); expect((CITY.places ?? []).filter(([n]) => /[\u0600-\u06FF]/.test(n)).length).toBeGreaterThan(3);
    expect(readFileSync(new URL('../bake.sh', import.meta.url), 'utf8')).toContain('--unlabel-military');
  });
  it("SyR-05 puts OEMA's two runways on the airfield, 650 m up", () => {
    const a = CITY.airport!; expect(a.runways).toHaveLength(2); expect(a.groundM).toBe(650);
    for (const [, la, lo, , lb, lob] of a.runways!) { expect(distM(la, lo, lb, lob)).toBeGreaterThan(2900); for (const [x, y] of [[la, lo], [lb, lob]]) expect(distM(x, y, a.lat, a.lon)).toBeLessThan(4000); }
  });
  it('SyR-06 says plainly that no train or bus runs, and records why', () => {
    expect(CITY.transit ?? []).toEqual([]);
    for (const id of ['haramain-rail', 'madinah-bus']) expect(reg.find((r) => r.id === id)?.status, id).toBe('unavailable');
    expect(ad.find((a) => a.id === 'metar')).toBeDefined(); expect(ad.find((a) => a.id === 'openaq')?.requires).toEqual(['OPENAQ_API_KEY']);
  });
  it('SyR-10 is made from a folder: every feed file is a short call into cities/_shared', () => {
    const dir = new URL('../adapters/', import.meta.url), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts'));
    for (const f of files) { const s = readFileSync(new URL(f, dir), 'utf8'); expect(s, f).toMatch(/from '\.\.\/\.\.\/\.\.\/_shared\//); expect(s.split('\n').length, f).toBeLessThan(12); }
  });
});
