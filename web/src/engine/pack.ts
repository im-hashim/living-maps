/** Tile packs (tools/static-site.mjs): "LBP1", a count, then per tile x, y (int32), offset and length (uint32) into gzip blobs. */
import { BASE } from '../base.ts';
export function findInPack(buf: ArrayBuffer, x: number, y: number): Uint8Array | null {
  const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x3150424c) throw new Error('unknown pack format'); // "LBP1"
  const n = dv.getUint32(4, true), base = 8 + n * 16;
  for (let i = 0; i < n; i++) { const o = 8 + i * 16; if (dv.getInt32(o, true) === x && dv.getInt32(o + 4, true) === y) return new Uint8Array(buf, base + dv.getUint32(o + 8, true), dv.getUint32(o + 12, true)); }
  return null;
}
/** the pack a tile lives in, for a city served from packs of `side` x `side` tiles */
export const packOf = (kind: string, tx: number, ty: number, side: number) => `${BASE}city/pk/${kind}/${Math.floor(tx / side)}_${Math.floor(ty / side)}.bin`;
export async function gunzip(b: Uint8Array): Promise<ArrayBuffer> {
  return new Response(new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
