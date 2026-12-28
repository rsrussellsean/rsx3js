/** How the café cat holds itself: every pose, its walk, and blending between them. */
import { ease, mix } from "@/components/avatar/cloth";
import type { At } from "./kit";

const TAU = Math.PI * 2;
/** Metres covered by one full round of steps. */
const STEP = 0.26;
/** Kitten proportions: the poses are drawn for a grown cat, then made shorter and lower, with a big head on top. */
export const PLUMP: At = [1.12, 0.78, 0.78], HEAD = 1.32, NECK = 0.055;

/** Where each part is, in metres. The cat faces +z. `tail` is measured from the hips; `look` is pitch, yaw and roll in degrees. */
export interface CatPose { hip: At; mid: At; chest: At; head: At; look: At; fl: At; fr: At; bl: At; br: At; tail1: At; tail2: At; tail3: At; /** Eyes closed, body rolled over (degrees), and how far that lifts it. */ more: At }
export const STAND: CatPose = { hip: [0, 0.31, -0.2], mid: [0, 0.32, -0.02], chest: [0, 0.3, 0.15], head: [0, 0.46, 0.31], look: [0, 0, 0], fl: [0.065, 0, 0.17], fr: [-0.065, 0, 0.17], bl: [0.07, 0, -0.23], br: [-0.07, 0, -0.23], tail1: [0, 0.1, -0.15], tail2: [0, 0.28, -0.17], tail3: [0.02, 0.42, -0.07], more: [0, 0, 0] };
const SIT: CatPose = { ...STAND, hip: [0, 0.13, -0.12], mid: [0, 0.21, -0.05], chest: [0, 0.31, 0.03], head: [0, 0.5, 0.09], fl: [0.045, 0, 0.12], fr: [-0.045, 0, 0.12], bl: [0.115, 0, 0.05], br: [-0.115, 0, 0.05], tail1: [0.17, -0.06, -0.1], tail2: [0.25, 0.12, -0.12], tail3: [0.27, 0.36, -0.08] };
const LOAF: CatPose = { ...STAND, hip: [0, 0.12, -0.16], mid: [0, 0.135, -0.02], chest: [0, 0.13, 0.11], head: [0, 0.28, 0.22], fl: [0.05, 0.01, 0.24], fr: [-0.05, 0.01, 0.24], bl: [0.1, 0.01, -0.06], br: [-0.1, 0.01, -0.06], tail1: [0.1, -0.08, -0.09], tail2: [0.21, -0.09, 0.02], tail3: [0.19, -0.08, 0.17] };

/** Where his hand is on the cat after `s` seconds of petting: along from its head (0) to its back (1), and how far it is lifted on the way back, in metres. */
export const stroke = (s: number) => { const c = (s % 1.8) / 1.8; return c < 0.68 ? { along: ease(c / 0.68), lift: 0 } : { along: 1 - ease((c - 0.68) / 0.32), lift: 0.07 * Math.sin(((c - 0.68) / 0.32) * Math.PI) }; };

const TUCKED: CatPose = { ...LOAF, hip: [0, 0.16, -0.17], fl: [0.045, -0.015, 0.14], fr: [-0.045, -0.015, 0.14], bl: [0.085, 0, -0.08], br: [-0.085, 0, -0.08], tail1: [0.13, -0.1, -0.06], tail2: [0.2, -0.125, 0.1], tail3: [0.13, -0.12, 0.29] };
/** Its two soft taps on the Send button: 1 while the paw touches. */
export const tapping = (s: number) => (Math.abs(s - 0.9) < 0.13 || Math.abs(s - 1.7) < 0.13 ? 1 : 0);
/** How fast its paws tread when it kneads. */
export const KNEAD = 4.4;
/** How hard it is hitting the flowers, 0 to 1: a flurry, then a look at what it did. */
export const batting = (s: number) => { const c = s % 2.2; return ease(c, 0.1, 0.3) * (1 - ease(c, 1.3, 1.6)); };

/** Each thing it does, by the seconds it has been doing it. */
export const ACTS: Record<string, (s: number) => CatPose> = {
  sit: (s) => ({ ...SIT, look: [-4, 24 * Math.sin(s * 0.9), 11 * Math.sin(s * 0.9 + 0.6)], tail3: [0.27 + 0.04 * Math.sin(s * 2.2), 0.36, -0.08] }),
  /** Side-on, looking over at the visitor. */
  pose: (s) => ({ ...SIT, look: [0, 38 + 5 * Math.sin(s * 0.8), 4 * Math.sin(s * 0.8)], tail3: [0.27 + 0.04 * Math.sin(s * 2.2), 0.36, -0.08] }),
  /** Carried by the scruff: long and limp, front paws dangling, back feet together, tail curled forward. */
  held: (s) => { const w = Math.sin(s * 3.1), k = Math.sin(s * 3.1 + 1); return { hip: [0, 0.36, 0], mid: [0, 0.58, 0.015], chest: [0, 0.8, 0], head: [0, 0.98, 0.075], look: [14 + 2 * w, -13 + 5 * Math.sin(s * 0.9), 3], fl: [0.075, 0.4 + 0.012 * w, 0.215 + 0.015 * k], fr: [-0.075, 0.42 - 0.012 * w, 0.215 - 0.015 * k], bl: [0.05, 0.02 + 0.014 * k, 0.05 + 0.02 * w], br: [-0.045, 0.05 - 0.014 * k, 0.06 - 0.02 * w], tail1: [-0.1, -0.07, 0.03], tail2: [-0.2, -0.12, 0.09], tail3: [-0.3 - 0.02 * w, -0.06 + 0.02 * k, 0.11], more: [0, 0, 0] }; },
  /** Paws together, knees soft: just landed. */
  land: () => ({ ...STAND, hip: [0, 0.24, -0.17], mid: [0, 0.25, -0.02], chest: [0, 0.2, 0.13], head: [0, 0.35, 0.28] }),
  happy: (s) => ({ ...SIT, look: [-10, 5 * Math.sin(s * 4), 9 * Math.sin(s * 4)], more: [1, 0, 0] }),
  /** Petted by him: eyes shut, head pushed up into the hand, tail swishing. */
  petted: (s) => { const up = 1 - stroke(s).along, w = Math.sin(s * 3.5); return { ...LOAF, hip: [0, 0.13, -0.15], chest: [0, 0.14 + 0.02 * up, 0.1], head: [0, 0.25 + 0.05 * up, 0.2], look: [2 - 14 * up, 34 + 4 * w, 7 * w], tail1: [0.12, 0, -0.1], tail2: [0.24, 0.12, -0.1 + 0.02 * w], tail3: [0.27 + 0.08 * w, 0.34, -0.06], more: [1, 0, 0] }; },
  /** Flopped on its side, paws out, the tip of its tail still going. */
  flop: (s) => { const w = Math.sin(s * 3), b = 0.005 * Math.sin(s * 1.9); return { ...STAND, hip: [0, 0.3, -0.17], mid: [0, 0.31 + b, -0.02], chest: [0, 0.29, 0.13], head: [0.03, 0.33, 0.3], look: [44, 0, -48], fl: [0.03, 0.05 + 0.01 * w, 0.23], fr: [-0.05, 0.07, 0.2], bl: [0.05, 0.05, -0.2], br: [-0.05, 0.08, -0.25], tail1: [0.02, 0, -0.15], tail2: [0.02, -0.04, -0.27], tail3: [0.02 + 0.07 * Math.max(0, w), -0.1, -0.36], more: [1, 78, 0.12] }; },
  /** Front paws treading in turn, eyes shut. */
  knead: (s) => { const w = Math.sin(s * KNEAD), l = Math.max(0, w), r = Math.max(0, -w); return { ...STAND, hip: [0.02 * w, 0.27, -0.2], mid: [0, 0.27, -0.03], chest: [-0.03 * w, 0.235 + 0.012 * Math.abs(w), 0.13], head: [-0.02 * w, 0.37 + 0.015 * Math.abs(w), 0.28], look: [12, 5 * Math.sin(s * 0.9), 7 * w], fl: [0.075, 0.11 * l, 0.23 - 0.05 * l], fr: [-0.075, 0.11 * r, 0.23 - 0.05 * r], tail2: [0.05 * Math.sin(s * 1.6), 0.28, -0.17], tail3: [0.11 * Math.sin(s * 1.6), 0.42, -0.1], more: [s % 7 > 3 ? 1 : 0.35, 0, 0] }; },
  /** Asleep with its chin up on something in front of it. */
  chin: (s) => { const b = 0.006 * Math.sin(s * 1.7); return { ...LOAF, mid: [0, 0.15 + b, -0.02], chest: [0, 0.2, 0.11], head: [0, 0.37 + b, 0.27], look: [4, 16, 7], fl: [0.13, 0.35, 0.34], fr: [-0.13, 0.35, 0.34], more: [1, 0, 0] }; },
  /** Sitting up to swipe at something just in front, with a pause to look. */
  bat: (s) => { const k = batting(s), w = Math.sin(s * 13); return { ...SIT, chest: [0, 0.32, 0.05], head: [0, 0.5, 0.11 + 0.02 * k], look: [-10 + 6 * k, 14 * (1 - k), 10 * Math.sin(s * 1.6)], fl: [0.05 - 0.03 * k, k * (0.42 + 0.13 * w), 0.12 + k * (0.27 + 0.04 * w)], fr: [-0.045, k * 0.12 * Math.max(0, -w), 0.12 + 0.1 * k], tail3: [0.27 + 0.08 * Math.sin(s * 5), 0.3, -0.08] }; },
  /** Both front paws on the keys, one after the other. */
  play: (s) => { const w = Math.sin(s * 5 * Math.PI); return { ...SIT, chest: [0, 0.3, 0.05], head: [0.02 * w, 0.47, 0.13], look: [12, 10 * w, 7 * Math.sin(s * 2.5)], fl: [0.09, 0.17 * Math.max(0, w), 0.17], fr: [-0.09, 0.17 * Math.max(0, -w), 0.17], tail3: [0.27 + 0.07 * w, 0.36, -0.08] }; },
  /** Following something round and round. */
  watch: (s) => ({ ...SIT, head: [0.02 * Math.cos(s * 3.6), 0.47, 0.12], look: [16 + 9 * Math.sin(s * 3.6), 17 * Math.cos(s * 3.6), 9 * Math.cos(s * 3.6)], tail3: [0.27 + 0.06 * Math.sin(s * 4), 0.3, -0.08] }),
  swat: (s) => { const w = Math.sin(s * 11); return { ...SIT, hip: [0, 0.15, -0.12], chest: [0, 0.28, 0.07], head: [0, 0.42, 0.16], look: [18, 0, 6 * w], fl: [0.04 + 0.03 * w, 0.24 + 0.1 * w, 0.4], tail3: [0.27, 0.3 + 0.05 * w, -0.08] }; },
  /** Carried round by the record, holding on. */
  ride: (s) => ({ ...SIT, chest: [0, 0.29, 0.04], head: [0.02 * Math.sin(s * 9), 0.47, 0.09], look: [-6, -14, 9 + 4 * Math.sin(s * 9)], fl: [0.075, 0, 0.13], fr: [-0.075, 0, 0.13], tail1: [0.12, 0, -0.14], tail2: [0.27, 0.1, -0.14], tail3: [0.4, 0.2 + 0.02 * Math.sin(s * 9), -0.1] }),
  /** Up on its haunches, both paws asking. */
  beg: (s) => { const w = Math.sin(s * 7); return { ...SIT, hip: [0, 0.14, -0.1], mid: [0, 0.27, -0.06], chest: [0, 0.42, -0.02], head: [0, 0.63, 0.04], look: [-16, 14, 6 * Math.sin(s * 2)], fl: [0.06, 0.36 + 0.05 * w, 0.24], fr: [-0.06, 0.5 - 0.06 * w, 0.27], tail3: [0.27 + 0.06 * Math.sin(s * 4), 0.3, -0.08] }; },
  /** Something catches its eye: it freezes, head high. */
  perk: (s) => ({ ...STAND, chest: [0, 0.32, 0.15], head: [0, 0.52, 0.28], look: [-14, 0, 9 * ease(s, 0.6, 0.9)], tail2: [0, 0.32, -0.16], tail3: [0.05 * Math.sin(s * 9), 0.5, -0.12] }),
  /** What is that? Its head tips one way, then the other. */
  ponder: (s) => ({ ...SIT, head: [0, 0.52, 0.12], look: [-14, 6, s % 2.4 < 1.2 ? 17 : -15], tail3: [0.27 + 0.05 * Math.sin(s * 5), 0.34, -0.08] }),
  /** Up on its haunches, one paw out: a careful wait, then tap, tap. */
  tap: (s) => { const up = ease(s, 0, 0.5) * (1 - ease(s, 2.1, 2.5)), hit = tapping(s); return { ...SIT, hip: [0, 0.14 + 0.09 * up, -0.08], mid: [0, 0.26 + 0.12 * up, -0.03], chest: [0, 0.31 + 0.2 * up, 0.05], head: [0, 0.5 + 0.2 * up, 0.12], look: [-16 * up, 4, -8 * up], fl: [0.03, 0.88 * up, 0.12 + (0.2 + 0.15 * hit) * up], fr: [-0.05, 0.3 * up, 0.12 + 0.1 * up], tail3: [0.27 + 0.08 * Math.sin(s * 6), 0.3, -0.08] }; },
  /** Looks at the visitor, at the button, and back: well, go on. */
  invite: (s) => { const you = s % 2.6 < 1.6; return { ...SIT, head: [0, 0.51, 0.1], look: [you ? -4 : -14, you ? 58 : 4, you ? 9 : 0], tail3: [0.27 + 0.06 * Math.sin(s * 4), 0.36, -0.08] }; },
  /** Little jumps for joy; the hop itself is in `Roamer`. */
  cheer: (s) => ({ ...STAND, head: [0, 0.48, 0.3], look: [-10, 40, 9 * Math.sin(s * 7)], tail3: [0.08 * Math.sin(s * 12), 0.46, -0.1], more: [1, 0, 0] }),
  sniff: (s) => ({ ...STAND, chest: [0, 0.28, 0.16], head: [0, 0.4 + 0.014 * Math.sin(s * 14), 0.37 + 0.02 * Math.sin(s * 2)], look: [6 * Math.sin(s * 2.1), 8 * Math.sin(s * 1.5), 6], tail3: [0.06 * Math.sin(s * 3), 0.42, -0.1] }),
  /** Leaning over an edge and fishing about below it with one paw. */
  peer: (s) => { const w = Math.sin(s * 6); return { ...LOAF, hip: [0.02 * w, 0.24, -0.17], mid: [0, 0.19, -0.02], chest: [0, 0.14, 0.13], head: [-0.03, 0.2, 0.3], look: [30, 8 * Math.sin(s * 1.4), 8], fl: [0.12 + 0.05 * w, -0.24 + 0.07 * Math.cos(s * 6), 0.42], fr: [-0.09, 0, 0.27], bl: [0.1, 0, -0.16], br: [-0.1, 0, -0.16], tail1: [0, 0.08, -0.14], tail2: [0.04 * w, 0.26, -0.16], tail3: [0.12 * w, 0.4, -0.1] }; },
  reach: (s) => ({ ...SIT, head: [-0.01, 0.51, 0.08], look: [-22, 8, -8], fl: [0.1, 0.7 + 0.06 * Math.sin(s * 7), 0.5 + 0.02 * Math.sin(s * 7)] }),
  wash: (s) => ({ ...SIT, head: [0.015, 0.47, 0.13], look: [8 + 7 * Math.sin(s * 7), 22, 10], fl: [0.05, 0.4 + 0.05 * Math.sin(s * 7), 0.44], more: [1, 0, 0] }),
  stretch: (s) => ({ ...STAND, hip: [0, 0.34, -0.2], mid: [0, 0.24, -0.03], chest: [0, 0.13, 0.1], head: [0, 0.21, 0.25], look: [-8, 0, 0], fl: [0.075, 0, 0.4 + 0.012 * Math.sin(s * 9)], fr: [-0.075, 0, 0.4 - 0.012 * Math.sin(s * 9)], tail2: [0, 0.3, -0.16], tail3: [0, 0.42, -0.27], more: [1, 0, 0] }),
  /** A neat loaf: paws tucked under, tail wrapped round, breathing slowly. Its eyes grow heavy, close, and open again for a look. */
  loaf: (s) => { const b = Math.sin(s * 1.5), c = s % 13, sleepy = c < 3.5 ? 0 : c < 6 ? 0.35 : c < 11.5 ? 1 : 0.35, nod = 0.02 * ease(c, 3.5, 7) * (1 - ease(c, 11.3, 12)); return { ...TUCKED, mid: [0, 0.172 + 0.008 * b, -0.03], chest: [0, 0.15 + 0.005 * b, 0.1], head: [0, 0.275 - nod + 0.004 * b, 0.21], look: [3 + 260 * nod, (1 - sleepy) * 20 * Math.sin(s * 0.8), (1 - sleepy) * 6 * Math.sin(s * 0.8 + 0.5)], more: [sleepy, 0, 0] }; },
  /** Still a loaf, enjoying a pet: eyes shut, chin up, rocking a little. */
  purr: (s) => { const w = Math.sin(s * 4); return { ...TUCKED, mid: [0, 0.172, -0.03], chest: [0, 0.15, 0.1], head: [0.012 * w, 0.3, 0.2], look: [-12, 5 * w, 9 * w], more: [1, 0, 0] }; },
  /** Coming round: still curled up, one eye, then both, and the head lifts for a look about. */
  wake: (s) => { const n = ACTS.nap(s), up = ease(s, 0.5, 1.2); return { ...n, head: [-0.15 + 0.04 * up, 0.125 + 0.13 * up, 0.13 + 0.05 * up], look: [14 - 14 * up, -50 + 50 * up + 14 * Math.sin(s * 4) * up, 8 - 8 * up], more: [s < 0.4 ? 1 : s < 1 ? 0.35 : 0, 0, 0] }; },
  nap: (s) => { const b = 0.006 * Math.sin(s * 1.7); return { hip: [-0.1, 0.1, -0.14], mid: [0.13, 0.12 + b, -0.02], chest: [0.02, 0.1 + b, 0.16], head: [-0.15, 0.125, 0.13], look: [14, -50, 8], fl: [-0.12, 0.01, 0.25], fr: [-0.06, 0.01, 0.2], bl: [-0.14, 0.01, 0], br: [-0.17, 0.01, -0.06], tail1: [-0.12, -0.06, 0], tail2: [-0.17, -0.07, 0.13], tail3: [-0.12, -0.07, 0.27], more: [1, 0, 0] }; },
  roll: (s) => { const w = Math.sin(s * 4.2); return { ...STAND, hip: [0.02 * w, 0.3, -0.18], head: [0.03 * w, 0.27, 0.3], look: [-14, 14 * w, 0], fl: [0.1, 0.1 + 0.05 * w, 0.2], fr: [-0.09, 0.13 - 0.05 * w, 0.14], bl: [0.13, 0.04 - 0.03 * w, -0.2], br: [-0.12, 0.08 + 0.04 * w, -0.24], tail1: [0.06, 0.05, -0.15], tail2: [0.16, 0.08, -0.24], tail3: [0.26 + 0.05 * w, 0.09, -0.26], more: [0, 180 + 9 * w, 0.41] }; },
};
/** Paws stay where they land while the body moves over them, then swing forward. */
export function walking(far: number): CatPose {
  const c = far / STEP, paw = (at: At, phase: number): At => { const p = (((c + phase) % 1) + 1) % 1, reach = (STEP * 0.3) / PLUMP[2]; return p < 0.6 ? [at[0], 0, at[2] + mix(reach, -reach, p / 0.6)] : [at[0], 0.055 * Math.sin(((p - 0.6) / 0.4) * Math.PI), at[2] + mix(-reach, reach, (p - 0.6) / 0.4)]; };
  const bob = 0.008 * Math.sin(c * TAU * 2), sway = 0.05 * Math.sin(c * TAU);
  return { ...STAND, hip: [0, 0.31 + bob, -0.2], chest: [0, 0.3 - bob, 0.15], head: [0, 0.45 - bob, 0.32], fl: paw(STAND.fl, 0.25), fr: paw(STAND.fr, 0.75), bl: paw(STAND.bl, 0), br: paw(STAND.br, 0.5), tail2: [sway * 0.6, 0.28, -0.17], tail3: [sway, 0.42, -0.07] };
}
/** Ways of getting along during a routine, by the metres covered. */
export const GAITS: Record<string, (far: number) => CatPose> = {
  creep: (far) => { const p = walking(far); return { ...p, hip: [0, p.hip[1] - 0.06, -0.2], mid: [0, 0.25, -0.02], chest: [0, p.chest[1] - 0.08, 0.16], head: [0, 0.34, 0.35], look: [4, 0, 0], tail2: [p.tail2[0], 0.16, -0.24], tail3: [p.tail3[0], 0.22, -0.34] }; },
  /** Leaning into something with its cheek, tail straight up. */
  rub: (far) => { const p = walking(far), w = Math.sin(far * 7); return { ...p, mid: [0.03 * w, 0.32, -0.02], head: [0.04 * w, 0.44, 0.31], look: [-8, 14 * w, 22 * w], tail2: [0, 0.3, -0.12], tail3: [0.05 * w, 0.48, -0.1], more: [1, 7 * w, 0] }; },
  circle: (far) => { const p = walking(far); return { ...p, mid: [-0.05, 0.31, -0.02], head: [0.07, 0.4, 0.29], look: [12, 26, 0] }; },
  hop: () => STAND,
};
export const blend = (a: CatPose, b: CatPose, k: number) => { const out = {} as CatPose; for (const n of Object.keys(a) as (keyof CatPose)[]) out[n] = [mix(a[n][0], b[n][0], k), mix(a[n][1], b[n][1], k), mix(a[n][2], b[n][2], k)]; return out; };
