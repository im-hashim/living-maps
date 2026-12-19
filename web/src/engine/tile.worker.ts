/** Fetches and decodes tiles off the main thread. */
import { decodeTile } from './codec.ts';
import { findInPack, gunzip } from './pack.ts';
const post = postMessage as unknown as (m: unknown, t?: Transferable[]) => void;
// a city served from packs: the last few packs read, by address, so neighbouring tiles cost no second fetch
const packs = new Map<string, Promise<ArrayBuffer>>();
const pack = (url: string) => { let p = packs.get(url); if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }); p.catch(() => packs.delete(url)); packs.set(url, p); if (packs.size > 12) packs.delete(packs.keys().next().value!); } return p; };
async function load(url: string, at?: [number, number]): Promise<ArrayBuffer> {
  if (!at) { const r = await fetch(url); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }
  const b = findInPack(await pack(url), at[0], at[1]); if (!b) throw new Error('404'); return gunzip(b);
}
onmessage = async (e: MessageEvent<{ id: number; url: string; at?: [number, number] }>) => {
  const { id, url, at } = e.data;
  try { const { head, s } = decodeTile(await load(url, at)); let bytes = 0; const t = Object.values(s).map((a: any) => { bytes += a.byteLength; return a.buffer as ArrayBuffer; }); post({ id, head, s, bytes }, t); }
  catch (err) { post({ id, error: String(err) }); }
};
