import { describe, expect, it } from 'vitest';
import { hashIn, nextRegion, toBox, type Region } from '../web/src/ui/borders.ts';

const se: Region = { id: 'southeast-michigan', name: 'Southeast Michigan', path: '/southeast/', bounds: { south: 41.69, west: -84.3, north: 43.5, east: -82.4 }, origin: { lat: 42.28, lon: -83.74 }, metresPerDegree: { lat: 111060, lon: 82400 } };
const sw: Region = { id: 'southwest-michigan', name: 'Southwest Michigan', path: '/southwest/', bounds: { south: 41.69, west: -86.6, north: 43.5, east: -84.3 }, origin: { lat: 42.96, lon: -85.67 }, metresPerDegree: { lat: 111070, lon: 81600 } };
const north: Region = { id: 'northeast-michigan', name: 'Northern Michigan', path: '/northern/', bounds: { south: 43.5, west: -86.6, north: 45.9, east: -82.4 } };

describe('carrying on into the next region', () => {
  it('measures distance to a box', () => { expect(toBox(42.5, -84, se.bounds)).toBe(0); expect(toBox(42.5, -84.31, se.bounds)).toBeGreaterThan(700); });
  it('offers the region across the nearest edge, and nothing in the middle', () => {
    expect(nextRegion(42.6, -84.29, se.bounds, [se, sw, north], se.id)?.id).toBe('southwest-michigan');
    expect(nextRegion(43.49, -83.5, se.bounds, [se, sw, north], se.id)?.id).toBe('northeast-michigan');
    expect(nextRegion(42.6, -83.3, se.bounds, [se, sw, north], se.id)).toBeNull();
    expect(nextRegion(41.7, -83, se.bounds, [se, sw, north], se.id)).toBeNull(); // Ohio is no region
  });
  it('puts the same spot and view in the other region\'s frame', () => {
    expect(hashIn(sw, 42.96, -85.67, { x: 0, z: 0, dist: 900, az: -30, tilt: 40 })).toBe('#0,0,900,330,40');
    expect(hashIn(sw, 43.06, -85.57, { x: 0, z: 0, dist: 900, az: 10, tilt: 40 })).toBe('#8160,-11107,900,10,40');
    expect(hashIn(north, 44, -85, { x: 0, z: 0, dist: 1, az: 0, tilt: 0 })).toBe('');
  });
});
