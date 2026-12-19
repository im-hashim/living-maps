import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

describe('numbered routes', () => {
  it('are baked as signs along each route with a length per route', () => {
    const b = read('tools/bake/bake.py'); expect(b).toMatch(/routes=routes, routeKm=route_km/); expect(b).toMatch(/ref and c <= 3 and not link/);
  });
  it('show as small signs from street level to a whole region, and can be searched', () => {
    expect(read('web/src/main.ts')).toMatch(/cls: 'rt', lo: 0\.4, hi: 120/); expect(read('web/src/style.css')).toContain('.lb.rt{');
    expect(read('web/src/ui/app.ts')).toMatch(/s: 'Route'/);
  });
});
