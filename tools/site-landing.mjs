#!/usr/bin/env node
// The front page of a site that holds several regions (deploy/sites/<site>.json), each at its own path:
//   node tools/site-landing.mjs deploy/sites/michigan.json <out-folder>
// It draws each region's box from its city.json on a simple map and links to it. Nothing here is fetched.
// With the out folder given, a region whose folder is not there yet is shown as coming, without a link.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function landing(site, root = '.', out = '') {
  const regions = site.regions.map((r) => ({ ...r, c: JSON.parse(readFileSync(join(root, 'cities', r.city, 'city.json'), 'utf8')), up: !out || existsSync(join(out, r.path, 'index.html')) }));
  const S = Math.min(...regions.map((r) => r.c.bounds.south)), N = Math.max(...regions.map((r) => r.c.bounds.north));
  const W = Math.min(...regions.map((r) => r.c.bounds.west)), E = Math.max(...regions.map((r) => r.c.bounds.east));
  const k = Math.cos((((S + N) / 2) * Math.PI) / 180), w = 640, h = Math.round((w * (N - S)) / ((E - W) * k));
  const X = (lon) => ((lon - W) / (E - W)) * w, Y = (lat) => ((N - lat) / (N - S)) * h;
  const boxes = regions.map((r) => {
    const b = r.c.bounds, x = X(b.west), y = Y(b.north), bw = X(b.east) - x, bh = Y(b.south) - y;
    const box = `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="6"/><text x="${(x + bw / 2).toFixed(1)}" y="${(y + bh / 2).toFixed(1)}">${esc(r.c.name)}</text>`;
    return r.up ? `<a href="${esc(r.path)}/" aria-label="${esc(r.c.title)}">${box}</a>` : `<g class="soon" aria-label="${esc(r.c.title)}, coming soon">${box}</g>`;
  }).join('');
  const list = regions.map((r) => r.up ? `<li><a href="${esc(r.path)}/">${esc(r.c.title)}</a><p>${esc(r.c.description)}</p></li>` : `<li class="soon"><b>${esc(r.c.title)}</b> <i>coming soon</i><p>${esc(r.c.description)}</p></li>`).join('')
    + (site.links ?? []).map((l) => `<li><a href="${esc(l.url)}">${esc(l.title)}</a><p>${esc(l.note ?? '')}</p></li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(site.title)}</title><meta name="description" content="${esc(site.description)}">
<style>
:root{color-scheme:dark}body{margin:0;background:#15171a;color:#f3efe6;font:16px/1.5 system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:32px 20px 48px}h1{font:600 30px Georgia,serif;margin:0 0 6px}.lead{color:#cfc9bd;margin:0 0 24px}
svg{width:100%;height:auto;display:block;margin:0 0 28px}rect{fill:#2b3f4a;stroke:#9cc3d1;stroke-width:1.5}a:hover rect,a:focus rect{fill:#3c5868}
text{fill:#f3efe6;font:600 15px system-ui,sans-serif;text-anchor:middle;dominant-baseline:middle;pointer-events:none}
ul{list-style:none;padding:0;margin:0}li{margin:0 0 18px}li a{color:#9cd3e6;font-weight:600;font-size:18px;text-decoration:none}li a:hover{text-decoration:underline}
li p{margin:2px 0 0;color:#cfc9bd}.soon rect{fill:#24282c;stroke:#5d6468;stroke-dasharray:5 4}li.soon b{font-size:18px;color:#9d978b}li.soon i{color:#9d978b;font-size:14px}footer{margin-top:32px;color:#9d978b;font-size:13px}footer a{color:#9d978b}
</style></head><body><main>
<h1>${esc(site.title)}</h1><p class="lead">${esc(site.description)} Pick a region.</p>
<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="The regions on a map">${boxes}</svg>
<ul>${list}</ul>
<footer>Maps: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> and Overture Maps Foundation. Street traffic in each region is simulated and labelled so. Built on <a href="https://github.com/RealMithrandir/living-boston">Living Boston</a>; part of <a href="https://world.pja.fyi">Living World</a>. An independent experiment, not for navigation, safety or travel decisions.</footer>
</main></body></html>
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [def, out] = process.argv.slice(2);
  if (!out) { console.error('usage: node tools/site-landing.mjs deploy/sites/<site>.json <out-folder>'); process.exit(2); }
  mkdirSync(out, { recursive: true }); writeFileSync(join(out, 'index.html'), landing(JSON.parse(readFileSync(def, 'utf8')), '.', out));
  console.log(`${out}/index.html`);
}
