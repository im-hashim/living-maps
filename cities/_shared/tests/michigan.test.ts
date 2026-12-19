import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Living Michigan: the four regions together cover the state, edge to edge, and their bakes carry every trunkline.
const ROOT = new URL('../../../', import.meta.url).pathname;
const REGIONS = ['southeast-michigan', 'southwest-michigan', 'northeast-michigan', 'upper-peninsula'] as const;
const box = Object.fromEntries(REGIONS.map((id) => [id, JSON.parse(readFileSync(join(ROOT, 'cities', id, 'city.json'), 'utf8')).bounds])) as Record<(typeof REGIONS)[number], { south: number; west: number; north: number; east: number }>;
const covered = (lat: number, lon: number) => REGIONS.some((id) => { const b = box[id]; return lat >= b.south && lat <= b.north && lon >= b.west && lon <= b.east; });
const T = JSON.parse(readFileSync(join(ROOT, 'cities/_shared/us/michigan/trunklines.json'), 'utf8'));
const ROUTES: string[] = [...T.interstate, ...T.us, ...T.state];

describe('Living Michigan, four regions together', () => {
  it('covers the state to its edges: the Ohio and Indiana lines, the Montreal River, Port Huron, Drummond Island, the lakeshore points, the Keweenaw and Isle Royale', () => {
    const edge: Record<string, [number, number]> = {
      'Ohio line near Toledo': [41.697, -83.5], 'Ohio line in Hillsdale County': [41.697, -84.5], 'Indiana line': [41.761, -86.0],
      'Montreal River mouth': [46.567, -90.418], 'Port Huron': [42.97, -82.413], 'Drummond Island east end': [46.03, -83.39],
      'Little Sable Point': [43.652, -86.539], 'Big Sable Point': [44.058, -86.515], 'Pointe aux Barques': [44.02, -82.97],
      'Beaver Island': [45.7, -85.55], 'North Manitou Island': [45.12, -86.0], 'Menominee': [45.108, -87.614],
      'Keweenaw Point': [47.42, -87.7], 'Copper Harbor': [47.469, -87.889], 'Isle Royale, Windigo': [47.912, -89.155], 'Isle Royale, Rock Harbor': [48.146, -88.486], 'Passage Island': [48.22, -88.37],
    };
    for (const [n, [lat, lon]] of Object.entries(edge)) expect(covered(lat, lon), n).toBe(true);
  });
  it('leaves no seam: the south east and south west regions share 84.30 W, both meet the northern region at 43.50 N, and the Upper Peninsula overlaps the Straits', () => {
    const { 'southeast-michigan': se, 'southwest-michigan': sw, 'northeast-michigan': ne, 'upper-peninsula': up } = box;
    expect(se.west).toBe(sw.east); expect(se.north).toBe(ne.south); expect(sw.north).toBe(ne.south);
    expect(ne.west).toBeLessThanOrEqual(sw.west); expect(ne.east).toBeGreaterThanOrEqual(se.east);
    expect(up.south).toBeLessThan(ne.north); expect(up.east).toBeGreaterThan(-84.0);
  });
  it(`lists ${ROUTES.length} trunklines, each once and written as signed`, () => {
    expect(new Set(ROUTES).size).toBe(ROUTES.length);
    for (const r of ROUTES) expect(r).toMatch(/^(I-\d+|US \d+|M-\d+)$/);
    expect(T.interstate).toContain('I-94'); expect(T.us).toContain('US 2'); expect(T.state).toContain('M-185');
  });
  // After baking the regions, point MICHIGAN_BAKES at a folder holding <region>/places.json for each.
  const dir = process.env.MICHIGAN_BAKES, baked = !!dir && REGIONS.every((id) => existsSync(join(dir!, id, 'places.json')));
  it.skipIf(!baked)('finds every trunkline in at least one region\'s bake', () => {
    const km: Record<string, number> = {};
    for (const id of REGIONS) for (const [r, k] of Object.entries(JSON.parse(readFileSync(join(dir!, id, 'places.json'), 'utf8')).routeKm ?? {})) km[r] = (km[r] ?? 0) + (k as number);
    expect(ROUTES.filter((r) => !km[r])).toEqual([]);
  });
});
