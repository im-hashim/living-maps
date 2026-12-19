import { describe, expect, it } from 'vitest';
import { deflateRawSync } from 'node:zlib';
import { buildSchedule, columns, placeAll, secs, services } from '../server/src/adapters/transit/_schedule.ts';
import { pick } from '../server/src/adapters/transit/gtfs-scheduled.ts';
import { unzip } from '../server/src/adapters/transit/_gtfs.ts';

/** A zip of text files, deflated, in the layout _gtfs.ts reads (no zip64, no data descriptors). */
function zip(files: Record<string, string>): Buffer {
  const local: Buffer[] = [], central: Buffer[] = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const body = deflateRawSync(Buffer.from(text)), n = Buffer.from(name);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(8, 8); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(text.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(8, 10); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(text.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    local.push(h, n, body); central.push(c, n); off += 30 + n.length + body.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...local, cd, end]);
}

// A made-up three-station metro line and one bus route; the numbers are chosen to make the arithmetic plain.
const gtfs = (prefix = '') => zip({
  [prefix + 'routes.txt']: 'route_id,route_short_name,route_long_name,route_type\nRED,,Red Line,1\nB5,5K,,3\n',
  [prefix + 'stops.txt']: 'stop_id,stop_name,stop_lat,stop_lon\nA,A,17.0,78.0\nB,B,17.1,78.0\nC,C,17.2,78.1\n',
  [prefix + 'calendar.txt']: 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nWK,1,1,1,1,1,1,0,20260101,20271231\nSU,0,0,0,0,0,0,1,20260101,20271231\n',
  [prefix + 'calendar_dates.txt']: 'service_id,date,exception_type\nWK,20261225,2\n',
  [prefix + 'trips.txt']: 'route_id,service_id,trip_id,trip_headsign\nRED,WK,r1,C\nRED,SU,r2,C\nB5,WK,b1,"Depot, north"\nRED,WK,late,C\n',
  // r1: A 08:00 dwell 1 min, B 08:10 dwell 1 min, C 08:20.  b1: the middle time is blank (not a timepoint).  late: runs past midnight
  [prefix + 'stop_times.txt']: 'trip_id,arrival_time,departure_time,stop_id,stop_sequence\nr1,08:10:00,08:11:00,B,2\nr1,08:00:00,08:01:00,A,1\nr1,08:20:00,08:20:00,C,3\nr2,09:00:00,09:00:00,A,1\nr2,09:10:00,09:10:00,C,2\nb1,10:00:00,10:00:00,A,1\nb1,,,B,2\nb1,10:20:00,10:20:00,C,3\nlate,23:50:00,23:50:00,A,1\nlate,24:10:00,24:10:00,C,2\n',
  [prefix + 'frequencies.txt']: 'trip_id,start_time,end_time,headway_secs\n',
});

describe('timetable vehicles (UT-02)', () => {
  it('reads GTFS times past midnight and blank ones', () => { expect(secs('25:10:05')).toBe(90605); expect(secs('')).toBeNaN(); });
  it('reads columns without making objects, quotes included', () => expect(columns('a,b,c\n1,"x, y",3\n', ['c', 'b', 'z'])).toEqual([['3', 'x, y', '']]));
  it('runs weekday services on a Saturday, not on Christmas, and Sunday ones on Sunday', () => {
    const cal = 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nWK,1,1,1,1,1,1,0,20260101,20271231\nSU,0,0,0,0,0,0,1,20260101,20271231\n';
    const ex = 'service_id,date,exception_type\nWK,20261225,2\nSU,20261225,1\n';
    expect([...services(cal, ex, '20261219')]).toEqual(['WK']);
    expect([...services(cal, ex, '20261220')]).toEqual(['SU']);
    expect([...services(cal, ex, '20261225')]).toEqual(['SU']);
  });
  it('builds only the trips that run that day, with stops in sequence order', () => {
    const sc = buildSchedule(gtfs(), '20261219');
    expect(sc.trips.map((t) => t.id).sort()).toEqual(['b1', 'late', 'r1']);
    const r1 = sc.trips.find((t) => t.id === 'r1')!;
    expect([...r1.s]).toEqual([0, 1, 2]); expect([...r1.t]).toEqual([28800, 28860, 29400, 29460, 30000, 30000]);
  });
  it('puts a metro train between the right two stations, and at a station while it dwells', () => {
    const sc = buildSchedule(gtfs(), '20261219'), at = (s: number) => placeAll(sc, s).find((p) => p.trip.id === 'r1');
    expect(at(28800 - 1)).toBeUndefined();
    expect(at(28830)).toMatchObject({ lat: 17.0, lon: 78.0, at: 0 });                    // dwelling at A
    const mid = at(28860 + 270)!; expect(mid.lat).toBeCloseTo(17.05, 9); expect(mid.lon).toBeCloseTo(78.0, 9); expect(mid.bearing).toBeCloseTo(0, 3);  // half way A to B, heading north
    expect(at(29430)).toMatchObject({ lat: 17.1, at: 1 });                               // dwelling at B
    expect(at(30000)).toMatchObject({ lat: 17.2, lon: 78.1, at: 2 });                    // arrived at C
    expect(at(30001)).toBeUndefined();
  });
  it('keeps yesterday\'s late trip running after midnight, at 24:00 plus the time of day', () => {
    const sc = buildSchedule(gtfs(), '20261219'), p = placeAll(sc, 86400 + 300).find((x) => x.trip.id === 'late')!;
    expect(p.lat).toBeCloseTo(17.15, 6);  // 15 of the 20 minutes from A to C
  });
  it('interpolates a stop with no time between its neighbours', () => {
    const b1 = buildSchedule(gtfs(), '20261219').trips.find((t) => t.id === 'b1')!;
    expect(b1.t[2]).toBe(36600);
  });
  it('runs one trip per headway for a frequency-based pattern, keeping its spacing', () => {
    const z = zip({ 'routes.txt': 'route_id,route_type\nM,1\n', 'stops.txt': 'stop_id,stop_lat,stop_lon\nA,17,78\nB,17.1,78\n', 'calendar.txt': 'service_id,monday,tuesday,wednesday,thursday,friday,saturday,sunday,start_date,end_date\nS,1,1,1,1,1,1,1,20260101,20271231\n', 'trips.txt': 'route_id,service_id,trip_id\nM,S,p\n', 'stop_times.txt': 'trip_id,arrival_time,departure_time,stop_id,stop_sequence\np,00:00:00,00:00:00,A,1\np,00:06:00,00:06:00,B,2\n', 'frequencies.txt': 'trip_id,start_time,end_time,headway_secs\np,06:00:00,06:30:00,600\n' });
    const sc = buildSchedule(z, '20261219');
    expect(sc.trips.map((t) => [t.id, t.t[0], t.t[3]])).toEqual([['p@21600', 21600, 21960], ['p@22200', 22200, 22560], ['p@22800', 22800, 23160]]);
    expect(placeAll(sc, 22300).map((p) => p.trip.id)).toEqual(['p@22200']);
  });
  it('reads a zip whose files sit in a folder', () => expect(Object.keys(unzip(gtfs('feed/'), ['routes.txt', 'stops.txt'])).sort()).toEqual(['routes.txt', 'stops.txt']));
  it('shows rail first when there are more vehicles than the cap', () => {
    expect(pick([{ rail: false, n: 1 }, { rail: true, n: 2 }, { rail: false, n: 3 }], 2).map((x) => x.n)).toEqual([2, 1]);
    expect(pick([{ rail: false, n: 1 }], 5)).toHaveLength(1);
  });
});
