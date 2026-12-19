import { defineAdapter, plain, ts, xmlAll, xmlText } from '../../../server/src/core/adapter.ts';
import type { CityEvent } from '../../../shared/model.ts';
import { AIRPORT } from '../../../server/src/adapters/air/_runways.ts';

/**
 * FAA airport status (ground stops, ground delay programs, arrival and departure delays) and pilot reports near the
 * city's airport, for any US city. Taken from Living Boston's cities/boston/adapters/air/faa.ts, with the airport read
 * from city.json in place of Logan. Both sources are US government works, public domain.
 */
const cap = (s: string) => s.replace(/^[A-Z]+:/, (m) => ({ 'WX:': 'weather: ', 'VOL:': 'volume: ', 'TM Initiatives:': 'traffic management: ' } as Record<string, string>)[m] ?? m.toLowerCase() + ' ').trim().toLowerCase();
const mins = (s: string) => (+(/(\d+) hour/.exec(s)?.[1] ?? 0)) * 60 + +(/(\d+) minute/.exec(s)?.[1] ?? 0);

/** FAA National Airspace System status XML → delay events for one airport. */
export function nasEvents(xml: string, arpt: string, place: string, at: { lat: number; lon: number }): CityEvent[] {
  const t = ts(xmlText(xml, 'Update_Time')) ?? Date.now(), out: CityEvent[] = [];
  const add = (key: string, title: string, detail: string, severity: CityEvent['severity'], props: Record<string, unknown> = {}) => out.push({
    id: `faa-nas:${arpt}:${key}`, kind: 'flight-delay', source: 'faa-nas', title, detail, ...at, place, t, severity, basis: 'observed',
    url: 'https://nasstatus.faa.gov/', expires: Date.now() + 15 * 60e3, props,
  });
  const mine = (tag: string) => xmlAll(xml, tag).filter((x) => xmlText(x.inner, 'ARPT') === arpt).map((x) => x.inner);
  for (const x of mine('Ground_Delay')) {
    const avg = xmlText(x, 'Avg'), max = xmlText(x, 'Max'), why = cap(xmlText(x, 'Reason'));
    add('gdp', `${place}: ground delay program, averaging ${avg}`, `Arrivals are being held at their origin because of ${why}. Longest delays ${max}.`, mins(avg) >= 60 ? 3 : 2, { minutes: mins(avg), reason: why });
  }
  for (const x of mine('Program')) {
    const why = cap(xmlText(x, 'Reason')), end = xmlText(x, 'End_Time');
    add('stop', `${place}: ground stop`, `Flights to ${place} are held on the ground because of ${why}${end ? `, until ${end}` : ''}.`, 3, { reason: why, until: end || undefined });
  }
  for (const x of mine('Delay')) {
    const ad = xmlAll(x, 'Arrival_Departure')[0]; if (!ad) continue;
    const type = (ad.attrs.Type ?? 'traffic').toLowerCase(), lo = xmlText(ad.inner, 'Min'), hi = xmlText(ad.inner, 'Max'), trend = xmlText(ad.inner, 'Trend').toLowerCase(), why = cap(xmlText(x, 'Reason'));
    add(type, `${place}: ${type} delays of ${lo} to ${hi}`, `Because of ${why}.${trend ? ` Trend: ${trend}.` : ''}`, mins(hi) >= 60 ? 2 : 1, { minutes: mins(hi), reason: why, trend });
  }
  for (const x of mine('Airport')) {
    const why = xmlText(x, 'Reason'); if (/CLSD TO\b/.test(why)) continue; // restrictions on some operators, not a closure
    add('closed', `${place} is closed`, plain(why, 200), 3, { until: xmlText(x, 'Reopen') || undefined });
  }
  return out;
}


/** `place` is how the airport is named in titles, "Detroit Metro" */
export function faa(place: string) {
  const a = AIRPORT; if (!a) throw new Error('city.json has no airport');
  const iata = a.iata, icao = a.icao;
  return defineAdapter([
    {
      id: 'faa-nas',
      intervalMs: 60e3,
      async poll(ctx) {
        const xml = await ctx.text('https://nasstatus.faa.gov/api/airport-status-information');
        if (!/<AIRPORT_STATUS_INFORMATION>/.test(xml)) throw new Error('unexpected NAS status response');
        ctx.setEvents(nasEvents(xml, iata, place, { lat: a.lat, lon: a.lon }));
      },
    },
  {
    id: 'pireps',
    intervalMs: 5 * 60e3,
    async poll(ctx) {
      // 204 (no body) is a valid "nothing reported"
      const s = await ctx.text(`https://aviationweather.gov/api/data/pirep?id=${icao}&distance=60&age=2&format=json`);
      const list = s.trim() ? (JSON.parse(s) as any[]) : [], seen = new Map<string, CityEvent>();
      const INT: Record<string, string> = { LGT: 'light', MOD: 'moderate', SEV: 'severe', EXTM: 'extreme', 'LGT-MOD': 'light to moderate', 'MOD-SEV': 'moderate to severe' };
      for (const p of list) {
        if (p.lat == null || p.lon == null) continue;
        const raw = String(p.rawOb ?? '').replace(/^.*?(?=[A-Z0-9]{3,4} U?UA )/, ''), what: string[] = [];
        for (const i of [1, 2]) {
          const tb = INT[p['tbInt' + i]], ic = INT[p['icgInt' + i]];
          if (tb) what.push(`${tb} ${p['tbType' + i] === 'LLWS' ? 'low-level wind shear' : p['tbType' + i] === 'CHOP' ? 'chop' : 'turbulence'}`);
          if (ic) what.push(`${ic} ${String(p['icgType' + i] || '').toLowerCase()} icing`.replace('  ', ' '));
        }
        if (/LLWS/.test(raw)) what.unshift('low-level wind shear');
        const uniq = [...new Set(what)]; if (!uniq.length) continue;
        const t = p.obsTime * 1000, sev = /severe|extreme/.test(uniq.join()) ? 2 : /LLWS|wind shear/.test(uniq.join()) || p.pirepType === 'Urgent PIREP' ? 1 : 0;
        const key = `${p.obsTime}:${raw.replace(/\W+/g, '').slice(0, 40)}`, fl = p.fltLvl ? ` at ${(p.fltLvl * 100).toLocaleString('en-US')} ft` : '';
        seen.set(key, {
          id: 'pireps:' + key, kind: 'weather-alert', source: 'pireps', title: `Pilot report: ${uniq.join(', ')}${fl}`, detail: `From ${p.acType || 'an aircraft'}. ${raw}`.slice(0, 260),
          lat: p.lat, lon: p.lon, t, start: t, end: t + 90 * 60e3, severity: sev as 0 | 1 | 2, basis: 'observed', expires: t + 2 * 3600e3, url: 'https://aviationweather.gov/', props: { altFt: p.fltLvl ? p.fltLvl * 100 : undefined, type: p.acType || undefined },
        });
      }
      ctx.setEvents([...seen.values()]);
    },
  },
  ]);
}
