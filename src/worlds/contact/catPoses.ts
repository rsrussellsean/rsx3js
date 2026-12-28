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
  reach: (s) => ({ ...SIT, head: [-0.01, 0.51, 0.08], look: [-22, 8, -8], fl: [0.1, 0.7 + 0.06 * Math.sin(s * 7), 0.5 + 0.02 * Math.sin(s * 7)] }),
  wash: (s) => ({ ...SIT, head: [0.015, 0.47, 0.13], look: [8 + 7 * Math.sin(s * 7), 22, 10], fl: [0.05, 0.4 + 0.05 * Math.sin(s * 7), 0.44], more: [1, 0, 0] }),
  stretch: (s) => ({ ...STAND, hip: [0, 0.34, -0.2], mid: [0, 0.24, -0.03], chest: [0, 0.13, 0.1], head: [0, 0.21, 0.25], look: [-8, 0, 0], fl: [0.075, 0, 0.4 + 0.012 * Math.sin(s * 9)], fr: [-0.075, 0, 0.4 - 0.012 * Math.sin(s * 9)], tail2: [0, 0.3, -0.16], tail3: [0, 0.42, -0.27], more: [1, 0, 0] }),
  loaf: (s) => ({ ...LOAF, look: [0, 16 * Math.sin(s * 0.7), 7 * Math.sin(s * 0.7 + 0.5)], more: [ease(Math.sin(s * 0.6), 0.5, 0.8), 0, 0] }),
  nap: (s) => { const b = 0.006 * Math.sin(s * 1.7); return { hip: [-0.1, 0.1, -0.14], mid: [0.13, 0.12 + b, -0.02], chest: [0.02, 0.1 + b, 0.16], head: [-0.15, 0.125, 0.13], look: [14, -50, 8], fl: [-0.12, 0.01, 0.25], fr: [-0.06, 0.01, 0.2], bl: [-0.14, 0.01, 0], br: [-0.17, 0.01, -0.06], tail1: [-0.12, -0.06, 0], tail2: [-0.17, -0.07, 0.13], tail3: [-0.12, -0.07, 0.27], more: [1, 0, 0] }; },
  roll: (s) => { const w = Math.sin(s * 4.2); return { ...STAND, hip: [0.02 * w, 0.3, -0.18], head: [0.03 * w, 0.27, 0.3], look: [-14, 14 * w, 0], fl: [0.1, 0.1 + 0.05 * w, 0.2], fr: [-0.09, 0.13 - 0.05 * w, 0.14], bl: [0.13, 0.04 - 0.03 * w, -0.2], br: [-0.12, 0.08 + 0.04 * w, -0.24], tail1: [0.06, 0.05, -0.15], tail2: [0.16, 0.08, -0.24], tail3: [0.26 + 0.05 * w, 0.09, -0.26], more: [0, 180 + 9 * w, 0.41] }; },
};
/** Paws stay where they land while the body moves over them, then swing forward. */
export function walking(far: number): CatPose {
  const c = far / STEP, paw = (at: At, phase: number): At => { const p = (((c + phase) % 1) + 1) % 1, reach = (STEP * 0.3) / PLUMP[2]; return p < 0.6 ? [at[0], 0, at[2] + mix(reach, -reach, p / 0.6)] : [at[0], 0.055 * Math.sin(((p - 0.6) / 0.4) * Math.PI), at[2] + mix(-reach, reach, (p - 0.6) / 0.4)]; };
  const bob = 0.008 * Math.sin(c * TAU * 2), sway = 0.05 * Math.sin(c * TAU);
  return { ...STAND, hip: [0, 0.31 + bob, -0.2], chest: [0, 0.3 - bob, 0.15], head: [0, 0.45 - bob, 0.32], fl: paw(STAND.fl, 0.25), fr: paw(STAND.fr, 0.75), bl: paw(STAND.bl, 0), br: paw(STAND.br, 0.5), tail2: [sway * 0.6, 0.28, -0.17], tail3: [sway, 0.42, -0.07] };
}
export const blend = (a: CatPose, b: CatPose, k: number) => { const out = {} as CatPose; for (const n of Object.keys(a) as (keyof CatPose)[]) out[n] = [mix(a[n][0], b[n][0], k), mix(a[n][1], b[n][1], k), mix(a[n][2], b[n][2], k)]; return out; };
