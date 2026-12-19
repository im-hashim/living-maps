import { defineAdapter, ts } from '../../../server/src/core/adapter.ts';
import { readings } from '../../../server/src/adapters/env/_readings.ts';
import type { Entity } from '../../../shared/model.ts';

/**
 * River gauges from the USGS Water Data API (api.waterdata.usgs.gov, OGC API Features, collection latest-continuous):
 * the newest gage height and discharge at each site. USGS retires the old WaterServices in early 2027, so this uses the
 * new API from the start. Public domain. A key (USGS_API_KEY, sent as X-Api-Key) is optional and only needed for more
 * than a few requests an hour; one request per site every 15 minutes stays well inside the keyless allowance per site.
 */
export interface River { site: string; label: string; lat: number; lon: number }
interface Feature { properties: { parameter_code?: string; value?: number | string; unit_of_measure?: string; time?: string } }
const FT = 0.3048, CFS = 0.0283168;

/** the newest gage height (m) and discharge (m³/s) among one site's latest-continuous features */
export function latest(features: Feature[]): { heightM?: number; flowM3s?: number; t?: number } {
  const out: { heightM?: number; flowM3s?: number; t?: number } = {};
  for (const f of features) {
    const p = f.properties ?? {}, v = typeof p.value === 'string' ? parseFloat(p.value) : p.value, t = ts(p.time);
    if (v == null || !Number.isFinite(v) || !t) continue;
    const ft = /ft|feet/i.test(p.unit_of_measure ?? 'ft');
    if (p.parameter_code === '00065') out.heightM = ft ? v * FT : v;
    else if (p.parameter_code === '00060') out.flowM3s = /ft3|ft\^3|cfs/i.test(p.unit_of_measure ?? 'ft3/s') ? v * CFS : v;
    else continue;
    out.t = Math.max(out.t ?? 0, t);
  }
  return out;
}

export function gauge(source: string, r: River, l: ReturnType<typeof latest>): Entity | undefined {
  if (!l.t) return undefined;
  return {
    id: `${source}:${r.site}`, kind: 'gauge', source, basis: 'observed', label: r.label, lat: r.lat, lon: r.lon, t: l.t,
    props: { readings: readings([['Gage height', l.heightM, 'm'], ['Flow', l.flowM3s, 'm³/s']]), url: `https://waterdata.usgs.gov/monitoring-location/USGS-${r.site}/` },
  };
}

export function usgsRivers(id: string, rivers: River[]) {
  return defineAdapter({
    id,
    intervalMs: 15 * 60e3,
    staleAfterMs: 3 * 3600e3,
    optional: ['USGS_API_KEY'],
    async poll(ctx) {
      const key = ctx.secret('USGS_API_KEY'), headers: Record<string, string> = { accept: 'application/geo+json' };
      if (key) headers['X-Api-Key'] = key;
      const got = await Promise.allSettled(rivers.map(async (r) => gauge(id, r, latest((await ctx.json<{ features?: Feature[] }>(`https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?monitoring_location_id=USGS-${r.site}&f=json`, { headers })).features ?? []))));
      const out = got.flatMap((g) => (g.status === 'fulfilled' && g.value ? [g.value] : []));
      if (!out.length) throw new Error('no reading from any USGS gauge');
      ctx.setEntities(out);
    },
  });
}
