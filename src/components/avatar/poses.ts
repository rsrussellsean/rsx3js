/** Hand shapes and ready-made whole-body poses, usable on any page. */
import { Quaternion, Vector3 } from "three";
import { handRotation, type HandShape, type HandTarget, type Pose, type Side, type Triple } from "./rig";
import { EXPRESSIONS } from "./expressions";

const all = (a: number, b: number, c: number): HandShape["flex"] => [[a, b, c], [a, b, c], [a, b, c], [a, b, c]];
const REST_THUMB: HandShape["thumb"] = [[0.62, 0.3, 0.72], [0.72, 0.3, 0.6], [0.82, 0.3, 0.45]];

export const HANDS = {
  relaxed: { flex: [[14, 18, 12], [18, 22, 14], [22, 24, 15], [26, 26, 16]], spread: 0, thumb: [[0.75, 0.45, 0.45], [0.85, 0.4, 0.3], [0.9, 0.4, 0.15]] },
  drooped: { flex: all(22, 24, 14), spread: 2, thumb: [[0.7, 0.5, 0.5], [0.8, 0.45, 0.35], [0.88, 0.4, 0.2]] },
  open: { flex: [[-10, 2, 0], [-4, 4, 2], [0, 6, 4], [-4, 4, 2]], spread: 10, thumb: [[0.45, 0.1, 0.9], [0.5, 0.05, 0.87], [0.55, 0, 0.83]] },
  tense: { flex: [[-14, 24, 20], [2, 26, 20], [10, 28, 22], [2, 26, 20]], spread: 11, thumb: [[0.5, 0.35, 0.8], [0.65, 0.35, 0.65], [0.75, 0.45, 0.45]] },
  /** Frame 12: fingers arched above, thumb dropped below. */
  cGrip: { flex: [[-16, 14, 16], [-15, 16, 18], [-15, 16, 18], [-14, 14, 16]], spread: 6, thumb: [[0.0, 0.95, 0.3], [0.32, 0.94, 0.1], [0.72, 0.69, 0]] },
  /** Frame 13: closed on the laptop. */
  clamp: { flex: [[2, 14, 12], [2, 14, 13], [2, 14, 12], [2, 13, 12]], spread: 2, thumb: [[0.1, 0.94, 0.3], [0.5, 0.86, 0.1], [0.98, 0.1, 0]] },
  /** Palm up, laptop resting on it. */
  tray: { flex: [[2, 2, 4], [2, 2, 4], [2, 2, 5], [4, 4, 6]], spread: 6, thumb: [[0.6, 0.12, 0.8], [0.75, 0.12, 0.65], [0.85, 0.12, 0.5]] },
  /** Slab edge in the palm, fingers across its face, thumb behind. */
  edgeHold: { flex: [[56, 26, 6], [56, 26, 6], [56, 26, 6], [56, 26, 6]], spread: 0, thumb: [[0.45, 0.6, 0.66], [0.3, 0.9, 0.3], [0.2, 0.97, 0.1]] },
  /** Resting on the lid from the side. */
  topHold: { flex: all(6, 10, 8), spread: 3, thumb: [[0.7, 0.25, 0.67], [0.8, 0.3, 0.5], [0.85, 0.35, 0.4]] },
  /** Fingertips under the lid edge, thumb on top. */
  pinch: { flex: all(20, 26, 14), spread: 1, thumb: [[0.6, 0.66, 0.45], [0.8, 0.55, 0.2], [0.93, 0.35, 0.05]] },
  typing: { flex: [[8, 28, 18], [8, 30, 20], [8, 30, 20], [8, 28, 18]], spread: 5, thumb: [[0.75, 0.45, 0.5], [0.85, 0.4, 0.35], [0.9, 0.38, 0.2]] },
} satisfies Record<string, HandShape>;

export function mixShape(a: HandShape, b: HandShape, k: number): HandShape {
  const m = (x: Triple, y: Triple) => [0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * k) as unknown as Triple;
  return { flex: a.flex.map((x, i) => m(x, b.flex[i])) as unknown as HandShape["flex"], spread: a.spread + (b.spread - a.spread) * k, thumb: a.thumb.map((x, i) => m(x, b.thumb[i])) as unknown as HandShape["thumb"] };
}
export function mixHand(a: HandTarget, b: HandTarget, k: number): HandTarget {
  return { position: a.position.clone().lerp(b.position, k), rotation: a.rotation.clone().slerp(b.rotation, k), pole: a.pole.clone().lerp(b.pole, k), shape: mixShape(a.shape, b.shape, k) };
}
export const hand = (side: Side, p: Triple, F: Triple, P: Triple, shape: HandShape, pole?: Triple): HandTarget =>
  ({ position: new Vector3(...p), rotation: handRotation(side, F, P), shape, pole: new Vector3(...(pole ?? [side === "R" ? -0.45 : 0.45, -0.5, -1])) });

/** Mirror a right-hand target onto the left. */
export function mirror(h: HandTarget): HandTarget {
  const q = h.rotation; return { position: h.position.clone().setX(-h.position.x), rotation: new Quaternion(q.x, -q.y, -q.z, q.w), pole: h.pole.clone().setX(-h.pole.x), shape: h.shape };
}

export const REST_SHAPE: HandShape = { flex: all(0, 0, 0), spread: 0, thumb: REST_THUMB };
export const IDLE_HAND = hand("R", [-0.375, 0.752, 0.06], [-0.16, -0.97, 0.16], [0.97, -0.12, 0.2], HANDS.relaxed);

const Z: Triple = [0, 0, 0];
export const basePose = (): Pose => ({ hips: Z, pelvis: Z, spine: Z, chest: Z, neck: Z, head: Z, shoulderR: Z, shoulderL: Z, handR: IDLE_HAND, handL: mirror(IDLE_HAND), face: EXPRESSIONS.neutral, sway: Z });

export type PoseName = "idle" | "reach" | "hold" | "seated";
/** A named pose at time t (seconds): breathing and blinking included. */
export function namedPose(name: PoseName, t: number): Pose {
  const p = basePose(), b = Math.sin(t * 1.9), up = b * 0.004;
  p.chest = [-b * 0.7, 0, 0]; p.head = [2 + b * 0.5, Math.sin(t * 0.43) * 5, -2.5];
  p.handR = { ...p.handR, position: p.handR.position.clone().setY(p.handR.position.y + up) }; p.handL = { ...p.handL, position: p.handL.position.clone().setY(p.handL.position.y + up) };
  p.face = { ...p.face, blink: blinkAt(t), yaw: Math.sin(t * 0.43 + 0.5) * 4 };
  if (name === "reach") { p.handR = hand("R", [-0.61, 1.24 + up, 0.2], [-1, 0.14, 0.1], [0.1, 0.3, 0.95], HANDS.open); p.head = [0, -20, -2]; }
  if (name === "hold") p.handR = hand("R", [-0.47, 1.0 + up, 0.24], [-0.6, 0.05, 0.8], [0, 1, 0], HANDS.tray);
  if (name === "seated") {
    p.hips = [0, -0.14, -0.23]; p.spine = [4 - b * 0.6, 0, 0];
    p.handR = hand("R", [-0.26, 0.66 + up, 0.06], [0.25, -0.25, 1], [0.1, -1, -0.1], HANDS.relaxed); p.handL = mirror(p.handR);
  }
  return p;
}
/** Quick natural blink roughly every 3.7 s, sometimes doubled. */
export function blinkAt(t: number) {
  const k = t % 3.7, one = (x: number) => Math.max(0, 1 - Math.abs(x) / 0.075);
  return Math.max(one(k - 2.6), Math.floor(t / 3.7) % 3 === 1 ? one(k - 2.86) : 0);
}
