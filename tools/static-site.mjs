#!/usr/bin/env node
// Turn a built page (dist/) and a baked city (web/public/city or TILES_DIR) into one folder a static host can serve,
// such as Cloudflare Pages:  node tools/static-site.mjs <dist> <tiles> <out> <public-url> [max-files]
// (max-files: this city's share when several share one site; 19,000 when left out)
//
// A static host serves files as they are, often with a cap on how many (Pages: 20,000) and on their size (25 MiB). So:
//  - map tiles are packed: every tile of one kind in a square of pack x pack tiles goes into one file,
//    city/pk/<kind>/<bx>_<by>.bin, and meta.json says "pack". The smallest square that keeps the site under the cap is
//    chosen; the app reads the pack once and takes tiles from it.
//  - other .gz files are written unpacked (the host compresses what it sends), and %PUBLIC_URL% is filled in.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { gunzipSync } from 'node:zlib';

export const KINDS = ['g', 'f', 'w', 'b', 'm', 'l', 't'];
export const MAX_FILES = 19000, MAX_BYTES = 25 * 1024 * 1024;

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
  const pack = choosePack(byKind, rest.length + walk(out).length, cap);
  for (const r of rest) {
    const src = join(tiles, r), dst = join(city, r.endsWith('.gz') ? r.slice(0, -3) : r); mkdirSync(dirname(dst), { recursive: true });
    writeFileSync(dst, r.endsWith('.gz') ? gunzipSync(readFileSync(src)) : readFileSync(src));
  }
  let packs = 0, biggest = 0;
  for (const [kind, list] of Object.entries(byKind)) {
    const groups = new Map();
    for (const t of list) { const k = `${Math.floor(t[0] / pack)}_${Math.floor(t[1] / pack)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(t); }
    mkdirSync(join(city, 'pk', kind), { recursive: true });
    for (const [k, g] of groups) {
      const b = packTiles(g.map(([x, y, f]) => [x, y, readFileSync(f)]));
      if (b.length > MAX_BYTES) throw new Error(`pack ${kind}/${k} is ${b.length} bytes, over ${MAX_BYTES}`);
      writeFileSync(join(city, 'pk', kind, `${k}.bin`), b); packs++; biggest = Math.max(biggest, b.length);
    }
  }
  const meta = JSON.parse(readFileSync(join(tiles, 'meta.json'), 'utf8')); meta.pack = pack;
  writeFileSync(join(city, 'meta.json'), JSON.stringify(meta));
  for (const f of walk(out)) if (statSync(f).size > MAX_BYTES) throw new Error(`${relative(out, f)} is over 25 MiB`);
  return { pack, packs, files: walk(out).length, biggest };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [dist, tiles, out, url, cap] = process.argv.slice(2);
  if (!url) { console.error('usage: node tools/static-site.mjs <dist> <tiles> <out> <public-url> [max-files]'); process.exit(2); }
  const r = build(dist, tiles, out, url, cap ? +cap : MAX_FILES);
  console.log(`${out}: ${r.files} files, tiles in packs of ${r.pack} x ${r.pack} (${r.packs} packs, the largest ${(r.biggest / 1048576).toFixed(1)} MiB)`);
}
