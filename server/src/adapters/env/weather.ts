import { defineAdapter } from '../../core/adapter.ts';
import { CENTER } from '../../../../shared/model.ts';
import { CITY } from '../../../../shared/city.ts';

/**
 * Current weather anywhere, observed: the METAR of the airport nearest the city's centre, from NOAA's Aviation Weather
 * Center (public domain, worldwide, no key, no shared daily limit). It is what makes the sky, cloud, rain and snow in
 * the scene follow the real ones. A city with a weather service of its own writes a feed with this same name in its
 * folder, and that one is used instead (Boston does, with the National Weather Service station at Logan).
 */
type Wx = 'clear' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'sleet' | 'thunder';
export interface Cloud { cover: string; base?: number | null }
export interface Metar { icaoId: string; name?: string; lat: number; lon: number; obsTime: number; temp?: number | null; dewp?: number | null; wdir?: number | string | null; wspd?: number | null; wgst?: number | null; visib?: number | string | null; altim?: number | null; wxString?: string | null; cover?: string | null; clouds?: Cloud[] | null }

const KT = 0.514444, FT = 0.3048, SM = 1609.344;
const COVER: Record<string, number> = { SKC: 0, CLR: 0, NSC: 0, NCD: 0, CAVOK: 0, FEW: 0.19, SCT: 0.44, BKN: 0.75, OVC: 1, OVX: 1, VV: 1 };
const WORDS: Record<Wx, string> = { clear: 'Clear', cloudy: 'Cloudy', fog: 'Fog', rain: 'Rain', snow: 'Snow', sleet: 'Sleet', thunder: 'Thunderstorm' };
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const r = (v: number | undefined, n = 1) => (v === undefined ? undefined : Math.round(v * 10 ** n) / 10 ** n);

/** present weather ("-SN BR", "+TSRA", "FZDZ") → what the scene draws, and a rough rate in mm an hour */
export function present(wx: string, visM?: number): { wx: Wx | null; precip: number; snow: number } {
  const s = ` ${wx.toUpperCase()} `, heavy = /\s\+/.test(s), light = /\s-/.test(s), k = heavy ? 2.5 : light ? 0.3 : 1;
  if (/TS/.test(s)) return { wx: 'thunder', precip: 6 * k, snow: 0 };
  if (/FZ(RA|DZ)|PL|IP|GS|GR/.test(s)) return { wx: 'sleet', precip: 2 * k, snow: 0 };
  if (/SN|SG/.test(s)) return { wx: 'snow', precip: 1 * k, snow: 3 * k };
  if (/RA|DZ|SH/.test(s)) return { wx: 'rain', precip: (/DZ/.test(s) && !/RA/.test(s) ? 0.5 : 3) * k, snow: 0 };
  if (/FG/.test(s) || (/BR|HZ|FU|DU|SA/.test(s) && visM !== undefined && visM < 1000)) return { wx: 'fog', precip: 0, snow: 0 };
  return { wx: null, precip: 0, snow: 0 };
}
/** cloud layers → total cover, and by height (low under 2 km, high over 6 km) */
export function clouds(list: Cloud[] = [], cover?: string | null) {
  const out = { cloud: COVER[cover ?? ''] ?? 0, low: 0, mid: 0, high: 0 };
  for (const c of list) {
    const f = COVER[c.cover] ?? 0, base = (num(c.base) ?? 0) * FT; out.cloud = Math.max(out.cloud, f);
    if (base < 2000) out.low = Math.max(out.low, f); else if (base < 6000) out.mid = Math.max(out.mid, f); else out.high = Math.max(out.high, f);
  }
  return out;
}
/** relative humidity from temperature and dew point (Magnus) */
const rh = (t?: number, d?: number) => (t === undefined || d === undefined ? undefined : 100 * Math.exp((17.625 * d) / (243.04 + d) - (17.625 * t) / (243.04 + t)));

/** one METAR → the weather the scene and the page read */
export function fromMetar(m: Metar) {
  const vis = typeof m.visib === 'string' ? (m.visib.endsWith('+') ? 16000 : parseFloat(m.visib) * SM) : num(m.visib) === undefined ? undefined : (m.visib as number) * SM;
  const visM = vis === undefined || !Number.isFinite(vis) ? undefined : Math.min(vis, 16000), c = clouds(m.clouds ?? [], m.cover), p = present(m.wxString ?? '', visM);
  const wx: Wx = p.wx ?? (c.cloud >= 0.6 ? 'cloudy' : 'clear');
  const out = {
    tempC: r(num(m.temp)), dewC: r(num(m.dewp)), humidity: r(rh(num(m.temp), num(m.dewp)), 0),
    windMps: r(num(m.wspd) === undefined ? undefined : (m.wspd as number) * KT), windDir: num(m.wdir), gustMps: r(num(m.wgst) === undefined ? undefined : (m.wgst as number) * KT),
    pressureHpa: r(num(m.altim)), visibilityM: r(visM, 0), cloud: r(c.cloud, 2), cloudLow: r(c.low, 2), cloudMid: r(c.mid, 2), cloudHigh: r(c.high, 2),
    precipMmH: p.precip ? r(p.precip, 1) : 0, rainMmH: p.wx === 'rain' || p.wx === 'thunder' ? r(p.precip, 1) : 0, snowMmH: p.snow ? r(p.snow, 1) : 0,
    text: WORDS[wx], wx, station: m.icaoId, sources: [`NOAA Aviation Weather Center (METAR ${m.icaoId}${m.name ? ', ' + m.name : ''})`],
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined && v !== null));
}
/** the freshest report from the station nearest the centre; a report over three hours old is not used */
export function nearest(list: Metar[], lat: number, lon: number, now: number) {
  const k = Math.cos((lat * Math.PI) / 180), d = (m: Metar) => Math.hypot(m.lat - lat, (m.lon - lon) * k);
  return list.filter((m) => num(m.lat) !== undefined && num(m.lon) !== undefined && m.obsTime && now - m.obsTime * 1000 < 3 * 3600e3).sort((a, b) => d(a) - d(b))[0] ?? null;
}

const b = CITY.bounds;
export default defineAdapter({
  id: 'weather-now',
  intervalMs: 10 * 60e3,
  staleAfterMs: 3 * 3600e3,
  async poll(ctx) {
    let m: Metar | null = null;
    for (const pad of [0.3, 1.5]) {
      const box = [b.south - pad, b.west - pad, b.north + pad, b.east + pad].map((v) => v.toFixed(2)).join(',');
      const s = await ctx.text(`https://aviationweather.gov/api/data/metar?bbox=${box}&format=json`);
      m = nearest(s.trim() ? JSON.parse(s) : [], CENTER.lat, CENTER.lon, Date.now());
      if (m) break;
    }
    if (!m) throw new Error('no airport weather report near the city in the last three hours');
    ctx.env('weather', fromMetar(m), m.obsTime * 1000, 'observed');
  },
});
