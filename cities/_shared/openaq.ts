import { defineAdapter, ts } from '../../server/src/core/adapter.ts';
import { readings } from '../../server/src/adapters/env/_readings.ts';
import { inBounds, type Entity } from '../../shared/model.ts';
import { CITY } from '../../shared/city.ts';

/**
 * Air quality stations in the city's bounds from OpenAQ v3, which gathers government monitors worldwide (in India the
 * CPCB and state boards). Needs a free OpenAQ key (OPENAQ_API_KEY), sent in the X-API-Key header; dormant without it.
 * OpenAQ's own terms are CC BY 4.0; each provider's licence is passed through and must be credited.
 * The station list is read every 12 hours and each station's latest values hourly, at most `max` stations.
 */
export interface Location { id: number; name: string; coordinates: { latitude: number; longitude: number }; provider?: { name?: string }; sensors: { id: number; parameter: { name: string; units: string; displayName?: string } }[] }
export interface Latest { sensorsId: number; value: number; datetime: { utc: string } }
const SHOW = ['pm25', 'pm10', 'o3', 'no2', 'so2', 'co'];
const NAME: Record<string, string> = { pm25: 'PM2.5', pm10: 'PM10', o3: 'Ozone', no2: 'NO₂', so2: 'SO₂', co: 'CO' };

export function station(l: Location, latest: Latest[], now = Date.now()): Entity | undefined {
  const by = new Map(latest.filter((x) => Number.isFinite(x.value) && x.value >= 0 && now - (ts(x.datetime?.utc) ?? 0) < 6 * 3600e3).map((x) => [x.sensorsId, x]));
  const rows = l.sensors.filter((s) => SHOW.includes(s.parameter.name) && by.has(s.id)).sort((a, b) => SHOW.indexOf(a.parameter.name) - SHOW.indexOf(b.parameter.name));
  if (!rows.length) return undefined;
  const t = Math.max(...rows.map((s) => ts(by.get(s.id)!.datetime.utc)!));
  return {
    id: `openaq:${l.id}`, kind: 'sensor', source: 'openaq', basis: 'observed', label: l.name, lat: l.coordinates.latitude, lon: l.coordinates.longitude, t,
    props: { readings: readings(rows.map((s) => [NAME[s.parameter.name], by.get(s.id)!.value, s.parameter.units])), provider: l.provider?.name, url: `https://explore.openaq.org/locations/${l.id}` },
  };
}

export function openaq(max = 25) {
  let locs: Location[] = [], at = 0;
  return defineAdapter({
    id: 'openaq',
    intervalMs: 3600e3,
    staleAfterMs: 6 * 3600e3,
    requires: ['OPENAQ_API_KEY'],
    async poll(ctx) {
      const headers = { 'X-API-Key': ctx.secret('OPENAQ_API_KEY')! }, b = CITY.bounds;
      if (!locs.length || Date.now() - at > 12 * 3600e3) {
        const d = await ctx.json<{ results: Location[] }>(`https://api.openaq.org/v3/locations?bbox=${b.west},${b.south},${b.east},${b.north}&limit=100`, { headers });
        locs = (d.results ?? []).filter((l) => inBounds(l.coordinates?.latitude, l.coordinates?.longitude)).slice(0, max); at = Date.now();
      }
      const out: Entity[] = [];
      for (const l of locs) {
        const d = await ctx.json<{ results: Latest[] }>(`https://api.openaq.org/v3/locations/${l.id}/latest`, { headers }).catch(() => undefined);
        const e = d && station(l, d.results ?? []); if (e) out.push(e);
      }
      if (!out.length) throw new Error('no current readings from any station');
      ctx.setEntities(out);
    },
  });
}
