import { describe, expect, it } from 'vitest';
import { clouds, fromMetar, nearest, present, type Metar } from '../server/src/adapters/env/weather.ts';

const base: Metar = { icaoId: 'KDTW', name: 'Detroit Metro', lat: 42.21, lon: -83.35, obsTime: 1_766_160_000, temp: -3.3, dewp: -6.1, wdir: 270, wspd: 14, wgst: 24, visib: '10+', altim: 1016.6, wxString: '-SN', cover: 'OVC', clouds: [{ cover: 'BKN', base: 1800 }, { cover: 'OVC', base: 3500 }] };

describe('weather from an airport report', () => {
  it('reads snow, wind, cloud and visibility as the scene wants them', () => {
    const w = fromMetar(base) as any;
    expect(w).toMatchObject({ tempC: -3.3, wx: 'snow', text: 'Snow', windDir: 270, cloud: 1, cloudLow: 1, visibilityM: 16000, station: 'KDTW' });
    expect(w.windMps).toBeCloseTo(7.2, 1); expect(w.gustMps).toBeCloseTo(12.3, 1); expect(w.snowMmH).toBeGreaterThan(0); expect(w.humidity).toBeGreaterThan(70);
    expect(w.sources[0]).toMatch(/NOAA Aviation Weather Center/);
  });
  it('tells thunder, freezing rain, drizzle and fog apart, with heavier rates for +', () => {
    expect(present('+TSRA').wx).toBe('thunder'); expect(present('FZDZ').wx).toBe('sleet'); expect(present('-DZ').wx).toBe('rain');
    expect(present('+RA').precip).toBeGreaterThan(present('-RA').precip);
    expect(present('BR', 600).wx).toBe('fog'); expect(present('BR', 5000).wx).toBeNull(); expect(present('').wx).toBeNull();
  });
  it('takes the most cover of any layer, and sorts layers by height', () => {
    expect(clouds([{ cover: 'FEW', base: 25000 }], 'FEW')).toEqual({ cloud: 0.19, low: 0, mid: 0, high: 0.19 });
    expect(clouds([], 'CAVOK').cloud).toBe(0);
    expect((fromMetar({ ...base, wxString: '', cover: 'CLR', clouds: [] }) as any).wx).toBe('clear');
  });
  it('uses the nearest station with a report from the last three hours', () => {
    const now = base.obsTime * 1000, far = { ...base, icaoId: 'KPTK', lat: 42.66, lon: -83.42 }, old = { ...base, icaoId: 'KDET', lat: 42.41, lon: -83.01, obsTime: base.obsTime - 4 * 3600 };
    expect(nearest([far, base, old], 42.33, -83.05, now)?.icaoId).toBe('KDTW');
    expect(nearest([old], 42.33, -83.05, now)).toBeNull();
  });
});
