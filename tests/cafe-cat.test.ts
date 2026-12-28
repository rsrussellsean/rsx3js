import { describe, expect, it } from "vitest";
import { PERCHES } from "../src/worlds/contact/perches";
import { CURIOUS, FURNITURE, isFree, nearestFree, Roamer, route, topAt } from "../src/worlds/contact/roam";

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
  it("naps about half the time, and roams only now and then", () => {
    for (const close of [false, true]) {
      const spent = { nap: 0, loaf: 0, potter: 0, roam: 0 }, zones = new Set<string>(), did = new Set<string>();
      for (const seed of [1, 7, 42]) { const cat = new Roamer(seed); cat.close = close; live(cat, 3600, () => { zones.add(`${Math.floor(cat.x / 3)},${Math.floor(cat.z / 2.7)}`); did.add(cat.doing); spent[cat.doing === "walk" ? "roam" : cat.doing === "nap" ? "nap" : ["loaf", "knead", "circle"].includes(cat.doing) ? "loaf" : "potter"] += 0.1 / 10800; }); }
      if (process.env.SHOW) process.stdout.write(`${close ? "close-up" : "box view"} ${JSON.stringify(spent)}\n`);
      for (const [what, about] of [["nap", 0.5], ["loaf", 0.2], ["potter", 0.18], ["roam", 0.12]] as const) expect(Math.abs(spent[what] - about), `${what} ${spent[what]}`).toBeLessThan(0.05);
      if (!close) expect(zones.size).toBe(9); for (const act of ["pose", "sit", "wash", "reach", "nap", "stretch", "loaf", "roll", "knead", "circle"]) expect(did).toContain(act);
    }
  });
  it("opens asleep, wakes, visits the button and goes back to sleep", () => {
    for (const [where, table] of [[CURIOUS.board, false], [CURIOUS.below, true]] as const) {
      const cat = new Roamer(), order: string[] = []; cat.close = true; cat.bed(table); cat.tempt = where; let near = 0, again = 0;
      live(cat, 100, (t) => { if (order.at(-1) !== cat.doing) order.push(cat.doing); if (cat.nosing !== "gone") { near ||= t; cat.tempt = null; } else if (near && cat.doing === "nap") again ||= t; });
      expect(order.slice(0, 4)).toEqual(["nap", "wake", "stretch", "perk"]); expect(near).toBeGreaterThan(11); expect(near).toBeLessThan(21); expect(again).toBeGreaterThan(near); expect(cat.y).toBe(0);
    }
  });
  it("sleeps on when the visitor writes first, and never naps under the board", () => {
    const cat = new Roamer(); cat.tempt = CURIOUS.board; live(cat, 5); cat.leaveBe(); live(cat, 30); expect(cat.doing).toBe("nap");
    for (const seed of [1, 7, 42]) { const c = new Roamer(seed); let under = 0; live(c, 3600, () => { if (c.doing === "nap" && c.x > 3.6 && c.x < 5.4 && c.z < 4.6) under++; }); expect(under).toBe(0); }
  });
  it("looks into the Send button when asked, taps it, and goes back to its day", () => {
    for (const where of [CURIOUS.board, CURIOUS.below]) for (const seed of [1, 7, 42]) {
      const cat = new Roamer(seed); live(cat, 40 * seed); while (cat.perch) cat.step(0.1); expect(cat.curious(where)).toBe(true); let taps = 0, was = "gone"; live(cat, 45, () => { if (cat.nosing === "tap" && was !== "tap") taps++; was = cat.nosing; });
      expect(taps).toBe(4); expect(cat.y).toBe(0); expect(cat.nosing).toBe("gone"); expect(isFree(cat.x, cat.z, 0.2)).toBe(true);
    }
  });
  it("leaves the button when the visitor writes, never goes while held, and jumps for a sent message", () => {
    const cat = new Roamer(); cat.curious(CURIOUS.board); for (let i = 0; i < 400 && cat.nosing === "gone"; i++) cat.step(0.1); expect(cat.nosing).toBe("near"); cat.leaveBe(); live(cat, 0.2); expect(cat.nosing).toBe("gone");
    cat.hold(3, 0.5, 5, 0); expect(cat.curious(CURIOUS.board)).toBe(false); cat.release(); live(cat, 2); cat.cheer(); let top = 0; live(cat, 2.4, () => { top = Math.max(top, cat.y); }); expect(top).toBeGreaterThan(0.15); live(cat, 1); expect(cat.y).toBe(0);
  });
  it("stays a loaf when it is petted lying down", () => {
    const cat = new Roamer(); live(cat, 60, () => {}); for (let i = 0; i < 2000 && cat.doing !== "loaf"; i++) cat.step(0.1); live(cat, 1.5); const { x, z } = cat; cat.pet(); live(cat, 1); expect(cat.doing).toBe("purr"); live(cat, 3); expect(["loaf", "nap"]).toContain(cat.doing); expect([cat.x, cat.z]).toEqual([x, z]);
  });
  it("keeps mostly to the visible side in the close-up", () => {
    const cat = new Roamer(5); cat.close = true; let seen = 0; live(cat, 1200, () => { if (cat.x < 5) seen += 0.1; }); expect(seen / 1200).toBeGreaterThan(0.75);
  });
  it("stays on his desk to be petted, then hops down", () => {
    const cat = new Roamer(3); cat.hold(0.7, 0.8, 5.5, 0); live(cat, 1); cat.release(); const did = new Set<string>(); live(cat, 8, () => did.add(cat.doing)); expect(cat.y).toBeCloseTo(0.62); expect([...did]).toEqual(expect.arrayContaining(["petted", "flop"]));
    live(cat, 14); expect(cat.y).toBe(0); expect(cat.perch).toBeNull(); expect(isFree(cat.x, cat.z, 0.25)).toBe(true);
    cat.hold(0.7, 0.8, 5.5, 0); live(cat, 1); cat.release(); live(cat, 3); cat.hold(4, 0.5, 5, 0); live(cat, 0.5); expect(cat.perch).toBeNull(); cat.release(); live(cat, 1); expect(cat.y).toBe(0);
  });
  it("does its own routine in every place, then goes back to the floor", () => {
    for (const p of PERCHES) {
      const cat = new Roamer(9), did = new Set<string>(); cat.hold((p.on[0] + p.on[1]) / 2, 1.6, (p.on[2] + p.on[3]) / 2, 0); live(cat, 1.5); cat.release(); live(cat, 0.1); expect(cat.perch?.name).toBe(p.name); expect(cat.perch?.part).toBe(p.part);
      live(cat, 24, () => { did.add(cat.doing); expect(cat.y).toBeGreaterThanOrEqual(0); }); for (const [act] of p.acts) expect(did, `${p.name} ${act}`).toContain(act);
      expect(cat.y).toBe(0); expect(cat.perch).toBeNull(); expect(isFree(cat.x, cat.z, 0.2), p.name).toBe(true);
    }
  });
  it("holds still where it is put, for visitors who want no movement", () => {
    for (const p of PERCHES) { const cat = new Roamer(9); cat.hold(p.at[0], 1.6, p.at[1], 0); live(cat, 1.5); cat.release(); cat.settle(); expect([cat.x, cat.y, cat.z, cat.doing]).toEqual([p.at[0], p.top, p.at[1], p.calm]); expect(cat.lively).toBe(false); }
  });
  it("finds a clear way between any two free places", () => {
    for (const [a, b] of [[[2, 5.85], [8.6, 7.2]], [[1.4, 7.6], [8.7, 1.1]], [[4.4, 1.9], [4.8, 7.6]]] as const) { let at: readonly [number, number] = a; for (const p of route(a, b)) { for (let k = 0; k <= 1; k += 0.05) expect(isFree(at[0] + (p[0] - at[0]) * k, at[1] + (p[1] - at[1]) * k, 0.25)).toBe(true); at = p; } expect(at).toEqual(b); }
  });
  it("hangs from the hand, lands on free floor wherever it is dropped, then walks on", () => {
    for (const [x, z] of [[5, 5.5], [10.6, 0.6], [4.4, 1.9], [5.3, 7.6], [3.9, 4.2], [3.83, 7.6]]) {
      const cat = new Roamer(3); cat.hold(x, topAt(x, z) + 0.1, z, 0); live(cat, 1, () => expect(cat.doing).toBe("held")); expect(cat.x).toBeCloseTo(x, 1); expect(cat.pose.chest[1]).toBeGreaterThan(cat.pose.hip[1] + 0.2);
      cat.release(); live(cat, 2); expect(cat.y).toBe(0); expect(isFree(cat.x, cat.z)).toBe(true); expect([cat.x, cat.z]).toEqual([...nearestFree(x, z)].map((n) => expect.closeTo(n, 1)));
      const from = [cat.x, cat.z]; let gone = 0; live(cat, 25, () => { gone = Math.max(gone, Math.hypot(cat.x - from[0], cat.z - from[1])); }); expect(gone).toBeGreaterThan(1);
    }
  });
});
