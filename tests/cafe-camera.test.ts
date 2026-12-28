import { PerspectiveCamera, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { ROOM, aimCamera, clampTurn, EYE, shotAt, TURN } from "../src/worlds/contact/camera";

const view = (zoom: number, turn = 0, w = 1440, h = 810) => { const c = new PerspectiveCamera(); aimCamera(c, zoom, turn, w, h); return c; };
const seen = (c: PerspectiveCamera, x: number, y: number, z: number) => new Vector3(x, y, z).project(c);

describe("café camera", () => {
  it("starts from the close-up's standing point, looking straight at the back wall", () => {
    const c = view(0); expect(c.position.x).toBeCloseTo(EYE.x); expect(c.position.y).toBeCloseTo(EYE.y); expect(c.position.z).toBeCloseTo(EYE.z); expect(c.quaternion.w).toBe(1);
  });
  it("ignores the turn in the close-up", () => { expect(view(0, 30).projectionMatrix.elements).toEqual(view(0).projectionMatrix.elements); expect(view(0, 30).position).toEqual(view(0).position); });
  it("returns the same picture going out and coming back", () => { for (const z of [0, 0.25, 0.6, 1]) { const c = view(z, 12), first = c.matrixWorld.toArray(); aimCamera(c, 1, 12, 1440, 810); aimCamera(c, z, 12, 1440, 810); expect(c.matrixWorld.toArray()).toEqual(first); } });
  it("moves without a jump", () => { let last = view(0).position; for (let i = 1; i <= 50; i++) { const p = view(i / 50).position; expect(p.distanceTo(last)).toBeLessThan(1.2); last = p; } });
  it("stops turning at the limit", () => { expect(clampTurn(90)).toBe(TURN); expect(clampTurn(-90)).toBe(-TURN); expect(shotAt(1, 90, 100, 100)).toEqual(shotAt(1, TURN, 100, 100)); });
  it.each([[1440, 810], [390, 844], [1024, 768], [2200, 940]])("fits the whole box at every turn on %ix%i", (w, h) => {
    for (const turn of [-TURN, 0, TURN]) { const c = view(1, turn, w, h); for (const [x, z] of [[-3.4, -2.3], [-2.4, -3.3], [ROOM.w + 0.3, -3.3], [ROOM.w + 1.3, -2.3], [ROOM.w + 1.3, ROOM.d - 0.35], [ROOM.w - 0.65, ROOM.d + 1.6], [-1.45, ROOM.d + 1.6], [-3.4, ROOM.d - 0.35]]) for (const y of [-0.55, 0]) { const p = seen(c, x, y, z); expect(Math.abs(p.x)).toBeLessThan(1); expect(Math.abs(p.y)).toBeLessThan(1); } for (const [x, z] of [[-0.2, -0.2], [ROOM.w, -0.2], [-0.2, ROOM.d]]) expect(seen(c, x, 4, z).y).toBeLessThan(1); }
  });
  it("keeps both walls behind the room at every turn", () => { for (const turn of [-TURN, 0, TURN]) { const p = view(1, turn).position; expect(p.x).toBeGreaterThan(0.5); expect(p.z).toBeGreaterThan(0.5); } });
});
