import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
// @ts-expect-error a plain .mjs tool with no types
import { build, choosePack, packTiles, FORMATS } from '../tools/static-site.mjs';
// @ts-expect-error a plain .mjs tool with no types
import { cityPaths, headers, siteManifest } from '../tools/site-extras.mjs';
import { findInPack, gunzip, packOf } from '../web/src/engine/pack.ts';
import { isOffline } from '../web/src/live/store.ts';

const ab = (b: Buffer) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;

describe('a city served from a static host', () => {
  it('packs tiles so the app can take each one back out', async () => {
    const p = packTiles([[-3, 7, gzipSync(Buffer.from('west'))], [12, -1, gzipSync(Buffer.from('east'))]]);
    const a = findInPack(ab(p), 12, -1)!, b = findInPack(ab(p), -3, 7)!;
    expect(new TextDecoder().decode(await gunzip(a))).toBe('east'); expect(new TextDecoder().decode(await gunzip(b))).toBe('west');
    expect(findInPack(ab(p), 0, 0)).toBeNull();
    expect(packOf('g', -1, 9, 4)).toBe('/city/pk/g/-1_2.bin');
  });
  it('chooses the smallest pack that keeps the site under the cap', () => {
    const grid = (n: number) => Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n)]);
    expect(choosePack({ g: grid(10) }, 50, 200)).toBe(1);
    expect(choosePack({ g: grid(20), b: grid(20) }, 50, 200)).toBe(4);
    expect(() => choosePack({ g: grid(2000) }, 0, 10)).toThrow(/does not fit/);
  });
  it('writes one folder: the page with its address filled in, plain files for the rest, and meta.json naming the pack', () => {
    const t = mkdtempSync(join(tmpdir(), 'lb-')), dist = join(t, 'dist'), tiles = join(t, 'tiles'), out = join(t, 'out');
    mkdirSync(dist); writeFileSync(join(dist, 'index.html'), '<link rel="canonical" href="%PUBLIC_URL%/">');
    mkdirSync(join(tiles, 'g'), { recursive: true }); writeFileSync(join(tiles, 'meta.json'), JSON.stringify({ v: 'x', tiles: { g: [[0, 0], [1, 0]] } }));
    writeFileSync(join(tiles, 'height.bin.gz'), gzipSync(Buffer.from('LBH2..'))); writeFileSync(join(tiles, 'places.json'), '{}'); writeFileSync(join(tiles, 'places.json.gz'), gzipSync('{}'));
    for (const k of ['0_0', '1_0']) writeFileSync(join(tiles, 'g', `${k}.bin.gz`), gzipSync(Buffer.from(k)));
    const r = build(dist, tiles, out, 'https://living-example.pages.dev/');
    expect(readFileSync(join(out, 'index.html'), 'utf8')).toContain('href="https://living-example.pages.dev/"');
    expect(readFileSync(join(out, 'city/height.bin'), 'latin1')).toBe('LBH2..');
    expect(existsSync(join(out, 'city/places.json.gz'))).toBe(false);
    expect(JSON.parse(readFileSync(join(out, 'city/meta.json'), 'utf8')).pack).toBe(r.pack);
    expect(existsSync(join(out, `city/pk/g/0_0.bin`))).toBe(true);
  });
  it('describes the city in a manifest and lists every pack, with the formats named', () => {
    const t = mkdtempSync(join(tmpdir(), 'lb-')), dist = join(t, 'dist'), tiles = join(t, 'tiles'), site = join(t, 'site'), out = join(site, 'north');
    mkdirSync(dist); writeFileSync(join(dist, 'index.html'), '<p>');
    mkdirSync(join(tiles, 'g'), { recursive: true }); mkdirSync(join(tiles, 'b'), { recursive: true });
    writeFileSync(join(tiles, 'meta.json'), JSON.stringify({ city: 'detroit', v: 'abc', built: '2026-12-19', lat0: 42.3, lon0: -83, mLat: 111000.123456789, mLon: 82000, tile: 1000, cell: 31.25, gx0: -2000, gn0: -1000, gw: 129, gh: 97 }));
    for (const k of ['0_0', '-1_3']) { writeFileSync(join(tiles, 'g', `${k}.bin.gz`), gzipSync(k)); writeFileSync(join(tiles, 'b', `${k}.bin.gz`), gzipSync(k)); }
    build(dist, tiles, out, 'https://x.pages.dev/north', 100);
    const m = JSON.parse(readFileSync(join(out, 'city/manifest.json'), 'utf8')), idx = JSON.parse(readFileSync(join(out, 'city/pk/index.json'), 'utf8'));
    expect(m).toMatchObject({ format: 'living-city', version: 1, id: 'detroit', name: 'Detroit', origin: { lat: 42.3, lon: -83 }, tiles: { format: 'LBT2', size: 1000 }, packs: { format: 'LBP1', side: 1, index: 'pk/index.json', count: 4 } });
    expect(m.bounds).toEqual({ south: 42.2, west: -83.3, north: 42.48, east: -82.86 });
    expect(m.frame.metresPerDegree.lat).toBe(111000.123457);
    expect(idx.packs.g).toEqual([[0, 0], [-1, 3]]);
    for (const [x, y] of idx.packs.b) expect(existsSync(join(out, 'city', m.packs.path.replace('{kind}', 'b').replace('{px}', x).replace('{py}', y)))).toBe(true);
    expect(JSON.parse(readFileSync(join(out, 'city/meta.json'), 'utf8')).format).toEqual(FORMATS);
    expect(cityPaths(site)).toEqual(['north']);
    const h = headers(['', 'north']);
    expect(h).toContain('/north/city/pk/*\n  Access-Control-Allow-Origin: *'); expect(h).toContain('/city/manifest.json\n');
    expect(h).not.toMatch(/^\/\*$/m); expect(h.startsWith('/manifest.json\n  Access-Control-Allow-Origin: *')).toBe(true);
    expect(siteManifest(site, ['north'], { name: 'Living Test' })).toMatchObject({ name: 'Living Test', cities: [{ id: 'detroit', name: 'Detroit', path: '/north/', manifest: '/north/city/manifest.json', bounds: m.bounds, origin: { lat: 42.3, lon: -83 }, metresPerDegree: { lat: 111000.123457, lon: 82000 } }] });
  });
  it('knows a map-only site from the answer its host gives for /api', async () => {
    // @ts-expect-error a Pages Function with no types
    const { onRequest } = await import('../deploy/pages/functions/api/[[path]].js');
    const r: Response = await onRequest({ request: new Request('https://x.pages.dev/api/health'), env: {} });
    expect(r.status).toBe(503); expect(isOffline(await r.json())).toBe(true);
    expect(isOffline({ error: 'stale' })).toBe(false); expect(isOffline(null)).toBe(false);
  });
  it('keeps a height grid too big for the host gzipped, and the app reads it either way', async () => {
    const t = mkdtempSync(join(tmpdir(), 'lb-')), dist = join(t, 'dist'), tiles = join(t, 'tiles'), out = join(t, 'out');
    mkdirSync(dist); writeFileSync(join(dist, 'index.html'), '<p>'); mkdirSync(tiles);
    writeFileSync(join(tiles, 'meta.json'), JSON.stringify({ v: 'x' }));
    const big = Buffer.alloc(26 * 1024 * 1024, 7); writeFileSync(join(tiles, 'height.bin.gz'), gzipSync(big));
    build(dist, tiles, out, 'https://x.pages.dev');
    const kept = readFileSync(join(out, 'city/height.bin'));
    expect(kept.length).toBeLessThan(1024 * 1024); expect(kept[0]).toBe(0x1f);
    const { maybeGunzip } = await import('../web/src/engine/tiles.ts');
    expect((await maybeGunzip(ab(kept))).byteLength).toBe(big.length);
    expect(new Uint8Array(await maybeGunzip(ab(Buffer.from('LBH2'))))[0]).toBe(76);
  });
});
