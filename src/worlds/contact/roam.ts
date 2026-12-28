/** Where the café cat goes: a map of the furniture, a way round it, and what the cat decides to do next. It also covers being carried and let go. */
import { ACTS, blend, STAND, walking, type CatPose } from "./catPoses";

/** Everything standing on the floor: x from, x to, z from, z to, and how high its top is. */
export const FURNITURE: readonly (readonly [number, number, number, number, number])[] = (() => {
  const chair = (x: number, z: number) => [x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0.42] as const, table = (x: number, z: number) => [x - 0.56, x + 0.56, z - 0.4, z + 0.4, 0.62] as const;
  return [
    table(0.9, 5.72), chair(0.95, 5.02), table(3, 7.2), chair(2.88, 6.55), chair(3.83, 7.25), table(6.35, 4.05), chair(6.3, 3.32), chair(6.42, 4.8), chair(5.42, 4), chair(7.28, 4.1), table(7.6, 6.5), chair(6.68, 6.45), chair(8.52, 6.55),
    [2.11, 2.89, 1.8, 3.1, 0.42], [0, 1.1, 1.35, 3.45, 0.5], [0, 0.55, 3.7, 4.7, 1.05], [0.5, 2.5, 0, 0.9, 0.2], [5.7, 7.3, 0, 0.6, 1.3], [6.14, 6.86, 1.02, 1.38, 0.45], [7.78, 8.62, 0, 0.6, 0.9], [9.16, 11.2, 1.1, 7.6, 0.98],
  ];
})();
/** The floor the cat keeps to, and the wider space it can be carried through. */
export const FLOOR = { x0: 0.5, x1: 8.8, z0: 1.05, z1: 7.8 } as const, AIR = { x0: 0.4, x1: 10.7, z0: 1.05, z1: 7.9 } as const;
const CELL = 0.15, WIDE = Math.round((FLOOR.x1 - FLOOR.x0) / CELL) + 1, DEEP = Math.round((FLOOR.z1 - FLOOR.z0) / CELL) + 1, GAP = 0.3;
type Spot2 = readonly [number, number];

/** Room for the cat to stand and turn here? */
export function isFree(x: number, z: number, gap = GAP) {
  if (x < FLOOR.x0 - 0.01 || x > FLOOR.x1 + 0.01 || z < FLOOR.z0 - 0.01 || z > FLOOR.z1 + 0.01) return false;
  return FURNITURE.every(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d)) >= gap);
}
/** Height of whatever is under this point. */
export const topAt = (x: number, z: number) => FURNITURE.reduce((h, [a, b, c, d, top]) => (x > a - 0.12 && x < b + 0.12 && z > c - 0.12 && z < d + 0.12 ? Math.max(h, top) : h), 0);
const place = (i: number): Spot2 => [FLOOR.x0 + (i % WIDE) * CELL, FLOOR.z0 + Math.floor(i / WIDE) * CELL];
const OPEN = Array.from({ length: WIDE * DEEP }, (_, i) => isFree(...place(i)));

/** Cells joined to the middle of the café, so the cat is never sent or dropped somewhere it cannot leave. */
const REACHED = (() => {
  const seen = new Set<number>(), todo = [nearestCell(4.65, 5.2, OPEN)];
  while (todo.length) { const i = todo.pop()!; if (seen.has(i)) continue; seen.add(i); for (const [n] of beside(i)) if (!seen.has(n)) todo.push(n); }
  return OPEN.map((_, i) => seen.has(i));
})();
function nearestCell(x: number, z: number, cells: readonly boolean[]) { let best = -1, near = Infinity; cells.forEach((ok, i) => { if (!ok) return; const [a, b] = place(i), d = Math.hypot(a - x, b - z); if (d < near) { near = d; best = i; } }); return best; }
function beside(i: number): [number, number][] {
  const x = i % WIDE, z = Math.floor(i / WIDE), out: [number, number][] = [];
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const u = x + a, v = z + b, n = v * WIDE + u; if ((a || b) && u >= 0 && u < WIDE && v >= 0 && v < DEEP && OPEN[n] && (!a || !b || (OPEN[z * WIDE + u] && OPEN[v * WIDE + x]))) out.push([n, a && b ? 1.414 : 1]); }
  return out;
}
/** The closest place the cat can stand and walk on from. */
export const nearestFree = (x: number, z: number): Spot2 => (isFree(x, z) && REACHED[nearestCell(x, z, OPEN)] ? [x, z] : place(nearestCell(x, z, REACHED)));

const clear = (a: Spot2, b: Spot2) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05); for (let i = 0; i <= n; i++) if (!isFree(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, GAP - 0.02)) return false; return true; };
/** The way from one place to another round the furniture, with the zigzags pulled straight. */
export function route(from: Spot2, to: Spot2): Spot2[] {
  if (clear(from, to)) return [to];
  const start = nearestCell(from[0], from[1], REACHED), end = nearestCell(to[0], to[1], REACHED), cost = new Map([[start, 0]]), back = new Map<number, number>(), open = new Set([start]), goal = place(end);
  const guess = (i: number) => { const [x, z] = place(i); return cost.get(i)! + Math.hypot(x - goal[0], z - goal[1]) / CELL; };
  while (open.size) {
    let i = -1, least = Infinity; for (const o of open) { const g = guess(o); if (g < least) { least = g; i = o; } } if (i === end) break; open.delete(i);
    for (const [n, step] of beside(i)) { const c = cost.get(i)! + step; if (c < (cost.get(n) ?? Infinity)) { cost.set(n, c); back.set(n, i); open.add(n); } }
  }
  const cells: Spot2[] = [to]; for (let i: number | undefined = end; i !== undefined; i = back.get(i)) cells.unshift(place(i));
  const out: Spot2[] = []; let at = from, k = 0; while (k < cells.length) { let far = k; for (let j = cells.length - 1; j > k; j--) if (clear(at, cells[j])) { far = j; break; } at = cells[far]; out.push(at); k = far + 1; } return out;
}

/** Floor that shows in the close-up: beside his table, before the fire and under the board, not behind the front table. */
const inView = ([x, z]: Spot2) => x < 4.75 && x > 0.6 + z * 0.12 && !(z > 3 && z < 7 && x > 2.1 && x < 3.9);

type Step = [act: string, seconds: number];
/** Places it likes, with the way it faces there in degrees (0 is the visitor). */
const LIKES: { at: Spot2; face: number; acts: Step[] }[] = [
  { at: [4.65, 5.2], face: -38, acts: [["pose", 4]] }, { at: [2.0, 5.85], face: -60, acts: [["sit", 0.8], ["reach", 2.6]] },
  { at: [2.45, 3.62], face: 35, acts: [["loaf", 1.2], ["nap", 5], ["stretch", 1.8]] }, { at: [4.4, 1.9], face: 10, acts: [["sit", 2.4]] },
];
const HABITS: Step[][] = [[["pose", 2.2]], [["sit", 1], ["wash", 2.6]], [["stretch", 2]], [["loaf", 2.6]], [["loaf", 0.7], ["roll", 3.4], ["loaf", 0.7]]];
const RAD = Math.PI / 180, TAU = Math.PI * 2, swing = (a: number, b: number) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

export class Roamer {
  x = 4.65; y = 0; z = 5.2; turn = -38 * RAD; /** Sideways lean while carried, in radians. */ lean = 0;
  /** While the visitor sees only the close-up, it keeps mostly to the floor they can see. */
  close = false;
  doing = "pose"; pose: CatPose = ACTS.pose(0);
  private mode: "act" | "walk" | "held" | "fall" = "act"; private face = -38 * RAD; private acts: Step[] = [["pose", 3], ["wash", 2.4]]; private time = 0; private since = 0;
  private way: Spot2[] = []; private speed = 0.5; private far = 0; private drop = { x: 0, y: 0, z: 0, tx: 0, tz: 0, long: 1 }; private hand = { x: 0, y: 0, z: 0, face: 0 };
  constructor(private seed = 7) {}
  private rnd() { this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  private begin(mode: Roamer["mode"]) { this.mode = mode; this.time = this.since = 0; }
  private act(acts: Step[], face = this.turn) { this.acts = acts; this.face = face; this.begin("act"); }
  /** Pick somewhere to go: mostly anywhere on the floor, now and then a favourite place. */
  private wander() {
    const seen = this.close && this.rnd() < 0.88, far = seen ? 1.2 : 2.2, like = this.rnd() < 0.3 ? LIKES[Math.floor(this.rnd() * LIKES.length)] : null; let to: Spot2 = like ? like.at : [this.x, this.z];
    if (!like || Math.hypot(to[0] - this.x, to[1] - this.z) < 0.6) for (let i = 0; i < 60; i++) { const n = Math.floor(this.rnd() * OPEN.length); to = place(n); if (REACHED[n] && Math.hypot(to[0] - this.x, to[1] - this.z) > far && (!seen || inView(to))) break; }
    this.way = route([this.x, this.z], to); this.speed = this.rnd() < 0.3 ? 0.95 : 0.55; this.begin("walk"); this.liked = like && to === like.at ? like : null;
  }
  private liked: (typeof LIKES)[number] | null = null;
  private arrive() {
    if (this.liked) return this.act(this.liked.acts, this.liked.face * RAD); if (this.rnd() < 0.5) return this.wander();
    const acts = HABITS[Math.floor(this.rnd() * HABITS.length)]; this.act(acts, acts[0][0] === "pose" ? -38 * RAD : (this.rnd() - 0.5) * 100 * RAD);
  }
  get carried() { return this.mode === "held"; }
  /** Being moved by hand, or still in the air: draw every frame. */
  get lively() { return this.mode === "held" || this.mode === "fall"; }
  /** Hold it with its feet at this height, facing `face`. */
  hold(x: number, y: number, z: number, face: number) { if (this.mode !== "held") this.begin("held"); this.hand = { x, y, z, face }; }
  /** Let go: it drops to the nearest free floor, hopping off any furniture. */
  release() { if (this.mode !== "held") return; const [tx, tz] = nearestFree(this.x, this.z), { x, y, z } = this; this.drop = { x, y, z, tx, tz, long: 0.24 + 0.22 * Math.sqrt(Math.max(0, y)) + 0.16 * Math.hypot(tx - x, tz - z) }; this.begin("fall"); }
  /** A tap: it closes its eyes and enjoys it. */
  pet() { this.act([["happy", 2.6]], 0); }

  /** Live for `dt` seconds, at most a tenth at a time. */
  step(dt: number) {
    this.time += dt; this.since += dt; let want = STAND, quick = 10;
    if (this.mode === "act") {
      while (this.acts.length && this.since > this.acts[0][1]) { this.since -= this.acts[0][1]; this.acts = this.acts.slice(1); }
      if (this.acts.length) { this.doing = this.acts[0][0]; want = ACTS[this.doing](this.since); this.turn += swing(this.turn, this.face) * Math.min(1, dt * 5); } else this.wander();
    } else if (this.mode === "walk") {
      this.doing = "walk"; let go = this.speed * dt;
      while (go > 0 && this.way.length) {
        const [tx, tz] = this.way[0], dx = tx - this.x, dz = tz - this.z, left = Math.hypot(dx, dz); if (left < 1e-4) { this.way.shift(); continue; }
        const off = swing(this.turn, Math.atan2(dx, dz)); this.turn += Math.sign(off) * Math.min(Math.abs(off), dt * 5.5); const s = Math.min(left, go * Math.max(0.12, Math.cos(off)));
        this.x += (dx / left) * s; this.z += (dz / left) * s; this.far += s; if (s < left) break; go -= s; this.way.shift();
      }
      want = walking(this.far); if (this.time > 0.35) quick = 60; if (!this.way.length) this.arrive();
    } else if (this.mode === "held") {
      const k = 1 - Math.exp(-dt * 22), h = this.hand, vx = ((h.x - this.x) * k) / Math.max(dt, 1e-3); this.x += (h.x - this.x) * k; this.y += (h.y - this.y) * k; this.z += (h.z - this.z) * k; this.doing = "held"; want = ACTS.held(this.time);
      this.lean += (Math.max(-0.6, Math.min(0.6, -vx * 0.16)) - this.lean) * Math.min(1, dt * 7); this.turn += swing(this.turn, h.face) * Math.min(1, dt * 9);
    } else {
      const d = this.drop, k = Math.min(1, this.time / d.long), hop = topAt(d.x, d.z) > 0 ? 0.3 : 0; this.doing = "fall"; this.x = d.x + (d.tx - d.x) * k; this.z = d.z + (d.tz - d.z) * k; this.y = Math.max(0, d.y * (1 - k * k) + hop * 4 * k * (1 - k)); want = STAND; quick = 14;
      if (k >= 1) { this.y = 0; this.act([["land", 0.25], ["sit", 1.4]]); }
    }
    if (this.mode !== "held") this.lean *= Math.exp(-dt * 10);
    this.pose = blend(this.pose, want, 1 - Math.exp(-dt * quick));
  }
}
