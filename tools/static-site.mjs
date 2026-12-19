#!/usr/bin/env node
// Turn a built page (dist/) and a baked city (web/public/city or TILES_DIR) into one folder a static host can serve,
// such as Cloudflare Pages:  node tools/static-site.mjs <dist> <tiles> <out> <public-url> [max-files]
// (max-files: this city's share when several share one site; 19,000 when left out)
//
// A static host serves files as they are, often with a cap on how many (Pages: 20,000) and on their size (25 MiB). So:
//  - map tiles are packed: every tile of one kind in a square of pack x pack tiles goes into one file,
//    city/pk/<kind>/<bx>_<by>.bin, and meta.json says "pack". The smallest square that keeps the site under the cap is
//    chosen; the app reads the pack once and takes tiles from it.
//  - other .gz files are written unpacked (the host compresses what it sends), and %PUBLIC_URL% is filled in. A height
//    grid too big for the host unpacked stays gzipped, and the app ungzips it.
//  - city/manifest.json describes the city for programs other than this page (the frame, the tile and pack formats
//    and where the packs are), and city/pk/index.json lists every pack. Its shape is in docs/MANIFEST.md.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';

export const KINDS = ['g', 'f', 'w', 'b', 'm', 'l', 't'];
export const MAX_FILES = 19000, MAX_BYTES = 25 * 1024 * 1024;
/** the formats this tool writes; a reader checks these before it reads anything else */
export const FORMATS = { manifest: 1, tile: 'LBT2', pack: 'LBP1' };
const ROOT = join(dirname(new URL(import.meta.url).pathname), '..');
const KIND_NAMES = { g: 'ground, 1 km', f: 'ground, 4 km far', w: 'ground, 16 km far', b: 'buildings', m: 'buildings, mid detail', l: 'buildings, 4 km far', t: 'trees and street lights' };
const r6 = (v) => Math.round(v * 1e6) / 1e6;

/** the stable description of a baked city that other programs read; city is its city.json when found */
export function manifest(meta, pack, index, city) {
  const b = city?.bounds;
  return {
    format: 'living-city', version: FORMATS.manifest,
    id: meta.city ?? city?.id ?? '', name: city?.name ?? '', built: meta.built ?? '', v: meta.v ?? '',
    bounds: b ? { south: b.south, west: b.west, north: b.north, east: b.east } : null,
    origin: { lat: meta.lat0, lon: meta.lon0 },
    frame: { units: 'm', x: 'east', y: 'north', metresPerDegree: { lat: r6(meta.mLat), lon: r6(meta.mLon) } },
    tiles: { format: FORMATS.tile, size: meta.tile ?? 1000, encoding: 'gzip', kinds: Object.fromEntries(Object.keys(index).map((k) => [k, KIND_NAMES[k] ?? k])) },
    height: { path: 'height.bin', cell: meta.cell, x0: meta.gx0, y0: meta.gn0, width: meta.gw, height: meta.gh },
    packs: { format: FORMATS.pack, side: pack, path: 'pk/{kind}/{px}_{py}.bin', index: 'pk/index.json', count: Object.values(index).reduce((n, l) => n + l.length, 0) },
    files: { meta: 'meta.json', places: 'places.json', shapes: 'shapes.json' },
  };
}

/** "LBP1", count, then per tile x, y (int32), offset, length (uint32) into the blobs that follow */
export function packTiles(tiles) {
  const head = Buffer.alloc(8 + tiles.length * 16); head.write('LBP1', 0, 'latin1'); head.writeUInt32LE(tiles.length, 4);
  let off = 0;
  tiles.forEach(([x, y, b], i) => { const o = 8 + i * 16; head.writeInt32LE(x, o); head.writeInt32LE(y, o + 4); head.writeUInt32LE(off, o + 8); head.writeUInt32LE(b.length, o + 12); off += b.length; });
  return Buffer.concat([head, ...tiles.map((t) => t[2])]);
}
/** the smallest pack side, a power of two, that keeps the site at or under `cap` files */
export function choosePack(tilesByKind, others, cap = MAX_FILES) {
  for (let s = 1; s <= 64; s *= 2) {
    let n = others;
    for (const list of Object.values(tilesByKind)) n += new Set(list.map(([x, y]) => `${Math.floor(x / s)}_${Math.floor(y / s)}`)).size;
    if (n <= cap) return s;
  }
  throw new Error(`the city does not fit ${cap} files even in packs of 64 x 64 tiles`);
}
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });

export function build(dist, tiles, out, publicUrl, cap = MAX_FILES) {
  if (!existsSync(join(tiles, 'meta.json'))) throw new Error(`${tiles} holds no baked city (meta.json is missing)`);
  rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
  cpSync(dist, out, { recursive: true });
  const idx = join(out, 'index.html'); writeFileSync(idx, readFileSync(idx, 'utf8').replaceAll('%PUBLIC_URL%', publicUrl.replace(/\/$/, '')));
  const city = join(out, 'city'), byKind = {}, rest = [];
  for (const f of walk(tiles)) {
    const r = relative(tiles, f).split('\\').join('/'), m = /^([a-z])\/(-?\d+)_(-?\d+)\.bin\.gz$/.exec(r);
    if (m && KINDS.includes(m[1])) (byKind[m[1]] ??= []).push([+m[2], +m[3], f]);
    else if (!(r.endsWith('.gz') && existsSync(f.slice(0, -3)))) rest.push(r); // a .gz beside its plain copy is skipped
  }
  const pack = choosePack(byKind, rest.length + walk(out).length + 2, cap);
  for (const r of rest) {
    const src = join(tiles, r), dst = join(city, r.endsWith('.gz') ? r.slice(0, -3) : r); mkdirSync(dirname(dst), { recursive: true });
    let b = r.endsWith('.gz') ? gunzipSync(readFileSync(src)) : readFileSync(src);
    if (b.length > MAX_BYTES && r === 'height.bin.gz') b = readFileSync(src); // too big for the host plain: the app ungzips it
    writeFileSync(dst, b);
  }
  let packs = 0, biggest = 0; const index = {};
  for (const [kind, list] of Object.entries(byKind)) {
    const groups = new Map();
    for (const t of list) { const k = `${Math.floor(t[0] / pack)}_${Math.floor(t[1] / pack)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
    mkdirSync(join(city, 'pk', kind), { recursive: true });
    for (const [k, g] of groups) {
      const b = packTiles(g.map(([x, y, f]) => [x, y, readFileSync(f)]));
      if (b.length > MAX_BYTES) throw new Error(`pack ${kind}/${k} is ${b.length} bytes, over ${MAX_BYTES}`);
      writeFileSync(join(city, 'pk', kind, `${k}.bin`), b); packs++; biggest = Math.max(biggest, b.length);
    }
    index[kind] = [...groups.keys()].map((k) => k.split('_').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  }
  const meta = JSON.parse(readFileSync(join(tiles, 'meta.json'), 'utf8')); meta.pack = pack; meta.format = FORMATS;
  writeFileSync(join(city, 'meta.json'), JSON.stringify(meta));
  mkdirSync(join(city, 'pk'), { recursive: true });
  writeFileSync(join(city, 'pk', 'index.json'), JSON.stringify({ format: FORMATS.pack, side: pack, packs: index }));
  const cj = meta.city && /^[a-z0-9-]+$/.test(meta.city) ? join(ROOT, 'cities', meta.city, 'city.json') : '';
  writeFileSync(join(city, 'manifest.json'), JSON.stringify(manifest(meta, pack, index, cj && existsSync(cj) ? JSON.parse(readFileSync(cj, 'utf8')) : null), null, 1));
  for (const f of walk(out)) if (statSync(f).size > MAX_BYTES) throw new Error(`${relative(out, f)} is over 25 MiB`);
  return { pack, packs, files: walk(out).length, biggest };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dist, tiles, out, url, cap] = process.argv.slice(2);
  if (!url) { console.error('usage: node tools/static-site.mjs <dist> <tiles> <out> <public-url> [max-files]'); process.exit(2); }
  const r = build(dist, tiles, out, url, cap ? +cap : MAX_FILES);
  console.log(`${out}: ${r.files} files, tiles in packs of ${r.pack} x ${r.pack} (${r.packs} packs, the largest ${(r.biggest / 1048576).toFixed(1)} MiB)`);
}
