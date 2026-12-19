import { defineAdapter, ts, plain, redact } from '../../../server/src/core/adapter.ts';
import { inBounds, type CityEvent } from '../../../shared/model.ts';
import { CITY } from '../../../shared/city.ts';

/**
 * National Weather Service alerts and local storm reports for any US city. Generalised from Living Boston's
 * cities/boston/adapters/env/alerts.ts: the zones are not listed by hand. Alerts are read for whole areas (a state and
 * its marine areas, such as "MI", "LC" for Lake St. Clair and "LE" for Lake Erie) and kept when they name one of the
 * city's counties by its SAME code ("026163" is Wayne County, Michigan) or when their polygon reaches the city's bounds.
 */
export interface NwsPlace {
  /** the forecast office, for storm reports and the link: "DTX" for Detroit/Pontiac */
  wfo: string;
  /** NWS area codes to read: a state and any marine areas */
  areas: string[];
  /** SAME codes of the counties that count as the city: "0" + state FIPS + county FIPS */
  counties: string[];
}

/** Non-weather messages are not shown here: they belong to a civic emergency feed. */
const CIVIL = /child abduction|amber|blue alert|civil|law enforcement|911|local area emergency|evacuation|shelter|hazardous materials|nuclear|radiological|administrative|test|missing|ashanti|demo/i;
type Ring = [number, number][];

/** [lat, lon] ring of an alert's first polygon, if it has one */
export function ringOf(g: any): Ring | undefined {
  const c = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : undefined;
  return c?.map(([x, y]: number[]) => [y, x] as [number, number]);
}
/** true when a ring's bounding box overlaps the city's bounds */
export function reaches(ring: Ring | undefined, b = CITY.bounds): boolean {
  if (!ring?.length) return false;
  let s = 90, n = -90, w = 180, e = -180;
  for (const [la, lo] of ring) { s = Math.min(s, la); n = Math.max(n, la); w = Math.min(w, lo); e = Math.max(e, lo); }
  return s <= b.north && n >= b.south && w <= b.east && e >= b.west;
}
/** sentence case: "Winter Storm Warning" to "Winter storm warning" */
export const sentence = (s: string) => s[0] + s.slice(1).toLowerCase();
const clock = (t: number) => new Intl.DateTimeFormat('en-US', { timeZone: CITY.tz, weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(t);

/** One active-alerts GeoJSON document to the city's events. Pure, so it is tested on its own. */
export function alertEvents(features: any[], p: NwsPlace, now = Date.now()): CityEvent[] {
  const ev: CityEvent[] = [], seen = new Set<string>(), mine = new Set(p.counties);
  for (const f of features) {
    const a = f.properties; if (!a || a.status !== 'Actual' || a.messageType === 'Cancel' || CIVIL.test(a.event ?? '')) continue;
    const ring = ringOf(f.geometry);
    if (!(a.geocode?.SAME ?? []).some((c: string) => mine.has(c)) && !reaches(ring)) continue;
    const end = ts(a.ends) ?? ts(a.expires); if (end && end < now) continue;
    const start = ts(a.onset) ?? ts(a.effective), name: string = a.event;
    const key = name + a.areaDesc + start; if (seen.has(key)) continue; seen.add(key);
    let sev: 0 | 1 | 2 | 3 = a.severity === 'Extreme' ? 3 : a.severity === 'Severe' ? 2 : a.severity === 'Moderate' ? 1 : 0;
    if (/Tornado Warning|Flash Flood Emergency|Blizzard Warning|Tsunami Warning/.test(name)) sev = 3;
    else if (/Warning$/.test(name) && sev < 2 && !/Gale|Small Craft|Storm Warning|Freez/.test(name)) sev = 2;
    const c = ring && ring.reduce((s, q) => [s[0] + q[0] / ring.length, s[1] + q[1] / ring.length], [0, 0]);
    ev.push({
      id: 'nws-alerts:' + a.id, kind: /Air Quality/.test(name) ? 'air-quality' : 'weather-alert', source: 'nws-alerts',
      title: sentence(name) + (start && start > now + 3600e3 ? ` from ${clock(start)}` : '') + (end ? ` until ${clock(end)}` : ''),
      detail: plain([a.parameters?.NWSheadline?.[0], String(a.description ?? '').replace(/\n(?!\n)/g, ' ')].filter(Boolean).join('. '), 700),
      ...(c && inBounds(c[0], c[1], 0.3) ? { lat: c[0], lon: c[1] } : {}), place: plain(a.areaDesc, 120), t: ts(a.sent) ?? now, start, end, severity: sev,
      basis: a.certainty === 'Observed' ? 'observed' : 'estimated', url: `https://www.weather.gov/${p.wfo.toLowerCase()}/`, expires: end ?? ts(a.expires),
      props: { event: name, urgency: a.urgency, certainty: a.certainty, office: a.senderName, ...(ring ? { polygon: ring } : {}) },
    });
  }
  return ev;
}

export function nwsAlerts(p: NwsPlace) {
  const alerts = defineAdapter({
    id: 'nws-alerts',
    intervalMs: 60e3,
    staleAfterMs: 10 * 60e3,
    async poll(ctx) {
      const d = await ctx.json(`https://api.weather.gov/alerts/active?area=${p.areas.join(',')}`, { headers: { accept: 'application/geo+json' } });
      ctx.setEvents(alertEvents(d.features ?? [], p));
    },
  });
  /** Local storm reports: snow totals, wind damage and flooding seen by spotters, through the Iowa Environmental Mesonet. */
  const lsr = defineAdapter({
    id: 'storm-reports',
    intervalMs: 10 * 60e3,
    async poll(ctx) {
      const iso = (t: number) => new Date(t).toISOString().slice(0, 16) + 'Z', now = Math.floor(Date.now() / 6e5) * 6e5;
      const d = await ctx.json(`https://mesonet.agron.iastate.edu/geojson/lsr.geojson?wfos=${p.wfo}&sts=${iso(now - 24 * 3600e3)}&ets=${iso(now + 6e5)}`, { timeoutMs: 40000 });
      ctx.setEvents(stormEvents(d.features ?? [], p.wfo));
    },
  });
  return [alerts, lsr];
}

/** Iowa Mesonet local storm reports to the city's events. Pure, so it is tested on its own. */
export function stormEvents(features: any[], wfo: string): CityEvent[] {
  const ev: CityEvent[] = [], seen = new Set<string>();
  for (const f of features) {
    const a = f.properties, [lon, lat] = f.geometry?.coordinates ?? []; if (a?.wfo !== wfo || lat == null || !inBounds(lat, lon, 0.05)) continue;
    const t = ts(a.valid), kind = String(a.typetext ?? ''), mag = a.magf ?? a.magnitude; if (!t) continue;
    const id = `storm-reports:${a.type}-${t}-${lat.toFixed(2)}-${lon.toFixed(2)}`; if (seen.has(id)) continue; seen.add(id);
    const unit = String(a.unit ?? '').toLowerCase(), q = mag ? ` ${mag} ${unit === 'inch' ? 'in' : unit}` : '';
    const what = sentence(kind.replace(/TSTM/, 'thunderstorm').replace(/WND/, 'wind').replace(/DMG/, 'damage').replace(/GST/, 'gust'));
    ev.push({ id, kind: /FLOOD/.test(kind) ? 'flood' : 'weather-alert', source: 'storm-reports', title: `${what}${q} reported in ${String(a.city ?? '').replace(/^\d+(\.\d+)? [NSEW]+ /, '')}`, detail: redact(plain(a.remark, 300)) || undefined, lat, lon, place: a.city, t, severity: /TORNADO|DMG|FLOOD/.test(kind) ? 2 : 1, basis: 'observed', expires: t + 24 * 3600e3, props: { type: kind, magnitude: q.trim() || undefined, reporter: a.source } });
  }
  return ev;
}
