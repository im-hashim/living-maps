#!/usr/bin/env node
// The last files of a Pages site, written once every city in it is packed:  node tools/site-extras.mjs <site>
//  - manifest.json at the top lists the cities in the site and where each one's city/manifest.json is.
//  - _headers lets pages on other sites read both kinds of manifest, meta.json and the packs (with the pack index)
//    (Access-Control-Allow-Origin: *). Nothing else gets that header.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FORMATS } from './static-site.mjs';

/** the folders in a site that hold a packed city: '' for one at the top, else the region's path */
export function cityPaths(site) {
  const found = [];
  if (existsSync(join(site, 'city', 'manifest.json'))) found.push('');
  for (const n of readdirSync(site).sort()) if (statSync(join(site, n)).isDirectory() && existsSync(join(site, n, 'city', 'manifest.json'))) found.push(n);
  return found;
}
export function headers(paths) {
  const open = ['  Access-Control-Allow-Origin: *', '  Access-Control-Expose-Headers: Content-Length, ETag'];
  return ['/manifest.json', ...paths.flatMap((p) => { const c = p ? `/${p}/city` : '/city'; return [`${c}/manifest.json`, `${c}/meta.json`, `${c}/pk/*`]; })].flatMap((r) => [r, ...open]).join('\n') + '\n';
}
export function siteManifest(site, paths) {
  return {
    format: 'living-site', version: FORMATS.manifest,
    cities: paths.map((p) => {
      const base = p ? `/${p}/` : '/', m = JSON.parse(readFileSync(join(site, p, 'city', 'manifest.json'), 'utf8'));
      return { id: m.id, name: m.name, path: base, manifest: `${base}city/manifest.json`, bounds: m.bounds };
    }),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const site = process.argv[2];
  if (!site) { console.error('usage: node tools/site-extras.mjs <site>'); process.exit(2); }
  const paths = cityPaths(site);
  if (!paths.length) { console.error(`${site} holds no packed city`); process.exit(1); }
  writeFileSync(join(site, '_headers'), headers(paths));
  writeFileSync(join(site, 'manifest.json'), JSON.stringify(siteManifest(site, paths), null, 1));
  console.log(`${site}: manifest.json and _headers for ${paths.map((p) => p || '/').join(', ')}`);
}
