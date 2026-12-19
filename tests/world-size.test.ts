import { describe, expect, it } from 'vitest';
import { worldBox } from '../web/src/engine/tiles.ts';
import { CameraRig } from '../web/src/engine/camera.ts';

// Boston's baked grid: 51 by 48 tiles at 32 cells a km.
const boston = { gx0: -24000, gn0: -23000, gw: 1633, gh: 1537, cell: 31.25 };

describe('world size', () => {
  it('reads the ground the height grid covers from meta.json', () => {
    expect(worldBox(boston)).toEqual({ x0: -24000, x1: 27000, z0: -25000, z1: 23000 });
    expect(worldBox({ gx0: -270000, gn0: -135000, gw: 3788, gh: 1891, cell: 1000 / 7 })).toMatchObject({ x0: -270000, z1: 135000 });
  });
  it('keeps Boston\'s camera limits and widens them for a wide region', () => {
    const rig = { box: { x0: 0, x1: 0, z0: 0, z1: 0 }, maxDist: 0 } as unknown as CameraRig;
    CameraRig.prototype.fit.call(rig, worldBox(boston));
    expect(rig.box).toEqual({ x0: -26000, x1: 29000, z0: -27000, z1: 25000 });
    expect(rig.maxDist).toBe(130000);
    CameraRig.prototype.fit.call(rig, { x0: -270000, x1: 270000, z0: -135000, z1: 135000 });
    expect(rig.maxDist).toBe(594000);
  });
});
