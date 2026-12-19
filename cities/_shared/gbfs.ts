import { defineAdapter, ts } from '../../server/src/core/adapter.ts';
import { inBounds, type Entity } from '../../shared/model.ts';

/**
 * Docked bike share from any GBFS feed, versions 1.x, 2.x and 3.x, found from its gbfs.json. Generalised from Living
 * Boston's Bluebikes adapter. Version 3 names stations as [{ text, language }], counts vehicles instead of bikes and
 * writes times as ISO strings; all three are read here.
 */
export interface Station { id: string; name: string; lat: number; lon: number; capacity?: number }
export interface Status { bikes?: number; ebikes?: number; docks?: number; renting: boolean; returning: boolean; installed: boolean; t?: number }

const name = (n: unknown): string => (Array.isArray(n) ? (n.find((x: any) => /^en/i.test(x.language))?.text ?? n[0]?.text ?? '') : String(n ?? ''));
const yes = (v: unknown) => v === true || v === 1;
const time = (v: unknown) => (typeof v === 'number' ? ts(v) : typeof v === 'string' ? Date.parse(v) || undefined : undefined);

/** the feed URLs listed in gbfs.json, whatever the version: v3 lists them at data.feeds, v1 and v2 under a language */
export function feeds(d: any): Record<string, string> {
  const list: any[] = d?.data?.feeds ?? (d?.data?.en ?? Object.values(d?.data ?? {})[0] as any)?.feeds ?? [];
  return Object.fromEntries(list.map((f) => [f.name, f.url]));
}
export function stations(d: any): Station[] {
  return (d?.data?.stations ?? []).map((s: any) => ({ id: String(s.station_id), name: name(s.name), lat: +s.lat, lon: +s.lon, capacity: s.capacity })).filter((s: Station) => Number.isFinite(s.lat) && Number.isFinite(s.lon));
}
export function statuses(d: any): Map<string, Status> {
  return new Map((d?.data?.stations ?? []).map((x: any) => {
    const e = (x.vehicle_types_available ?? []).filter((v: any) => /electric|ebike|e-bike|boost/i.test(String(v.vehicle_type_id))).reduce((s: number, v: any) => s + (v.count ?? 0), 0);
    return [String(x.station_id), {
      bikes: x.num_vehicles_available ?? x.num_bikes_available, ebikes: x.num_ebikes_available ?? (x.vehicle_types_available ? e : undefined),
      docks: x.num_docks_available, renting: yes(x.is_renting), returning: yes(x.is_returning), installed: yes(x.is_installed), t: time(x.last_reported),
    } as Status];
  }));
}
export function docks(source: string, info: Station[], st: Map<string, Status>, feedT: number, url: string, now = Date.now()): Entity[] {
  const out: Entity[] = [];
  for (const s of info) {
    const x = st.get(s.id); if (!x || !x.installed || !inBounds(s.lat, s.lon)) continue;
    const off = !x.renting && !x.returning;
    out.push({
      id: `${source}:${s.id}`, kind: 'bikeshare', source, label: s.name, lat: s.lat, lon: s.lon, t: x.t && x.t > 1e12 ? Math.min(x.t, now) : feedT, basis: 'observed', expires: now + 15 * 60e3,
      props: { bikes: x.bikes, ebikes: x.ebikes, docks: x.docks, capacity: s.capacity, status: off ? 'Out of service' : !x.renting ? 'Returns only' : !x.returning ? 'Rentals only' : undefined, url },
    });
  }
  return out;
}

export function gbfs(id: string, discovery: string, url: string) {
  let info: Station[] | undefined, infoAt = 0, links: Record<string, string> | undefined;
  return defineAdapter({
    id,
    intervalMs: 60e3,
    async poll(ctx) {
      if (!links || !info || Date.now() - infoAt > 6 * 3600e3) {
        links = feeds(await ctx.json(discovery));
        if (!links.station_information || !links.station_status) throw new Error('gbfs.json lists no station feeds');
        info = stations(await ctx.json(links.station_information)); infoAt = Date.now();
      }
      const s = await ctx.json<any>(links.station_status), out = docks(id, info, statuses(s), time(s.last_updated) ?? Date.now(), url);
      if (!out.length) throw new Error('no stations in the feed');
      ctx.setEntities(out);
    },
  });
}
