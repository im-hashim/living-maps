import { describe, expect, it } from 'vitest';
import { CITY } from '../../../shared/city.ts';
import { loadAdapters, loadRegistry } from '../../../server/src/core/load.ts';
import { cameras } from '../../_shared/ca/on511.ts';
import { distM } from '../../../server/src/core/adapter.ts';

// What must stay true of Living Detroit. IDs refer to cities/detroit/TRACEABILITY.md.
const KM_LAT = 111.2, KM_LON = 111.32 * Math.cos((CITY.center.lat * Math.PI) / 180), CELLS_PER_KM = 32;

describe('Living Detroit', async () => {
  const reg = loadRegistry(), ad = await loadAdapters(), b = CITY.bounds;
  it('UT-07 keeps the box inside the engine limits: half-width at most 60 km, height texture at most 4,096 px', () => {
    const w = (b.east - b.west) * KM_LON, h = (b.north - b.south) * KM_LAT;
    expect(Math.max(w, h) / 2).toBeLessThanOrEqual(60);
    expect(Math.ceil(Math.max(w, h) * CELLS_PER_KM) + 1).toBeLessThanOrEqual(4096);
  });
  it('SyR-01 holds downtown, the river and Windsor\'s riverfront', () => {
    for (const [lat, lon] of [[42.3314, -83.0458], [42.3400, -82.9800], [42.3170, -83.0360], [42.4460, -83.1000]]) expect(lat > b.south && lat < b.north && lon > b.west && lon < b.east).toBe(true);
  });
  it('SyR-06 gives every transit agency a source record, and a keyed one stays dormant without its key', () => {
    for (const t of CITY.transit ?? []) {
      const r = reg.find((x) => x.id === `transit-${t.id}`), a = ad.find((x) => x.id === `transit-${t.id}`);
      expect(r, t.id).toBeDefined(); expect(a, t.id).toBeDefined();
      if (t.key) { expect(r!.status).toBe('needs-key'); expect(a!.requires).toEqual([t.key]); } else expect(a!.requires).toBeUndefined();
    }
  });
  it('SyR-08 relays camera stills only from Ontario 511, and has no MDOT or WeatherBug camera feed', () => {
    const cam = (Url: string) => cameras([{ Id: 1, Location: 'Highway 401', Latitude: 42.30, Longitude: -83.03, Views: [{ Id: 1, Url, Status: 'Enabled' }] }], 0);
    expect(cam('https://511on.ca/map/Cctv/1')).toHaveLength(1);
    expect(cam('https://example.com/cam.jpg')).toHaveLength(0);
    expect(cam('http://511on.ca/map/Cctv/1')).toHaveLength(0);
    expect(ad.map((a) => a.id).filter((id) => /mdot|weatherbug/.test(id))).toEqual([]);
    expect(reg.find((r) => r.id === 'mdot-cameras')?.status).toBe('restricted');
  });
  it('SyR-09 keeps every feed that needs a sign-up dormant until its key is set', () => {
    for (const r of reg.filter((x) => x.status === 'needs-key')) { const a = ad.find((x) => x.id === r.id); if (a) expect(a.requires?.length, r.id).toBeGreaterThan(0); }
  });
  it('StR-06 credits OpenStreetMap and the open licences it uses', () => {
    const s = JSON.stringify(CITY.text?.credits);
    for (const w of ['openstreetmap.org/copyright', 'Overture', 'City of Windsor', 'Open Government Licence – Canada']) expect(s).toContain(w);
  });
  it('places Detroit Metro\'s runway ends on the airfield', () => {
    const a = CITY.airport!;
    for (const [, alat, alon, , blat, blon] of a.runways!) for (const [la, lo] of [[alat, alon], [blat, blon]]) expect(distM(la, lo, a.lat, a.lon)).toBeLessThan(3500);
  });
});
