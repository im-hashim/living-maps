import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Hyderabad. IDs refer to cities/hyderabad/TESTS.md.
const inside = (lat: number, lon: number) => lat > CITY.bounds.south && lat < CITY.bounds.north && lon > CITY.bounds.west && lon < CITY.bounds.east;

describe('Living Hyderabad', async () => {
  const reg = loadRegistry(), ad = await loadAdapters();
  it('UT-01 holds the centre, Charminar, HITEC City and Rajiv Gandhi International, inside the engine limits', () => {
    for (const [lat, lon] of [[17.385, 78.4867], [17.3616, 78.4747], [17.4504, 78.381], [CITY.airport!.lat, CITY.airport!.lon]]) expect(inside(lat, lon)).toBe(true);
    const b = CITY.bounds, km = Math.max((b.north - b.south) * 111.2, (b.east - b.west) * 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180));
    expect(km / 2).toBeLessThanOrEqual(60); expect(Math.ceil(km * 32) + 1).toBeLessThanOrEqual(4096);
  });
  it('SYS-10 keeps Indian time, metric units, left-hand traffic and a monsoon year', () => {
    expect([CITY.tz, CITY.units, CITY.drive, CITY.seasons]).toEqual(['Asia/Kolkata', 'metric', 'left', 'monsoon']);
  });
  it('SW-04 puts VOHS\'s runway ends on the airfield and its geoid far below the ellipsoid', () => {
    const a = CITY.airport!; expect(a.geoidM!).toBeLessThan(-70);
    for (const [, alat, alon, , blat, blon] of a.runways!) for (const [la, lo] of [[alat, alon], [blat, blon]]) expect(distM(la, lo, a.lat, a.lon)).toBeLessThan(4000);
  });
  it('SYS-02, SYS-03 places Metro and TGSRTC by timetable, marked scheduled, with a record each', () => {
    for (const t of CITY.transit ?? []) {
      expect(t.vehicles, t.id).toBeUndefined();
      expect(reg.find((r) => r.id === `transit-${t.id}`)?.class).toBe('scheduled');
      expect(ad.find((a) => a.id === `transit-${t.id}`), t.id).toBeDefined();
    }
    expect(readFileSync(new URL('../../../server/src/adapters/transit/gtfs-scheduled.ts', import.meta.url), 'utf8')).toMatch(/basis: 'scheduled'/);
  });
  it('SYS-08 credits OpenStreetMap and TGSRTC as their terms ask, says buses are by timetable, and says why no Metro trains run', () => {
    const s = JSON.stringify(CITY.text?.credits);
    for (const w of ['openstreetmap.org/copyright', 'Contains data provided by TGSRTC', 'not by GPS']) expect(s).toContain(w);
    expect(CITY.transit?.map((t: { id: string }) => t.id)).not.toContain('hmrl');
    expect(JSON.stringify(CITY.text?.more)).toMatch(/no Metro trains run here yet/);
  });
  it('SYS-09 names no defence site, and the bake drops their names', () => {
    const words = JSON.stringify([CITY.places, CITY.labels, CITY.text?.searchHint, CITY.text?.picture]);
    expect(words).not.toMatch(/cantonment|air force|military|hakimpet|dundigal|defence|army/i);
    expect(readFileSync(new URL('../bake.sh', import.meta.url), 'utf8')).toMatch(/osm_merge\.py --unlabel-military/);
  });
  it('SW-08 keeps every feed that needs a sign-up dormant until its key is set', () => {
    for (const r of reg.filter((x) => x.status === 'needs-key')) { const a = ad.find((x) => x.id === r.id); if (a) expect(a.requires?.length, r.id).toBeGreaterThan(0); }
  });
});
