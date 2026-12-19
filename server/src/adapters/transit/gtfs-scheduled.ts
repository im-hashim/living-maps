import { defineAdapter, localDate, localOffsetMs } from '../../core/adapter.ts';
import { inBounds, type Entity } from '../../../../shared/model.ts';
import { CITY } from '../../../../shared/city.ts';
import { gtfsRoutes, type GtfsRoute } from './_gtfs.ts';
import { buildSchedule, placeAll, type Placed, type Schedule } from './_schedule.ts';
import { kindOf } from './gtfs-rt.ts';

/**
 * Buses and trains from agencies that publish a timetable (static GTFS) and no realtime feed. A city lists them in
 * city.json "transit" with "gtfs" and no "vehicles"; each becomes a feed, transit-<id>, like a realtime one. Vehicles
 * are where the timetable puts them, so every one is marked `basis: 'scheduled'` and says so on its card.
 *
 * The zip is read once a day; the day's trips, and the previous day's that run past midnight, are kept as typed arrays,
 * and each tick only interpolates. `max` (600 by default) caps the vehicles shown, rail first.
 */
export const ymd = (t: number) => localDate(t).replace(/-/g, '');
/** seconds after the city's local midnight */
export const secOfDay = (t: number) => Math.floor(((t + localOffsetMs(t)) / 1000) % 86400);
/** rail before buses, then in timetable order, at most `max` */
export function pick<T extends { rail: boolean }>(list: T[], max: number): T[] {
  return list.length <= max ? list : [...list.filter((x) => x.rail), ...list.filter((x) => !x.rail)].slice(0, max);
}

export default (CITY.transit ?? []).filter((f): f is typeof f & { gtfs: string } => !f.vehicles && !!f.gtfs).map((f) => {
  const id = 'transit-' + f.id, max = f.max ?? 600;
  let today: Schedule | undefined, yesterday: Schedule | undefined, routes: Record<string, GtfsRoute> = {};
  return defineAdapter({
    id,
    intervalMs: 15e3,
    staleAfterMs: 120e3,
    async poll(ctx) {
      const now = Date.now(), day = ymd(now);
      if (today?.day !== day) {
        const zip = await ctx.buffer(f.gtfs, { timeoutMs: 120e3, maxBytes: 300e6 });
        routes = gtfsRoutes(zip);
        // keep yesterday's built trips if they are the ones we already have, so midnight costs one build, not two
        yesterday = today?.day === ymd(now - 864e5) ? today : buildSchedule(zip, ymd(now - 864e5));
        today = buildSchedule(zip, day);
        ctx.log(`${f.name}: ${today.trips.length} trips today`);
      }
      const sec = secOfDay(now), placed: (Placed & { rail: boolean })[] = [];
      for (const [sc, s] of [[today, sec], [yesterday!, sec + 86400]] as const) for (const p of placeAll(sc, s)) {
        if (!inBounds(p.lat, p.lon, 0.05)) continue;
        placed.push({ ...p, rail: kindOf(routes[p.trip.route]?.type) !== 'bus' });
      }
      ctx.setEntities(pick(placed, max).map((p): Entity => {
        const r = routes[p.trip.route], kind = kindOf(r?.type), short = r?.short ?? p.trip.route, name = r?.name || short;
        return {
          id: `${id}:${p.trip.id}`, kind, source: id, basis: 'scheduled', label: p.rail ? name || f.name : short || f.name,
          lat: p.lat, lon: p.lon, heading: p.bearing, t: now, expires: now + 60e3,
          props: { route: p.rail ? p.trip.route : short, routeName: name || undefined, agency: f.name, color: r?.color, trip: p.trip.id, to: p.trip.head || undefined, status: 'Timetable position, not GPS' },
        };
      }));
    },
  });
});
