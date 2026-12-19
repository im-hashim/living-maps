/**
 * The place this build shows. Everything that names it lives in cities/<id>/; the engine reads it here.
 * CITY=<id> picks the folder (boston when unset). The browser bundle and the tests get the file inlined by
 * Vite (`__CITY__`); the server reads it from disk.
 */
export interface Pose { x: number; z: number; dist: number; az: number; tilt: number }
export type RunwayPair = [a: string, alat: number, alon: number, b: string, blat: number, blon: number];
export interface City {
  /** format of this file; the engine refuses one it does not know */
  v: 1;
  /** folder name: lowercase letters, digits and hyphens */
  id: string;
  /** "Boston" */
  name: string;
  /** "Living Boston" */
  title: string;
  /** the wider area in words, "Greater Boston" */
  region: string;
  description: string;
  /** IANA time zone the city keeps */
  tz: string;
  /** origin of the local metric frame: x east and z south of here, in metres */
  center: { lat: number; lon: number };
  /** what is baked and what feeds are clipped to */
  bounds: { south: number; west: number; north: number; east: number };
  /** where ships are followed: [south, west, north, east]. Left out, the bounds are used. */
  sea?: [number, number, number, number];
  /** where aircraft are asked for: a point and a radius in nautical miles. Left out, the centre and 40. */
  air?: { lat: number; lon: number; nm: number };
  /** the main airport, for runway use and for telling an arrival from an overflight */
  airport?: {
    icao: string; iata: string; name: string; lat: number; lon: number;
    /** height drawn for aircraft on the ground here, metres */
    groundM?: number;
    /** GPS height minus sea-level height here (geoid undulation), metres */
    geoidM?: number;
    /** threshold coordinates of each runway's two ends (OurAirports publishes them) */
    runways?: RunwayPair[];
  };
  /**
   * Transit agencies that publish GTFS-realtime vehicle positions. Each becomes a feed named transit-<id>, with no code:
   * the engine reads `vehicles` every 15 seconds and `gtfs` (the agency's static GTFS zip) once a day for route names.
   * Each needs a source record of that name in the city's registry.
   */
  transit?: {
    /** `vehicles` is the GTFS-realtime positions feed. Left out, vehicles are placed by the timetable in `gtfs` and marked as
     * scheduled: for agencies with no realtime feed. `max` caps how many such vehicles are shown at once (600 when left out). */
    id: string; name: string; vehicles?: string; gtfs?: string; max?: number;
    /** an environment variable holding the agency's API key; without it set, the feed stays dormant */
    key?: string;
    /** the request header the key goes in ("Authorization" when left out), or "?name" to send it as a query parameter */
    keyIn?: string;
  }[];
  /**
   * How leaves and grass follow the year. "north" is a northern temperate city, tuned on Boston, and is what a city gets
   * when this is left out. "south" is the same calendar six months on. "evergreen" has no seasons: trees stay in leaf and
   * grass stays green. "monsoon" is a tropical wet and dry year (peninsular India): trees stay mostly in leaf, grass browns
   * from March to June and greens with the rains from late June.
   */
  seasons?: 'north' | 'south' | 'evergreen' | 'monsoon';
  /** how numbers and times are written: "us" (the default) is °F, mph, feet and a 12-hour clock with the month first;
   * "metric" is °C, km/h, metres and a 24-hour clock with the day first. The words stay English either way. */
  units?: 'us' | 'metric';
  /** which side of the road traffic keeps to: "right" (the default) or "left", as in India, the UK or Japan. The simulated
   * ambient traffic follows it. */
  drive?: 'right' | 'left';
  /** up to four circles [lat, lon, metres] where the simulated street traffic is not drawn, such as around a holy site */
  quiet?: [number, number, number][];
  view: { open: Pose; openPhone?: Pose };
  /** saved views offered under Places */
  places?: [string, Partial<Pose>][];
  labels?: {
    /** names drawn on water and other open ground: [name, x, z, most kilometres of camera distance it shows at] */
    water?: [string, number, number, number][];
    /** squares worth a label, as a regular expression on the name */
    squares?: string;
  };
  text?: {
    /** what the picture shown with a shared link (static/media/social.jpg, 1200 by 630) is of */
    picture?: string;
    searchHint?: string;
    /** where building shapes come from, inside the core model and outside it */
    buildingCore?: string; buildingRest?: string;
    form?: string;
    /** a button that opens the area's traffic cameras on their owner's own site: [label, https address] */
    cameras?: [string, string];
    /** the Sources paragraph: strings, and [label, address] pairs for links */
    credits?: (string | [string, string])[];
    /** who runs this, and what it is not */
    standing?: string;
    /** the local name of the bike share, and of any layer in the Layers panel by its id */
    bikeshare?: string; layers?: Record<string, string>;
    /** short paragraphs for About, on what else this city has to find */
    more?: string[];
  };
  /** where the code is, for the About panel */
  repo?: string;
  /** who made this city's site: shown as "by <name>" under the title and in About, linked when there is a `url` */
  by?: { name: string; url?: string };
  /** the address this city is published at. The signup form is shown only there (and on localhost), so a copy elsewhere does not carry it. */
  home?: string;
  /**
   * An email signup, shown in About and at the end of a tour. It is a plain form posted to `action` in a new tab, with one
   * field named `email` and, when `tag` is given, a hidden field named `tag`. `label` is the field's label, `note` a line
   * under it, and `credit` a [text, address] link to the service that sends the mail.
   */
  newsletter?: { action: string; label: string; tag?: string; note?: string; credit?: [string, string] };
  /** false takes away the engine's own credit: "Part of Living World" under the title and in About, and "Built on Living Boston" in About */
  credit?: boolean;
}

/** The engine's own credit, which every city shows in About unless its file says `"credit": false`. */
export const ENGINE = { title: 'Living Boston', repo: 'https://github.com/RealMithrandir/living-boston', world: ['Living World', 'https://world.pja.fyi'] as [string, string] };

declare const __CITY__: City | undefined;
// held in a name so the bundler does not take the paths below for assets to ship
const HERE = import.meta.url;

function read(): City {
  if (typeof __CITY__ !== 'undefined') return __CITY__;
  const p = (globalThis as any).process, fs = p?.getBuiltinModule?.('node:fs'), url = p?.getBuiltinModule?.('node:url');
  if (!fs || !url) throw new Error('The city file could not be read: this needs Node 20.19 or newer, or a Vite build.');
  const id = cityId(), f = url.fileURLToPath(new URL(`../cities/${id}/city.json`, HERE));
  if (!fs.existsSync(f)) throw new Error(`No city "${id}": ${f} is missing. Set CITY to a folder under cities/.`);
  return check(JSON.parse(fs.readFileSync(f, 'utf8')), id);
}

/** The folder under cities/ in use. */
export function cityId(): string {
  if (typeof __CITY__ !== 'undefined') return __CITY__.id;
  const p = (globalThis as any).process; let id = p?.env?.CITY;
  // the .env file is read later than this module, so look there for this one name
  if (!id) try { const fs = p?.getBuiltinModule?.('node:fs'), url = p?.getBuiltinModule?.('node:url'); id = /^\s*CITY\s*=\s*['"]?([a-z0-9-]+)/m.exec(fs.readFileSync(url.fileURLToPath(new URL('../.env', HERE)), 'utf8'))?.[1]; } catch { /* no .env */ }
  id ||= 'boston';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw new Error(`CITY must be lowercase letters, digits and hyphens, not "${id}"`);
  return id;
}

/** Say plainly what is wrong with a city file. */
export function check(c: any, id: string): City {
  const bad = (m: string): never => { throw new Error(`cities/${id}/city.json: ${m}`); };
  if (!c || typeof c !== 'object') bad('must hold one JSON object');
  if (c.v !== 1) bad(`"v" is ${JSON.stringify(c.v)}; this engine reads version 1`);
  if (c.id !== id) bad(`"id" is ${JSON.stringify(c.id)} but the folder is "${id}"`);
  for (const k of ['name', 'title', 'region', 'description', 'tz']) if (typeof c[k] !== 'string' || !c[k]) bad(`"${k}" is required`);
  const num = (v: unknown, lo: number, hi: number) => typeof v === 'number' && v >= lo && v <= hi;
  if (!num(c.center?.lat, -90, 90) || !num(c.center?.lon, -180, 180)) bad('"center" needs lat and lon');
  const b = c.bounds ?? {};
  if (!num(b.south, -90, 90) || !num(b.north, -90, 90) || !num(b.west, -180, 180) || !num(b.east, -180, 180) || b.south >= b.north || b.west >= b.east) bad('"bounds" needs south < north and west < east');
  if (c.center.lat < b.south || c.center.lat > b.north || c.center.lon < b.west || c.center.lon > b.east) bad('"center" must lie inside "bounds"');
  try { new Intl.DateTimeFormat('en', { timeZone: c.tz }); } catch { bad(`"tz" is not a time zone name: ${c.tz}`); }
  if (!c.view?.open || !['x', 'z', 'dist', 'az', 'tilt'].every((k) => typeof c.view.open[k] === 'number')) bad('"view.open" needs x, z, dist, az and tilt');
  const web = (v: unknown) => { try { return typeof v === 'string' && new URL(v).protocol === 'https:'; } catch { return false; } };
  if (c.units !== undefined && c.units !== 'us' && c.units !== 'metric') bad('"units" is "us" or "metric"');
  if (c.drive !== undefined && c.drive !== 'right' && c.drive !== 'left') bad('"drive" is "right" or "left"');
  if (c.quiet !== undefined && !(Array.isArray(c.quiet) && c.quiet.length <= 4 && c.quiet.every((q: any) => Array.isArray(q) && q.length === 3 && num(q[0], -90, 90) && num(q[1], -180, 180) && num(q[2], 1, 20000)))) bad('"quiet" is up to four [lat, lon, metres] circles, each up to 20 km');
  if (c.by !== undefined && (typeof c.by?.name !== 'string' || !c.by.name || (c.by.url !== undefined && !web(c.by.url)))) bad('"by" needs a name, and its "url" must be an https address');
  if (c.home !== undefined && !web(c.home)) bad('"home" must be an https address');
  if (c.repo !== undefined && !web(c.repo)) bad('"repo" must be an https address');
  const n = c.newsletter;
  if (n !== undefined && (!web(n?.action) || typeof n.label !== 'string' || !n.label || (n.tag !== undefined && !/^[a-z0-9-]+$/.test(n.tag)) || (n.credit !== undefined && !(Array.isArray(n.credit) && typeof n.credit[0] === 'string' && web(n.credit[1]))))) bad('"newsletter" needs an https "action" and a "label"; "tag" is lowercase letters, digits and hyphens; "credit" is [text, https address]');
  if (c.credit !== undefined && typeof c.credit !== 'boolean') bad('"credit" is true or false');
  if (c.seasons !== undefined && !['north', 'south', 'evergreen', 'monsoon'].includes(c.seasons)) bad('"seasons" is "north", "south", "evergreen" or "monsoon"');
  for (const t of c.transit ?? []) if (!web(t.vehicles) && !web(t.gtfs)) bad(`transit "${t.id}": needs "vehicles" (a GTFS-realtime feed) or "gtfs" (a timetable), as https addresses`);
  for (const t of c.transit ?? []) if (t.key !== undefined && !/^[A-Z][A-Z0-9_]*$/.test(t.key)) bad(`transit "${t.id}": "key" names an environment variable, such as SWIFTLY_API_KEY`);
  return c as City;
}

export const CITY: City = read();
