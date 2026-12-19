import { defineAdapter, localTime } from '../../../server/src/core/adapter.ts';
import { readings } from '../../../server/src/adapters/env/_readings.ts';

/**
 * Waits to enter Canada at land crossings, from the CBSA's published table (Open Government Licence – Canada). From the
 * Windsor-Essex fork (github.com/anshuldotsite/living-windsor-essex, cities/windsor-essex/adapters/roads/border.ts, MIT),
 * with the crossings passed in. The CBSA gives only the Canada-bound side.
 */
export interface Crossing { label: string; lat: number; lon: number }

/** minutes of wait, 0 for no delay, undefined when there is no number (closed, not applicable, "--") */
export function minutes(s: string): number | undefined {
  const t = s.trim().toLowerCase();
  if (t === 'no delay') return 0;
  const h = /(\d+)\s*h/.exec(t), m = /(\d+)\s*min/.exec(t);
  return h || m ? (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0) : undefined;
}
export interface Row { office: string; at?: number; commercial: string; travellers: string }
export function parse(csv: string, crossings: Record<string, Crossing>): Row[] {
  return csv.replace(/^\uFEFF/, '').split(/\r?\n/).slice(1).map((l) => l.split(';;').map((c) => c.trim()))
    .filter((c) => c.length >= 6 && crossings[c[0]])
    .map((c) => ({ office: c[0], at: localTime(c[2].replace(/\s+[A-Z]{3}$/, '')), commercial: c[3], travellers: c[5] }));
}

export function cbsaWaits(crossings: Record<string, Crossing>) {
  return defineAdapter({
    id: 'border-cbsa',
    intervalMs: 5 * 60e3,
    staleAfterMs: 90 * 60e3,
    async poll(ctx) {
      const rows = parse(await ctx.text('https://www.cbsa-asfc.gc.ca/bwt-taf/bwt-eng.csv'), crossings);
      if (!rows.length) throw new Error('none of the crossings is in the CBSA table');
      ctx.setEntities(rows.map((r) => {
        const c = crossings[r.office], car = minutes(r.travellers), truck = minutes(r.commercial);
        return {
          id: `border-cbsa:${r.office}`, kind: 'sign', source: 'border-cbsa', basis: 'observed', label: `${c.label}, into Canada`, lat: c.lat, lon: c.lon, t: r.at ?? Date.now(),
          props: { readings: readings([['Cars', car, 'min'], ['Trucks', truck, 'min']]), status: car === 0 ? 'No delay' : car != null ? `${car} min for cars` : r.travellers, url: 'https://www.cbsa-asfc.gc.ca/bwt-taf/menu-eng.html' },
        };
      }));
    },
  });
}
