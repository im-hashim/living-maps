import { describe, expect, it } from 'vitest';
import { alertEvents, reaches, ringOf, stormEvents } from '../us/nws.ts';
import { change, gauge, levels, trend } from '../us/coops.ts';
import { wait } from '../us/cbp.ts';
import { minutes, parse } from '../ca/cbsa.ts';
import { docks, feeds, stations, statuses } from '../gbfs.ts';
import { CITY } from '../../../shared/city.ts';

// Unit tests (UT-03, UT-04) for the shared feed factories. Inputs are small hand-made objects in each provider's
// documented shape, not recorded data, so they say nothing about what a provider sent on any day.
const c = CITY.center, inside = (dLat = 0, dLon = 0) => [c.lon + dLon, c.lat + dLat];

describe('NWS alerts', () => {
  const feature = (same: string[], geometry: any = null, extra: object = {}) => ({ geometry, properties: { id: 'urn:x:' + same.join(), status: 'Actual', messageType: 'Alert', event: 'Winter Storm Warning', areaDesc: 'Somewhere', severity: 'Moderate', certainty: 'Likely', sent: '2026-12-19T10:00:00Z', ends: '2099-12-20T10:00:00Z', geocode: { SAME: same }, ...extra } });
  const place = { wfo: 'DTX', areas: ['MI'], counties: ['026163'] };
  it('keeps an alert for one of the city\'s counties and drops another county\'s', () => {
    const ev = alertEvents([feature(['026163']), feature(['026001'])], place, Date.parse('2026-12-19T11:00:00Z'));
    expect(ev.map((e) => e.id)).toEqual(['nws-alerts:urn:x:026163']);
    expect(ev[0].severity).toBe(1); expect(ev[0].title).toMatch(/^Winter storm warning until /); expect(ev[0].url).toBe('https://www.weather.gov/dtx/');
  });
  it('keeps a marine alert whose polygon reaches the box, though it names no county', () => {
    const ring = [inside(-0.01, -0.01), inside(-0.01, 0.01), inside(0.01, 0.01), inside(-0.01, -0.01)];
    expect(alertEvents([feature([], { type: 'Polygon', coordinates: [ring] }, { event: 'Small Craft Advisory' })], place, 0)).toHaveLength(1);
  });
  it('drops tests, cancellations and expired alerts', () => {
    expect(alertEvents([feature(['026163'], null, { status: 'Test' }), feature(['026163'], null, { messageType: 'Cancel' }), feature(['026163'], null, { ends: '2000-01-01T00:00:00Z' })], place)).toEqual([]);
  });
  it('reads polygon rings as [lat, lon] and tests overlap by bounding box', () => {
    expect(ringOf({ type: 'Polygon', coordinates: [[[-83, 42], [-82, 43]]] })).toEqual([[42, -83], [43, -82]]);
    const b = { south: 42, west: -84, north: 43, east: -83 };
    expect(reaches([[42.5, -83.5]], b)).toBe(true); expect(reaches([[44, -83.5]], b)).toBe(false); expect(reaches(undefined, b)).toBe(false);
  });
  it('turns a storm report into a plain sentence and keeps only its office', () => {
    const f = (wfo: string) => ({ geometry: { coordinates: inside() }, properties: { wfo, valid: '2026-12-19T10:00:00Z', type: 'S', typetext: 'SNOW', magf: 6, unit: 'INCH', city: '2 N SOMEWHERE', remark: '' } });
    const ev = stormEvents([f('DTX'), f('GRR')], 'DTX');
    expect(ev).toHaveLength(1); expect(ev[0].title).toBe('Snow 6 in reported in SOMEWHERE');
  });
});

describe('Great Lakes water levels (no tide)', () => {
  const rows = levels({ data: [{ t: '2026-12-19 10:00', v: '0.70' }, { t: '2026-12-19 10:30', v: '0.71' }, { t: '2026-12-19 11:00', v: '0.76' }, { t: 'bad', v: 'x' }] });
  it('parses CO-OPS rows and drops bad ones', () => expect(rows.map((r) => r.v)).toEqual([0.7, 0.71, 0.76]));
  it('measures change against the reading an hour before', () => { expect(change(rows)).toBeCloseTo(0.06, 6); expect(trend(0.06)).toBe('rising'); expect(trend(0.01)).toBe('steady'); });
  it('makes a gauge with the datum named and no tide', () => {
    const g = gauge('water-levels', { station: 1, label: 'Gauge', lat: c.lat, lon: c.lon }, rows)!;
    expect(g.props!.readings).toEqual([{ name: 'Water level', value: 0.76, unit: 'm above low water datum' }, { name: 'Change', value: 0.06, unit: 'm an hour' }]);
    expect(gauge('x', { station: 1, label: 'g', lat: 0, lon: 0 }, [])).toBeUndefined();
  });
});

describe('border waits', () => {
  const lane = (operational_status: string, delay_minutes: string) => ({ update_time: '', operational_status, delay_minutes, lanes_open: '2' });
  it('reads CBP minutes and leaves closed lanes empty', () => { expect(wait(lane('no delay', '0'))).toBe(0); expect(wait(lane('delay', '25'))).toBe(25); expect(wait(lane('Lanes Closed', ''))).toBeUndefined(); });
  it('reads CBSA wording and its ;; table', () => {
    expect(minutes('No delay')).toBe(0); expect(minutes('1 hour 5 min')).toBe(65); expect(minutes('--')).toBeUndefined();
    const csv = 'Office;;Location;;Updated;;Commercial;;x;;Travellers\nAmbassador Bridge;;Windsor;;2026-12-19 10:00 EST;;10 min;;x;;No delay\nElsewhere;;X;;2026-12-19 10:00 EST;;1 min;;x;;2 min';
    expect(parse(csv, { 'Ambassador Bridge': { label: 'A', lat: 0, lon: 0 } }).map((r) => [r.office, r.commercial, r.travellers])).toEqual([['Ambassador Bridge', '10 min', 'No delay']]);
  });
});

describe('GBFS 1 to 3', () => {
  it('finds the feeds in gbfs.json of either shape', () => {
    expect(feeds({ data: { en: { feeds: [{ name: 'station_status', url: 'https://a/s' }] } } })).toEqual({ station_status: 'https://a/s' });
    expect(feeds({ data: { feeds: [{ name: 'station_information', url: 'https://a/i' }] } })).toEqual({ station_information: 'https://a/i' });
  });
  it('reads version 3 names, vehicle counts and ISO times, and version 2 bikes', () => {
    const info = stations({ data: { stations: [{ station_id: 1, name: [{ text: 'Campus Martius', language: 'en' }], lat: c.lat, lon: c.lon, capacity: 15 }, { station_id: 'far', name: 'Far', lat: 0, lon: 0 }] } });
    expect(info[0]).toEqual({ id: '1', name: 'Campus Martius', lat: c.lat, lon: c.lon, capacity: 15 });
    const v3 = statuses({ data: { stations: [{ station_id: '1', num_vehicles_available: 4, num_docks_available: 11, vehicle_types_available: [{ vehicle_type_id: 'ebike', count: 1 }, { vehicle_type_id: 'classic', count: 3 }], is_installed: true, is_renting: true, is_returning: true, last_reported: '2026-12-19T10:00:00Z' }] } });
    expect(v3.get('1')).toMatchObject({ bikes: 4, ebikes: 1, docks: 11, t: Date.parse('2026-12-19T10:00:00Z') });
    const v2 = statuses({ data: { stations: [{ station_id: '1', num_bikes_available: 2, num_ebikes_available: 0, num_docks_available: 5, is_installed: 1, is_renting: 1, is_returning: 0, last_reported: 1766138400 }] } });
    const d = docks('mogo', info, v2, 1, 'https://example.org/', Date.parse('2026-12-20T00:00:00Z'));
    expect(d).toHaveLength(1); expect(d[0].props).toMatchObject({ bikes: 2, docks: 5, status: 'Rentals only' });
  });
});

import { station as metarStation } from '../metar.ts';
import { station as aqStation } from '../openaq.ts';

describe('METAR and OpenAQ', () => {
  it('turns a METAR into readings in metric, from knots and statute miles', () => {
    const e = metarStation({ icaoId: 'VOHS', name: 'Hyderabad Intl', lat: 17.24, lon: 78.43, obsTime: 1766120400, temp: 24, dewp: 12, wspd: 10, visib: '6+', altim: 1015, rawOb: 'VOHS 190500Z 09010KT 6000 NSC 24/12 Q1015' });
    expect(e).toMatchObject({ id: 'metar:VOHS', basis: 'observed', t: 1766120400000 });
    expect(e.props!.readings).toEqual([{ name: 'Temperature', value: 24, unit: '°C' }, { name: 'Dew point', value: 12, unit: '°C' }, { name: 'Wind', value: 5.14, unit: 'm/s' }, { name: 'Visibility', value: 9.66, unit: 'km' }, { name: 'Pressure', value: 1015, unit: 'hPa' }]);
  });
  it('shows an OpenAQ station\'s current pollutants in a fixed order and drops old or negative values', () => {
    const now = Date.parse('2026-12-19T10:00:00Z');
    const loc = { id: 7, name: 'Zoo Park', coordinates: { latitude: 17.35, longitude: 78.45 }, provider: { name: 'CPCB' }, sensors: [{ id: 1, parameter: { name: 'pm10', units: 'µg/m³' } }, { id: 2, parameter: { name: 'pm25', units: 'µg/m³' } }, { id: 3, parameter: { name: 'no2', units: 'µg/m³' } }, { id: 4, parameter: { name: 'temperature', units: 'c' } }] };
    const e = aqStation(loc, [{ sensorsId: 1, value: 80, datetime: { utc: '2026-12-19T09:00:00Z' } }, { sensorsId: 2, value: 40, datetime: { utc: '2026-12-19T09:00:00Z' } }, { sensorsId: 3, value: -1, datetime: { utc: '2026-12-19T09:00:00Z' } }, { sensorsId: 4, value: 25, datetime: { utc: '2026-12-19T09:00:00Z' } }], now)!;
    expect((e.props!.readings as { name: string }[]).map((r) => r.name)).toEqual(['PM2.5', 'PM10']);
    expect(aqStation(loc, [{ sensorsId: 2, value: 40, datetime: { utc: '2026-12-18T09:00:00Z' } }], now)).toBeUndefined();
  });
});

import { latest as usgsLatest, gauge as usgsGauge } from '../us/usgs.ts';

describe('USGS river gauges', () => {
  it('converts gage height in feet and discharge in cubic feet a second, and keeps the newest time', () => {
    const l = usgsLatest([
      { properties: { parameter_code: '00065', value: '3.5', unit_of_measure: 'ft', time: '2026-12-19T10:00:00Z' } },
      { properties: { parameter_code: '00060', value: 300, unit_of_measure: 'ft^3/s', time: '2026-12-19T10:15:00Z' } },
      { properties: { parameter_code: '00010', value: 4, unit_of_measure: 'degC', time: '2026-12-19T11:00:00Z' } },
    ]);
    expect(l.heightM).toBeCloseTo(1.0668, 4); expect(l.flowM3s).toBeCloseTo(8.495, 3); expect(l.t).toBe(Date.parse('2026-12-19T10:15:00Z'));
    expect(usgsGauge('rivers', { site: '1', label: 'R', lat: 0, lon: 0 }, l)!.props!.readings).toEqual([{ name: 'Gage height', value: 1.07, unit: 'm' }, { name: 'Flow', value: 8.5, unit: 'm³/s' }]);
    expect(usgsGauge('rivers', { site: '1', label: 'R', lat: 0, lon: 0 }, usgsLatest([]))).toBeUndefined();
  });
});
