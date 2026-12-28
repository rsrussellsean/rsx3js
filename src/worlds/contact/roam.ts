/** Where the café cat goes: a map of the furniture, a way round it, and what the cat decides to do next. It also covers being carried and let go. */
import { ease, mix } from "@/components/avatar/cloth";
import { ACTS, blend, GAITS, STAND, tapping, walking, type CatPose } from "./catPoses";
import { PERCHES, type Perch, type Step } from "./perches";

/** Everything standing on the floor: x from, x to, z from, z to, and how high its top is. */
export const FURNITURE: readonly (readonly [number, number, number, number, number])[] = (() => {
  const chair = (x: number, z: number) => [x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0.42] as const, table = (x: number, z: number) => [x - 0.56, x + 0.56, z - 0.4, z + 0.4, 0.62] as const;
  return [
    table(0.9, 5.72), chair(0.95, 5.02), table(8, 3.3), chair(7.98, 2.58), chair(8.03, 4.02), table(6, 3.3), chair(5.98, 2.58), chair(6.03, 4.02), table(7, 6.1), chair(6.98, 5.38), chair(7.03, 6.82),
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
/** Every height there is to stand on, highest first. */
export const HEIGHTS: readonly number[] = [...new Set([...FURNITURE.map((f) => f[4]), 0])].sort((a, b) => b - a);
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

/** Floor that shows in the close-up: beside his table, before the fire and under the board. */
const inView = ([x, z]: Spot2) => x < 4.75 && x > 0.6 + z * 0.12;

/** Cosy places to settle, with the way it faces there in degrees (0 is the visitor) and what it does first. It kneads on the rug. */
const COSY: { at: Spot2; face: number; first: Step[]; rug?: boolean }[] = [
  { at: [2.75, 3.55], face: 62, first: [["sit", 1.6]], rug: true }, { at: [1.85, 5.75], face: -60, first: [["sit", 1], ["reach", 2.8]] }, { at: [4.5, 5.4], face: -62, first: [["pose", 3], ["wash", 3.4]] },
  { at: [1.6, 2.3], face: 60, first: [["sit", 1.4]], rug: true }, { at: [6.6, 2.1], face: -40, first: [["sit", 2], ["wash", 3]] }, { at: [5.4, 7.4], face: 75, first: [["pose", 3.4]] },
];
/** Small things it does before settling, or on their own. */
const HABITS: Step[][] = [[["pose", 4.5]], [["sit", 1.6], ["wash", 5]], [["stretch", 2.2], ["sit", 3.4]], [["sit", 2.4], ["pose", 3.4]], [["loaf", 1], ["roll", 4.4], ["loaf", 1]]];
/** Lying right under the board for long would cover its links. */
const underBoard = ([x, z]: Spot2) => x > 3.6 && x < 5.4 && z < 4.6;
/** Where it goes to look into the Send button, and which way that is: beside it, so the links stay clear; on an upright phone the form is below the picture and no floor shows, so it hops onto his table and paws down at it. */
interface Errand { at: Spot2; face: number; acts: readonly Step[] }
export const CURIOUS: Record<"board" | "below", Errand> = {
  board: { at: [4.95, 1.2], face: -72, acts: [["sniff", 1.6], ["ponder", 2.4], ["tap", 2.6], ["invite", 4.2], ["tap", 2.6], ["invite", 2.6]] },
  below: { at: [1.8, 5.75], face: -8, acts: [["sniff", 1.2, { face: -72 }], ["hop", 0.5, { to: [1.2, 5.74, 0.62] }], ["ponder", 2.4, { face: -5 }], ["peer", 3.2, { face: -5 }], ["pose", 2, { face: 0 }], ["peer", 3.2, { face: -5 }], ["pose", 1.6, { face: 0 }]] },
};
/** Coming round from a nap: eyes open, head up, then a long stretch. */
const WAKING: readonly Step[] = [["wake", 1.6], ["stretch", 2.2]];
const LOOKS = ["perk", "sniff", "ponder", "tap", "invite", "peer"];
const RAD = Math.PI / 180, TAU = Math.PI * 2, swing = (a: number, b: number) => ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;

export class Roamer {
  x = 3.4; y = 0; z = 4.9; turn = 32 * RAD; /** Sideways lean while carried, in radians. */ lean = 0;
  /** While the visitor sees only the close-up, it keeps mostly to the floor they can see. */
  close = false;
  doing = "nap"; pose: CatPose = ACTS.nap(0);
  private mode: "act" | "walk" | "held" | "fall" = "act"; private face = 32 * RAD; private acts: readonly Step[] = [["nap", 8], ...WAKING]; private time = 0; private since = 0;
  private way: Spot2[] = []; private speed = 0.5; private far = 0; private drop = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, long: 1 }; private hand = { x: 0, y: 0, z: 0, face: 0 };
  constructor(private seed = 7) {}
  private rnd() { this.seed = (this.seed + 0x6d2b79f5) | 0; let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  private begin(mode: Roamer["mode"]) { this.mode = mode; this.time = this.since = 0; }
  private from = { x: 0, y: 0, z: 0 }; private mark() { const { x, y, z } = this; this.from = { x, y, z }; }
  private act(acts: readonly Step[], face = this.turn) { this.mark(); this.acts = acts; this.face = face; this.begin("act"); }
  /** Pick somewhere to go: mostly a cosy place, otherwise anywhere on the floor. */
  private wander() {
    if (this.errand) { this.way = route([this.x, this.z], this.errand.at); this.speed = 0.75; this.begin("walk"); return; }
    const seen = this.close && (this.sleepy || this.rnd() < 0.88), far = seen ? 1.2 : 2.2, open = COSY.filter(({ at }) => (!seen || inView(at)) && Math.hypot(at[0] - this.x, at[1] - this.z) > 0.6), cosy = open.length && (this.sleepy || this.rnd() < 0.6) ? open[Math.floor(this.rnd() * open.length)] : null; let to: Spot2 = cosy?.at ?? [this.x, this.z];
    if (!cosy) for (let i = 0; i < 60; i++) { const n = Math.floor(this.rnd() * OPEN.length); to = place(n); if (REACHED[n] && Math.hypot(to[0] - this.x, to[1] - this.z) > far && (!seen || inView(to))) break; }
    this.way = route([this.x, this.z], to); this.speed = this.rnd() < 0.25 ? 0.95 : 0.5; this.begin("walk"); this.cosy = cosy;
  }
  private cosy: (typeof COSY)[number] | null = null;
  /** It potters about a little, then usually settles down for a good while. */
  private arrive() {
    if (this.errand) { const { face, acts } = this.errand; this.errand = null; return this.act(acts, face * RAD); }
    const { cosy } = this, here: Spot2 = [this.x, this.z], habit = HABITS[Math.floor(this.rnd() * HABITS.length)], first = !cosy ? habit : this.sleepy || this.rnd() < 0.35 ? cosy.first : [...cosy.first, ...habit], stay = cosy || (this.rnd() < 0.7 && !underBoard(here) && !(this.close && !inView(here)));
    this.act(stay ? [...first, ...this.settling(!!cosy?.rug)] : first, cosy ? cosy.face * RAD : first[0][0] === "pose" ? -38 * RAD : (this.rnd() - 0.5) * 100 * RAD);
  }
  /** After looking into the button it goes straight back to bed. */
  private sleepy = false;
  /** Rest: mostly a long nap, 40 to 70 seconds, after kneading or a loaf while its eyes grow heavy; sometimes only the loaf. */
  private settling(rug: boolean): Step[] {
    const long = this.rnd(), first: Step[] = this.rnd() < (rug ? 0.85 : 0.25) ? [["knead", 5 + long * 3], ["circle", 1.9, { spin: 3.3 }]] : [], nap = this.sleepy || this.rnd() < 0.68; this.sleepy = false;
    return nap ? [...first, ["loaf", 7], ["nap", 40 + long * 30], ...WAKING] : [...first, ["loaf", 16 + long * 12], ["stretch", 2.2]];
  }
  /** Set off to look into the Send button, unless it is busy being held or put somewhere. True if it goes. */
  private errand: Errand | null = null;
  /** Set while the button may tempt it: it goes when it next wakes from a nap by itself. */
  tempt: Errand | null = null; private rested = false;
  /** The café opens with it asleep: on the floor beside the board, or on his table where the floor does not show. */
  bed(onTable: boolean) { if (onTable) { this.x = 1.2; this.y = 0.62; this.z = 5.74; this.face = this.turn = 32 * RAD; this.mark(); } }
  curious(where: Errand) { if (this.lively || this.perch) return false; this.sleepy = true;
    // Already up on his table, it leans over from there
    if (this.y > 0.01) { this.act([["perk", 1.3], ...where.acts.slice(where.acts.findIndex(([a]) => a === "hop") + 1)], where.face * RAD); return true; }
    this.errand = where; this.act([["perk", 1.3]], Math.atan2(where.at[0] - this.x, where.at[1] - this.z)); return true; }
  /** Is it at the button now, and is its paw on it this moment? */
  get nosing(): "near" | "tap" | "gone" {
    const { doing, since } = this; if (this.mode !== "act" || this.perch || !["ponder", "tap", "invite", "peer"].includes(doing)) return "gone";
    return (doing === "tap" && tapping(since)) || (doing === "peer" && since % 1.5 > 0.9 && since % 1.5 < 1.15) ? "tap" : "near";
  }
  /** The visitor is writing now: it lets the button be. */
  leaveBe() { this.errand = this.tempt = null; if (this.mode === "act" && this.doing === "nap" && this.acts.length) this.acts = [["nap", Math.max(this.acts[0][1], this.since + 40)], ...this.acts.slice(1)]; if (this.mode === "act" && !this.perch && LOOKS.includes(this.doing)) this.act([["sit", 1.6]]); }
  /** A message has gone off: it jumps for joy where it is. */
  cheer() { this.errand = null; if (!this.lively && !this.perch) this.act([["cheer", 2.6], ["happy", 2]], 0); }
  get carried() { return this.mode === "held"; }
  /** Being moved by hand, or still in the air: draw every frame. */
  get lively() { return this.mode === "held" || this.mode === "fall"; }
  /** Hold it with its feet at this height, facing `face`. */
  hold(x: number, y: number, z: number, face: number) { if (this.mode !== "held") this.begin("held"); this.perch = null; this.errand = null; this.rested = this.sleepy = false; this.hand = { x, y, z, face }; }
  /** The furniture it has settled on, if any, and how long it has been doing what it does now. */
  perch: Perch | null = null;
  get spent() { return this.since; }
  private leap(tx: number, ty: number, tz: number) { const { x, y, z } = this; this.drop = { x, y, z, tx, ty, tz, long: 0.24 + 0.22 * Math.sqrt(Math.max(0, y - ty)) + 0.16 * Math.hypot(tx - x, tz - z) }; this.begin("fall"); }
  private hopDown() { this.perch = null; const [tx, tz] = nearestFree(this.x, this.z); this.leap(tx, 0, tz); }
  /** Let go: it settles on furniture it likes, or else drops to the nearest free floor. */
  release() { if (this.mode !== "held") return; const { x, z } = this.hand, on = PERCHES.find(({ on: [a, b, c, d] }) => x > a && x < b && z > c && z < d); if (!on) return this.hopDown(); this.perch = on; this.leap(on.at[0], on.top, on.at[1]); }
  /** For visitors who want no movement: it is simply where it was put, holding one pose. */
  settle() { if (this.mode !== "fall") return; const { tx, ty, tz } = this.drop; this.x = tx; this.y = ty; this.z = tz; this.act([[this.perch?.calm ?? "sit", 1e6]], (this.perch?.face ?? 0) * RAD); for (let i = 0; i < 20; i++) this.step(0.1); }
  /** A tap: it closes its eyes and enjoys it. */
  pet() { if (this.mode === "fall") return; this.errand = null; if (this.perch?.name === "desk") return this.act(this.perch.acts.slice(2), this.face); const [now] = this.acts, lying = this.mode === "act" && now && ["loaf", "nap", "purr"].includes(now[0]);
    // Lying down it stays down, and carries on afterwards with what was left; put somewhere, it carries on with its routine
    if (lying || (this.perch && now)) { this.mark(); const rest = now[0] === "purr" || now[0] === "happy" ? this.acts.slice(1) : [[now[0], lying ? Math.max(4, now[1] - this.since) : now[1], now[2]] as Step, ...this.acts.slice(1)]; this.acts = [[lying ? "purr" : "happy", lying ? 3.4 : 2.2], ...rest]; this.since = 0; return; } this.act([["happy", 2.6]], 0); }

  /** Live for `dt` seconds, at most a tenth at a time. */
  step(dt: number) {
    this.time += dt; this.since += dt; let want = STAND, quick = 10;
    if (this.mode === "act") {
      while (this.acts.length && this.since > this.acts[0][1]) { const to = this.acts[0][2]?.to; if (to) { [this.x, this.z] = to; this.y = to[2] ?? this.from.y; } else if (this.acts[0][0] === "cheer") this.y = this.from.y; if (this.acts[0][0] === "wake") this.rested = true; this.since -= this.acts[0][1]; this.acts = this.acts.slice(1); this.mark(); }
      if (this.acts.length) {
        const [name, long, move] = this.acts[0], { from } = this; this.doing = name; let face = move?.face === undefined ? this.face : move.face * RAD;
        if (move?.to) { const k = Math.min(1, this.since / long), [tx, tz, ty = from.y] = move.to, x = mix(from.x, tx, k), z = mix(from.z, tz, k); this.far += Math.hypot(x - this.x, z - this.z); this.x = x; this.z = z; this.y = mix(from.y, ty, k) + (name === "hop" ? 0.7 * k * (1 - k) : 0); face = Math.atan2(tx - from.x, tz - from.z); this.face = face; }
        if (move?.spin) { this.turn += move.spin * dt; this.face = this.turn; if (name === "circle") this.far += dt * 0.35; } else this.turn += swing(this.turn, face) * Math.min(1, dt * 5);
        if (name === "cheer") this.y = from.y + 0.2 * Math.abs(Math.sin(Math.min(this.since, 2.5) * 5 * Math.PI * 0.4));
        if (GAITS[name]) { want = GAITS[name](this.far); if (this.since > 0.3) quick = 40; } else want = ACTS[name](this.since);
        // Asleep, its face stays where the visitor can see it
        if (!this.perch && (name === "nap" || name === "wake")) { const to = Math.max(-62, Math.min(48, -swing(0, this.turn) / RAD)), up = name === "wake" ? ease(this.since, 0.5, 1.2) : 0; want = { ...want, look: [want.look[0], to + 14 * Math.sin(this.since * 4) * up, want.look[2]] }; }
        // Side-on on the floor, it looks over at the visitor
        if (!this.perch && ["loaf", "purr", "knead"].includes(name)) want = { ...want, look: [want.look[0], want.look[1] + Math.max(-34, Math.min(34, (-swing(0, this.turn) / RAD) * 0.6)), want.look[2]] };
      } else if (this.rested && this.tempt && !this.perch) { this.rested = false; this.curious(this.tempt); } else if (this.rested = false, this.y > 0.01) this.hopDown(); else { this.perch = null; this.wander(); }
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
      const d = this.drop, k = Math.min(1, this.time / d.long), hop = topAt(d.x, d.z) > 0 && d.ty === 0 ? 0.3 : 0; this.doing = "fall"; this.x = d.x + (d.tx - d.x) * k; this.z = d.z + (d.tz - d.z) * k; this.y = Math.max(0, d.ty + (d.y - d.ty) * (1 - k * k) + hop * 4 * k * (1 - k)); want = STAND; quick = 14;
      if (k >= 1) { this.y = d.ty; if (this.perch) this.act(this.perch.acts, this.perch.face * RAD); else this.act([["land", 0.25], ["sit", 1.4]]); }
    }
    if (this.mode !== "held") this.lean *= Math.exp(-dt * 10);
    this.pose = blend(this.pose, want, 1 - Math.exp(-dt * quick));
  }
}
