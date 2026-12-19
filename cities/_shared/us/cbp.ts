import { defineAdapter, localTime } from '../../../server/src/core/adapter.ts';
import { readings } from '../../../server/src/adapters/env/_readings.ts';

/**
 * Waits to enter the U.S. at land crossings, from CBP's border wait times (public domain). From the Windsor-Essex fork
 * (github.com/anshuldotsite/living-windsor-essex, cities/windsor-essex/adapters/roads/cbp.ts, MIT), with the crossings
 * passed in so any border city can use it. CBP's network has refused data-centre addresses; CBP_URL can point at a
 * relay that serves the same JSON.
 */
export interface Crossing { label: string; lat: number; lon: number }
interface Lane { update_time: string; operational_status: string; delay_minutes: string; lanes_open: string }
export interface Port { port_number: string; date: string; time: string; port_status: string; commercial_vehicle_lanes: { standard_lanes: Lane }; passenger_vehicle_lanes: { standard_lanes: Lane } }

/** minutes of wait, undefined when the lanes are closed or there is no number */
export function wait(l: Lane | undefined): number | undefined {
  if (!l || /closed|n\/a/i.test(l.operational_status) || l.delay_minutes === '') return undefined;
  const n = +l.delay_minutes; return Number.isFinite(n) ? n : undefined;
}
/** "12/13/2026" and "At 8:00 pm EST" to epoch ms in the city's time; falls back to the table's own time */
export function when(p: Port): number | undefined {
  const d = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(p.date); if (!d) return undefined;
  const u = /(\d{1,2}):(\d{2})\s*(am|pm)/i.exec(p.passenger_vehicle_lanes?.standard_lanes?.update_time ?? '');
  const hm = u ? `${String((+u[1] % 12) + (/pm/i.test(u[3]) ? 12 : 0)).padStart(2, '0')}:${u[2]}` : p.time.slice(0, 5);
  return localTime(`${d[3]}-${d[1]}-${d[2]} ${hm}`);
}

export function cbpWaits(crossings: Record<string, Crossing>) {
  return defineAdapter({
    id: 'border-cbp',
    intervalMs: 5 * 60e3,
    staleAfterMs: 90 * 60e3,
    optional: ['CBP_URL'],
    async poll(ctx) {
      const ports = (await ctx.json<Port[]>(ctx.secret('CBP_URL') || 'https://bwt.cbp.gov/api/bwtnew')).filter((p) => crossings[p.port_number]);
      if (!ports.length) throw new Error('none of the crossings is in the CBP table');
      ctx.setEntities(ports.map((p) => {
        const c = crossings[p.port_number], pv = p.passenger_vehicle_lanes?.standard_lanes, cv = p.commercial_vehicle_lanes?.standard_lanes;
        const car = wait(pv), truck = wait(cv), open = p.port_status === 'Open';
        return {
          id: `border-cbp:${p.port_number}`, kind: 'sign', source: 'border-cbp', basis: 'observed', label: `${c.label}, into the U.S.`, lat: c.lat, lon: c.lon, t: when(p) ?? Date.now(),
          props: {
            readings: readings([['Cars', car, 'min'], ['Car lanes open', pv?.lanes_open ? +pv.lanes_open : undefined, ''], ['Trucks', truck, 'min']]),
            status: !open ? p.port_status : car === 0 ? 'No delay' : car != null ? `${car} min for cars` : 'Car lanes closed', url: 'https://bwt.cbp.gov/',
          },
        };
      }));
    },
  });
}
