import { defineAdapter } from '../../server/src/core/adapter.ts';
import { readings } from '../../server/src/adapters/env/_readings.ts';
import type { Entity } from '../../shared/model.ts';

/**
 * Observed weather at airports, from their METARs through NOAA's Aviation Weather Center (public domain, worldwide, no
 * key). Shown beside the engine's model weather as what was measured, at each airport; it does not replace the sky.
 * `ids` are ICAO codes. Any city can use it; Hyderabad was the first (VOHS and Begumpet, VOHY).
 */
export interface Metar { icaoId: string; name?: string; lat: number; lon: number; obsTime: number; temp?: number; dewp?: number; wdir?: number | string; wspd?: number; wgst?: number; visib?: number | string; altim?: number; wxString?: string; rawOb?: string }
const KT = 0.514444;

/** one METAR to a gauge with what a person would read; visibility "10+" (statute miles) or metres both handled */
export function station(m: Metar, label?: string): Entity {
  const vis = typeof m.visib === 'string' ? parseFloat(m.visib) : m.visib, visKm = vis == null || !Number.isFinite(vis) ? undefined : vis * 1.609344;
  return {
    id: `metar:${m.icaoId}`, kind: 'gauge', source: 'metar', basis: 'observed', label: label ?? `${m.name ?? m.icaoId} weather`, lat: m.lat, lon: m.lon, t: m.obsTime * 1000,
    props: {
      readings: readings([['Temperature', m.temp, '°C'], ['Dew point', m.dewp, '°C'], ['Wind', m.wspd == null ? undefined : m.wspd * KT, 'm/s'], ['Gusts', m.wgst == null ? undefined : m.wgst * KT, 'm/s'], ['Visibility', visKm, 'km'], ['Pressure', m.altim, 'hPa']]),
      status: m.wxString || undefined, report: m.rawOb, url: `https://aviationweather.gov/data/metar/?id=${m.icaoId}`,
    },
  };
}

export function metar(ids: string[], labels: Record<string, string> = {}) {
  return defineAdapter({
    id: 'metar',
    intervalMs: 10 * 60e3,
    staleAfterMs: 2 * 3600e3,
    async poll(ctx) {
      const s = await ctx.text(`https://aviationweather.gov/api/data/metar?ids=${ids.join(',')}&format=json`);
      const list: Metar[] = s.trim() ? JSON.parse(s) : [];
      const out = list.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lon) && m.obsTime).map((m) => station(m, labels[m.icaoId]));
      if (!out.length) throw new Error(`no METAR for ${ids.join(', ')}`);
      ctx.setEntities(out);
    },
  });
}
