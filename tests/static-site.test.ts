import { describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
// @ts-expect-error a plain .mjs tool with no types
import { build, choosePack, packTiles } from '../tools/static-site.mjs';
import { findInPack, gunzip, packOf } from '../web/src/engine/pack.ts';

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
});
