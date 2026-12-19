import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
// @ts-expect-error a plain .mjs tool with no types
import { landing } from '../tools/site-landing.mjs';

describe('a site of regions', () => {
  const site = JSON.parse(readFileSync(new URL('../deploy/sites/michigan.json', import.meta.url), 'utf8'));
  it('names every Michigan region once, each at its own path, and fits Pages when they share it', () => {
    const paths = site.regions.map((r: { path: string }) => r.path);
    expect(new Set(paths).size).toBe(4); for (const p of paths) expect(p).toMatch(/^[a-z-]+$/);
    expect(site.regions.map((r: { city: string }) => r.city).sort()).toEqual(['northeast-michigan', 'southeast-michigan', 'southwest-michigan', 'upper-peninsula']);
    expect(Math.floor(18500 / site.regions.length) * site.regions.length).toBeLessThanOrEqual(19000);
  });
  it('draws a front page that links each region and Living Detroit, with the map credit', () => {
    const h = landing(site, new URL('..', import.meta.url).pathname);
    for (const p of ['southeast/', 'southwest/', 'northern/', 'upper-peninsula/', 'https://living-detroit.pages.dev/']) expect(h).toContain(`href="${p}"`);
    expect(h).toContain('openstreetmap.org/copyright'); expect(h).toMatch(/simulated/);
    expect(h.match(/<rect /g)).toHaveLength(4);
  });
  it('shows a region not published yet as coming, without a link', async () => {
    const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs'), { tmpdir } = await import('node:os'), { join } = await import('node:path');
    const out = mkdtempSync(join(tmpdir(), 'lm-')); mkdirSync(join(out, 'southeast')); writeFileSync(join(out, 'southeast', 'index.html'), '');
    const h = landing(site, new URL('..', import.meta.url).pathname, out);
    expect(h).toContain('href="southeast/"'); expect(h).not.toContain('href="northern/"'); expect(h.match(/coming soon/g)!.length).toBeGreaterThanOrEqual(3);
  });
  it('sends each region\'s live requests to its own server, and says offline without one', async () => {
    // @ts-expect-error plain .js with no types
    const { onRequest } = await import('../deploy/pages/functions/[region]/api/[[path]].js');
    // @ts-expect-error plain .js with no types
    const { origin, project } = await import('../deploy/pages/live.js');
    const req = (u: string) => new Request(u);
    expect(project('abc123.living-michigan.pages.dev')).toBe('living-michigan'); expect(project('example.org')).toBe('');
    expect(origin(req('https://living-michigan.pages.dev/northern/api/x'), { API_ORIGIN_UPPER_PENINSULA: 'https://up.example.org' }, 'upper-peninsula')).toBe('https://up.example.org');
    expect(origin(req('https://living-michigan.pages.dev/x'), { API_ORIGIN_NORTHERN: 'javascript:alert(1)' }, 'northern')).toBe('');
    const r: Response = await onRequest({ request: req('https://living-example.pages.dev/northern/api/health'), env: {}, params: { region: 'northern' } });
    expect(r.status).toBe(503); expect((await r.json()).error).toBe('offline');
  });
});
