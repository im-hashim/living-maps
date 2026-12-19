/** A site of regions (deploy/sites/<site>.json) is one place cut in pieces. Near a region's edge, where the next
 * region starts, the page offers to carry on there at the same spot and view. The site's /manifest.json says where
 * each region is (tools/site-extras.mjs). Nothing shows for a site of one city. */
import { CITY } from '../../../shared/city.ts';
import { toLat, toLon } from '../../../shared/geo.ts';
import { h } from './dom.ts';

export interface Region { id: string; name: string; path: string; bounds: { south: number; west: number; north: number; east: number }; origin?: { lat: number; lon: number }; metresPerDegree?: { lat: number; lon: number } }
interface Pose { x: number; z: number; dist: number; az: number; tilt: number }
const NEAR = 2500; // metres from the edge at which the next region is offered

/** metres from a point to a box, 0 inside */
export function toBox(lat: number, lon: number, b: Region['bounds']) {
  const k = Math.cos((lat * Math.PI) / 180), dy = Math.max(b.south - lat, 0, lat - b.north) * 111200, dx = Math.max(b.west - lon, 0, lon - b.east) * 111200 * k;
  return Math.hypot(dx, dy);
}
/** the neighbouring region a pose at (lat, lon) is about to enter, if any */
export function nextRegion(lat: number, lon: number, self: Region['bounds'], regions: Region[], selfId: string) {
  const inner = Math.min(lat - self.south, self.north - lat) * 111200, k = Math.cos((lat * Math.PI) / 180), innerX = Math.min(lon - self.west, self.east - lon) * 111200 * k;
  if (Math.min(inner, innerX) > NEAR) return null;
  let best: Region | null = null, bd = Infinity;
  for (const r of regions) { if (r.id === selfId) continue; const d = toBox(lat, lon, r.bounds); if (d < NEAR && d < bd) { best = r; bd = d; } }
  return best;
}
/** the same view in another region's frame, as the hash its page reads */
export function hashIn(r: Region, lat: number, lon: number, p: Pose) {
  if (!r.origin || !r.metresPerDegree) return '';
  const x = (lon - r.origin.lon) * r.metresPerDegree.lon, z = -(lat - r.origin.lat) * r.metresPerDegree.lat;
  return `#${x.toFixed(0)},${z.toFixed(0)},${p.dist.toFixed(0)},${(((p.az % 360) + 360) % 360).toFixed(0)},${p.tilt.toFixed(0)}`;
}

export function startBorders(base: string, pose: () => Pose) {
  if (CITY.text?.cameras) {
    const [label, url] = CITY.text.cameras;
    if (/^https:\/\//.test(url)) document.body.append(h('a', { class: 'cams', href: url, target: '_blank', rel: 'noopener', title: 'Opens on its own site' }, label + ' ↗'));
  }
  if (base === '/') return; // a site of one city has no neighbours
  const el = h('a', { class: 'edge', hidden: true }) as HTMLAnchorElement; document.body.append(el);
  fetch('/manifest.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((m) => {
    const regions: Region[] = (m?.cities ?? []).filter((c: Region) => c.bounds && c.path);
    if (regions.length < 2) return;
    setInterval(() => {
      const p = pose(), lat = toLat(p.z), lon = toLon(p.x), r = nextRegion(lat, lon, CITY.bounds, regions, CITY.id);
      el.hidden = !r; if (!r) return;
      el.textContent = `Continue into ${r.name} →`; el.href = r.path + hashIn(r, lat, lon, p);
    }, 1000);
  }).catch(() => {});
}
