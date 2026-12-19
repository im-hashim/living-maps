import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { CITY, check } from '../shared/city.ts';
import { quietCircles } from '../web/src/engine/env.ts';
import { toX, toZ } from '../shared/geo.ts';

describe('quiet circles', () => {
  it('accepts up to four [lat, lon, metres] circles and nothing else', () => {
    expect(() => check({ ...CITY, quiet: [[CITY.center.lat, CITY.center.lon, 900]] }, CITY.id)).not.toThrow();
    for (const q of [[[1, 2]], [[0, 0, 0]], [[0, 0, 30000]], Array(5).fill([0, 0, 10]), 'x']) expect(() => check({ ...CITY, quiet: q }, CITY.id)).toThrow(/quiet/);
  });
  it('places each circle in scene metres and pads to four', () => {
    const c = quietCircles([[CITY.center.lat + 0.01, CITY.center.lon + 0.01, 500]]);
    expect(c).toHaveLength(4); expect(c[0].x).toBeCloseTo(toX(CITY.center.lon + 0.01)); expect(c[0].y).toBeCloseTo(toZ(CITY.center.lat + 0.01)); expect(c[0].z).toBe(500); expect(c[3].z).toBe(0);
  });
  it('keeps simulated traffic out of a quiet circle', () => {
    expect(readFileSync(new URL('../web/src/engine/ground.ts', import.meta.url), 'utf8')).toMatch(/uTrafficOn>\.5[^{]*!quiet\(vW\.xz\)/);
  });
});
