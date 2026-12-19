import { unzip, type GtfsRoute } from './_gtfs.ts';

/**
 * Vehicles placed by timetable, for agencies that publish a static GTFS and no realtime feed (Hyderabad Metro, TGSRTC,
 * MMTS). The day's trips are built once from the zip into flat typed arrays; each tick then finds, for every trip
 * running now, the two stops it is between and places it along the straight line from one to the other. The renderer
 * snaps vehicles onto their baked lines, so the line between stops only has to be near the track.
 *
 * Positions made this way are what the timetable says, not where a vehicle is: callers mark them `basis: 'scheduled'`.
 */
export interface Trip {
  id: string; route: string; head: string;
  /** stop index into Schedule.lat/lon, in order */
  s: Int32Array;
  /** arrival and departure at each stop, seconds after midnight of the service day: [a0, d0, a1, d1, ...] */
  t: Int32Array;
}
export interface Schedule { day: string; lat: Float64Array; lon: Float64Array; trips: Trip[] }
export interface Placed { trip: Trip; lat: number; lon: number; bearing?: number; at?: number; next?: number }

/** "25:10:00" to seconds; NaN when blank */
export function secs(v: string | undefined): number {
  if (!v) return NaN; const m = /^\s*(\d+):(\d{2}):(\d{2})/.exec(v); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : NaN;
}

/** One CSV file to rows of the asked columns, without making an object per row (stop_times.txt can be millions of lines). */
export function columns(text: string, want: string[]): string[][] {
  const lines = text.split(/\r?\n/), head = (lines[0] ?? '').replace(/^\uFEFF/, '').split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const at = want.map((w) => head.indexOf(w)), out: string[][] = [];
  for (let i = 1; i < lines.length; i++) {
    const l = lines[i]; if (!l) continue;
    const c = l.includes('"') ? quoted(l) : l.split(',');
    out.push(at.map((k) => (k < 0 ? '' : (c[k] ?? '').trim())));
  }
  return out;
}
function quoted(l: string): string[] {
  const o: string[] = []; let f = '', q = false;
  for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"') { if (l[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; } else if (ch === '"') q = true; else if (ch === ',') { o.push(f); f = ''; } else f += ch; }
  o.push(f); return o;
}

/** service_ids that run on a day ("20261219"), from calendar.txt and calendar_dates.txt */
export function services(calendar: string, dates: string, day: string): Set<string> {
  const y = +day.slice(0, 4), m = +day.slice(4, 6), d = +day.slice(6, 8), wd = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const on = new Set<string>();
  for (const [id, start, end, run] of columns(calendar, ['service_id', 'start_date', 'end_date', wd])) if (run === '1' && start <= day && day <= end) on.add(id);
  for (const [id, date, type] of columns(dates, ['service_id', 'date', 'exception_type'])) if (date === day) { if (type === '1') on.add(id); else if (type === '2') on.delete(id); }
  return on;
}

/** Fill blank times (stops that are not timepoints) by interpolating between the known ones; false if a trip has fewer than two. */
function fill(t: number[]): boolean {
  const known = t.map((v, i) => [i, v] as const).filter(([, v]) => Number.isFinite(v));
  if (known.length < 2) return false;
  for (let k = 0; k + 1 < known.length; k++) { const [i, a] = known[k], [j, b] = known[k + 1]; for (let x = i + 1; x < j; x++) t[x] = a + ((b - a) * (x - i)) / (j - i); }
  for (let x = 0; x < known[0][0]; x++) t[x] = known[0][1];
  for (let x = known.at(-1)![0] + 1; x < t.length; x++) t[x] = known.at(-1)![1];
  return true;
}

/** Build the trips that run on `day` from a GTFS zip. `keep` can drop routes (for example by route_type) before stop_times is read. */
export function buildSchedule(zip: Buffer, day: string, keep: (route: GtfsRoute & { id: string }) => boolean = () => true): Schedule {
  const f = unzip(zip, ['routes.txt', 'trips.txt', 'stops.txt', 'stop_times.txt', 'calendar.txt', 'calendar_dates.txt', 'frequencies.txt'], 1e9);
  const on = services(f['calendar.txt'] ?? '', f['calendar_dates.txt'] ?? '', day);
  const routeOk = new Set(columns(f['routes.txt'] ?? '', ['route_id', 'route_short_name', 'route_long_name', 'route_type']).filter(([id, short, name, type]) => keep({ id, short, name: name || short, type: type === '' ? undefined : +type })).map(([id]) => id));
  const tripOf = new Map<string, { route: string; head: string }>();
  for (const [id, route, service, head] of columns(f['trips.txt'] ?? '', ['trip_id', 'route_id', 'service_id', 'trip_headsign'])) if (on.has(service) && routeOk.has(route)) tripOf.set(id, { route, head });
  const stopIx = new Map<string, number>(), lat: number[] = [], lon: number[] = [];
  for (const [id, la, lo] of columns(f['stops.txt'] ?? '', ['stop_id', 'stop_lat', 'stop_lon'])) { if (la === '' || lo === '') continue; stopIx.set(id, lat.length); lat.push(+la); lon.push(+lo); }
  // rows of the trips that run today, grouped by trip
  const rows = new Map<string, [seq: number, stop: number, arr: number, dep: number][]>();
  for (const [trip, arr, dep, stop, seq] of columns(f['stop_times.txt'] ?? '', ['trip_id', 'arrival_time', 'departure_time', 'stop_id', 'stop_sequence'])) {
    if (!tripOf.has(trip)) continue; const s = stopIx.get(stop); if (s == null) continue;
    let r = rows.get(trip); if (!r) rows.set(trip, (r = []));
    r.push([+seq, s, secs(arr || dep), secs(dep || arr)]);
  }
  const freq = new Map<string, [start: number, end: number, headway: number][]>();
  for (const [trip, a, b, h] of columns(f['frequencies.txt'] ?? '', ['trip_id', 'start_time', 'end_time', 'headway_secs'])) if (tripOf.has(trip) && +h > 0) (freq.get(trip) ?? freq.set(trip, []).get(trip)!).push([secs(a), secs(b), +h]);
  const trips: Trip[] = [];
  for (const [id, r] of rows) {
    if (r.length < 2) continue;
    r.sort((a, b) => a[0] - b[0]);
    const arr = r.map((x) => x[2]), dep = r.map((x) => x[3]);
    if (!fill(arr) || !fill(dep)) continue;
    const s = Int32Array.from(r, (x) => x[1]), base = new Int32Array(r.length * 2);
    for (let i = 0; i < r.length; i++) { base[2 * i] = Math.round(arr[i]); base[2 * i + 1] = Math.max(Math.round(dep[i]), Math.round(arr[i])); }
    const { route, head } = tripOf.get(id)!, fr = freq.get(id);
    if (!fr) { trips.push({ id, route, head, s, t: base }); continue; }
    // a frequency-based trip is a pattern: one run starts every headway between start and end, keeping its own spacing
    for (const [a, b, h] of fr) for (let start = a; start < b; start += h) {
      const t = base.map((v) => v - base[0] + start);
      trips.push({ id: `${id}@${start}`, route, head, s, t });
    }
  }
  return { day, lat: Float64Array.from(lat), lon: Float64Array.from(lon), trips };
}

const R = Math.PI / 180;
const heading = (la1: number, lo1: number, la2: number, lo2: number) => { const y = Math.sin((lo2 - lo1) * R) * Math.cos(la2 * R), x = Math.cos(la1 * R) * Math.sin(la2 * R) - Math.sin(la1 * R) * Math.cos(la2 * R) * Math.cos((lo2 - lo1) * R); return (Math.atan2(y, x) / R + 360) % 360; };

/** Where each trip running at `sec` seconds after the service day's midnight is, by its timetable. */
export function placeAll(sc: Schedule, sec: number): Placed[] {
  const out: Placed[] = [];
  for (const trip of sc.trips) {
    const t = trip.t, n = trip.s.length;
    if (sec < t[0] || sec > t[2 * n - 1]) continue;
    // binary search: the last stop whose arrival is at or before sec
    let lo = 0, hi = n - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (t[2 * mid] <= sec) lo = mid; else hi = mid - 1; }
    const i = lo, a = trip.s[i];
    if (sec <= t[2 * i + 1] || i === n - 1) { out.push({ trip, lat: sc.lat[a], lon: sc.lon[a], at: a, next: i + 1 < n ? trip.s[i + 1] : undefined, bearing: i + 1 < n ? heading(sc.lat[a], sc.lon[a], sc.lat[trip.s[i + 1]], sc.lon[trip.s[i + 1]]) : undefined }); continue; }
    const b = trip.s[i + 1], span = t[2 * i + 2] - t[2 * i + 1], k = span > 0 ? (sec - t[2 * i + 1]) / span : 1;
    out.push({ trip, lat: sc.lat[a] + (sc.lat[b] - sc.lat[a]) * k, lon: sc.lon[a] + (sc.lon[b] - sc.lon[a]) * k, next: b, bearing: heading(sc.lat[a], sc.lon[a], sc.lat[b], sc.lon[b]) });
  }
  return out;
}
