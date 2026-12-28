/** The places the café cat reacts to when it is put there, and what it does at each. Settled in docs/superpowers/specs/2026-12-28-cat-spots-design.md. */

/** Moving during a step: to a point (and height), turning on the spot (radians a second), or facing a fixed way (degrees, 0 is the visitor). */
export interface Move { to?: readonly [x: number, z: number, y?: number]; spin?: number; face?: number }
export type Step = readonly [act: string, seconds: number, move?: Move];
export interface Perch {
  name: "desk" | "him" | "sofa" | "fire" | "table" | "piano" | "record" | "counter";
  /** Which guest table, counted as in `TABLES`. */ part?: number;
  /** Letting go inside this area counts: x from, x to, z from, z to. */ on: readonly [number, number, number, number];
  /** Where it lands, how high that is, and the way it faces. */ at: readonly [number, number]; top: number; face: number;
  /** In the close-up: how far left or right the pointer may be from the middle of that area, in metres. Left out for places that do not show there. */ near?: number;
  acts: readonly Step[]; /** What it holds still in when the visitor wants no movement. */ calm: string;
}

/** Where the flowers it bats at stand: each guest table, then the low one by the fire. */
export const TABLES = [[8, 3.16], [6, 3.1], [7, 5.92], [2.6, 2.25]] as const;
/** Middle of the record, and how high its top is. */
export const RECORD = { x: 8.2, z: 0.37, top: 0.88 } as const;
/** The piano's white keys: from, to, middle of the row, top. */
export const KEYS = { x0: 5.82, x1: 7.18, z: 0.7, top: 0.785 } as const;

const down: Step = ["land", 0.25], bats: readonly Step[] = [down, ["sit", 0.7], ["bat", 6.6], ["pose", 1.6], ["bat", 2.4]];
const table = (part: number, x: number, z: number, at: readonly [number, number], face: number, more: Partial<Perch> = {}): Perch => ({ name: "table", part, on: [x - 0.68, x + 0.68, z - 0.52, z + 0.52], at, top: 0.625, face, acts: bats, calm: "sit", ...more });

export const PERCHES: readonly Perch[] = [
  { name: "desk", on: [0.2, 1.6, 4.75, 6.25], at: [1.15, 5.62], top: 0.62, face: -58, near: 0.68, calm: "petted", acts: [down, ["sit", 0.7], ["petted", 6.4], ["flop", 3], ["loaf", 2.6]] },
  // Round his table's leg and along his chair, then up on its haunches for attention
  { name: "him", on: [1.6, 2.15, 4.7, 6.4], at: [1.8, 5.15], top: 0, face: -72, near: 0.26, calm: "pose", acts: [down, ["rub", 3.4, { to: [1.8, 5.85] }], ["sit", 0.7, { face: -72 }], ["beg", 3.8, { face: -72 }], ["happy", 1.8, { face: -40 }]] },
  // Kneads the seat, goes round once, and sleeps with its chin on the arm
  { name: "sofa", on: [0, 1.25, 1.2, 3.55], at: [0.97, 2.9], top: 0.5, face: 8, near: 0.6, calm: "chin", acts: [down, ["knead", 5.6], ["circle", 1.9, { spin: 3.3 }], ["chin", 7]] },
  { name: "fire", on: [0.7, 2.6, 0, 1.5], at: [1.3, 0.72], top: 0.115, face: 55, near: 0.75, calm: "nap", acts: [down, ["stretch", 2], ["loaf", 0.7], ["roll", 4.2], ["loaf", 0.7], ["nap", 6]] },
  table(0, 8, 3.3, [7.63, 3.12], 84), table(1, 6, 3.3, [5.64, 3.05], 84), table(2, 7, 6.1, [6.64, 5.84], 82), table(3, 2.5, 2.45, [2.28, 2.2], 78, { on: [1.98, 3.02, 1.7, 3.2], top: 0.43, near: 0.5 }),
  // Up the keys, half way back, then it plays
  { name: "piano", on: [5.6, 7.45, 0, 1.45], at: [6.02, 0.7], top: 0.785, face: 90, calm: "sit", acts: [down, ["creep", 3.6, { to: [6.95, 0.7] }], ["creep", 1.9, { to: [6.45, 0.7] }], ["play", 5.2, { face: 8 }], ["pose", 1.6, { face: 8 }]] },
  { name: "record", on: [7.6, 8.8, 0, 1.45], at: [7.83, 0.37], top: 0.725, face: 90, calm: "sit", acts: [down, ["watch", 3], ["swat", 1.8], ["hop", 0.35, { to: [RECORD.x, RECORD.z, RECORD.top] }], ["ride", 6.5, { spin: -4.4 }]] },
  // Along the top to the biscuit jar, then up on the glass to fish for a pastry
  { name: "counter", on: [8.95, 11.2, 1, 8.2], at: [9.98, 4.5], top: 0.97, face: 0, calm: "sit", acts: [down, ["creep", 1.5, { to: [9.98, 5.0] }], ["sniff", 2.2, { face: -40 }], ["creep", 2.2, { to: [9.99, 6.0] }], ["hop", 0.45, { to: [9.68, 6.62, 1.43] }], ["peer", 5.6, { face: 6 }], ["loaf", 1.6, { face: 20 }]] },
];
