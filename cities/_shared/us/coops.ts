import { defineAdapter } from '../../../server/src/core/adapter.ts';
import { readings } from '../../../server/src/adapters/env/_readings.ts';
import type { Entity } from '../../../shared/model.ts';

/**
 * Water levels from NOAA CO-OPS gauges, for lakes and connecting rivers. Generalised from the Windsor-Essex fork's
 * river-detroit adapter (github.com/anshuldotsite/living-windsor-essex, MIT): several stations in one feed.
 * The Great Lakes have no tide, so this shows gauges only and never sets the scene's `tide`: the engine treats `tide`
 * as a sea level about mean sea level and says "tide rising" in the header, which would be wrong for a lake.
 * Heights are against Low Water Datum (LWD), the charting level on the Great Lakes.
 */
export interface Gauge { station: number; label: string; lat: number; lon: number }
export interface Level { t: number; v: number }

export function levels(d: { data?: { t: string; v: string }[] }): Level[] {
  return (d.data ?? []).map((r) => ({ t: Date.parse(r.t.replace(' ', 'T') + ':00Z'), v: parseFloat(r.v) })).filter((r) => Number.isFinite(r.t) && Number.isFinite(r.v));
}
/** metres an hour, against the reading about an hour earlier, so the six-minute wobble and seiches are not read as a trend */
export function change(rows: Level[]): number {
  const last = rows.at(-1); if (!last) return 0;
  for (let i = rows.length - 1; i >= 0; i--) if (last.t - rows[i].t >= 60 * 60e3) return (last.v - rows[i].v) / ((last.t - rows[i].t) / 3600e3);
  return 0;
}
export const trend = (rate: number) => (Math.abs(rate) < 0.02 ? 'steady' : rate > 0 ? 'rising' : 'falling');

export function gauge(source: string, g: Gauge, rows: Level[], datum = 'LWD'): Entity | undefined {
  const last = rows.at(-1); if (!last) return undefined;
  const rate = change(rows);
  return {
    id: `${source}:${g.station}`, kind: 'gauge', source, basis: 'observed', label: g.label, lat: g.lat, lon: g.lon, t: last.t,
    props: { readings: readings([['Water level', last.v, `m above ${datum === 'LWD' ? 'low water datum' : datum}`], ['Change', rate, 'm an hour']]), status: trend(rate), url: `https://tidesandcurrents.noaa.gov/stationhome.html?id=${g.station}` },
  };
}

export function waterLevels(id: string, gauges: Gauge[], datum = 'LWD') {
  const url = (s: number) => `https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=water_level&station=${s}&range=3&datum=${datum}&units=metric&time_zone=gmt&format=json&application=open-data-client`;
  return defineAdapter({
    id,
    intervalMs: 6 * 60e3,
    staleAfterMs: 45 * 60e3,
    async poll(ctx) {
      // one gauge down must not blank the others
      const got = await Promise.allSettled(gauges.map(async (g) => gauge(id, g, levels(await ctx.json(url(g.station))), datum)));
      const out = got.flatMap((r) => (r.status === 'fulfilled' && r.value ? [r.value] : []));
      if (!out.length) throw new Error('no water level from any gauge');
      ctx.setEntities(out);
    },
  });
}
