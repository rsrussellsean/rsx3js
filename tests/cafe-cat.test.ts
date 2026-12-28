import { describe, expect, it } from "vitest";
import { FURNITURE, isFree, nearestFree, Roamer, route, topAt } from "../src/worlds/contact/roam";

/** Half an hour of one cat's life, a tenth of a second at a time. */
const live = (cat: Roamer, seconds: number, each: (t: number) => void = () => {}) => { for (let t = 0; t < seconds; t += 0.1) { cat.step(0.1); each(t); } };
const inside = (x: number, z: number, by: number) => FURNITURE.some(([a, b, c, d]) => x > a - by && x < b + by && z > c - by && z < d + by);

describe("the café cat", () => {
  it("never walks through furniture, and never jumps", () => {
    for (const seed of [1, 7, 42]) {
      const cat = new Roamer(seed); let x = cat.x, z = cat.z; const hits: string[] = [];
      live(cat, 1800, (t) => { if (Math.hypot(cat.x - x, cat.z - z) > 0.12) hits.push(`jump at ${t}`); ({ x, z } = cat); if (inside(x, z, 0.2) || cat.y !== 0) hits.push(`${cat.doing} at ${x.toFixed(2)},${z.toFixed(2)}`); });
      expect(hits).toEqual([]);
    }
  });
  it("roams the whole room and walks about half the time", () => {
    const cat = new Roamer(), zones = new Set<string>(), did = new Set<string>(); let walked = 0;
    live(cat, 1200, () => { zones.add(`${Math.floor(cat.x / 3)},${Math.floor(cat.z / 2.7)}`); did.add(cat.doing); if (cat.doing === "walk") walked += 0.1; });
    expect(zones.size).toBe(9); expect(walked / 1200).toBeGreaterThan(0.45); for (const act of ["pose", "sit", "wash", "reach", "nap", "stretch", "loaf", "roll"]) expect(did).toContain(act);
  });
  it("keeps mostly to the visible side in the close-up", () => {
    const cat = new Roamer(5); cat.close = true; let seen = 0; live(cat, 1200, () => { if (cat.x < 5) seen += 0.1; }); expect(seen / 1200).toBeGreaterThan(0.75);
  });
  it("finds a clear way between any two free places", () => {
    for (const [a, b] of [[[2, 5.85], [8.6, 7.2]], [[1.4, 7.6], [8.7, 1.1]], [[4.4, 1.9], [4.8, 7.6]]] as const) { let at: readonly [number, number] = a; for (const p of route(a, b)) { for (let k = 0; k <= 1; k += 0.05) expect(isFree(at[0] + (p[0] - at[0]) * k, at[1] + (p[1] - at[1]) * k, 0.25)).toBe(true); at = p; } expect(at).toEqual(b); }
  });
  it("hangs from the hand, lands on free floor wherever it is dropped, then walks on", () => {
    for (const [x, z] of [[3, 7.2], [10, 4], [0.5, 2.5], [5, 5.5], [10.6, 0.6], [6.35, 4.05]]) {
      const cat = new Roamer(3); cat.hold(x, topAt(x, z) + 0.1, z, 0); live(cat, 1, () => expect(cat.doing).toBe("held")); expect(cat.x).toBeCloseTo(x, 1); expect(cat.pose.chest[1]).toBeGreaterThan(cat.pose.hip[1] + 0.2);
      cat.release(); live(cat, 2); expect(cat.y).toBe(0); expect(isFree(cat.x, cat.z)).toBe(true); expect([cat.x, cat.z]).toEqual([...nearestFree(x, z)].map((n) => expect.closeTo(n, 1)));
      const from = [cat.x, cat.z]; let gone = 0; live(cat, 25, () => { gone = Math.max(gone, Math.hypot(cat.x - from[0], cat.z - from[1])); }); expect(gone).toBeGreaterThan(1);
    }
  });
});
