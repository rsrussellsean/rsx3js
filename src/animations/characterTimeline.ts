import { Vector3 } from "three";
import { DESK_TOP } from "@/config/introConfig";
import { BEAT } from "@/config/storyboard";
import { smooth, smoother, track, track3, window4, type Key, type V3 } from "@/lib/curves";
import { sumImpulses, type Impulse } from "@/lib/springs";
import { GRIPS, LID_GRIP, onLaptop } from "@/lib/attachment";
import { EXPRESSIONS, mixFace } from "@/components/avatar/expressions";
import { HANDS, IDLE_HAND, hand, mirror, mixHand, mixShape } from "@/components/avatar/poses";
import type { HandTarget, Pose, Triple } from "@/components/avatar/rig";
import { laptopAt, lidFrame, type LaptopState } from "./laptopTimeline";

const k3 = (k: Key<V3>[]) => track3(k);

// ---------- body ----------
const SIT = BEAT.sitStart, DOWN = BEAT.seated;
const hips = k3([[0, [0, 0, 0]], [0.3, [0.012, 0, 0]], [0.6, [-0.016, -0.004, 0.01]], [1.9, [-0.016, -0.004, 0.01]], [BEAT.contact, [-0.02, -0.006, 0.012]], [2.15, [0.02, -0.018, -0.01]], [2.36, [0.006, -0.004, 0]], [2.6, [0, 0, 0]],
  [SIT, [0, 0, 0]], [SIT + 0.14, [0, -0.02, -0.035]], [DOWN - 0.06, [0, -0.15, -0.225]], [DOWN + 0.02, [0, -0.158, -0.232]], [DOWN + 0.16, [0, -0.14, -0.23]], [5.3, [0, -0.14, -0.225]], [5.6, [0, -0.14, -0.2]], [6.2, [0, -0.14, -0.2]], [7.5, [0, -0.14, -0.21]]]);
const spine = k3([[0, [0, 0, 0]], [0.3, [-2, 3, 1]], [0.6, [3, -7, 3]], [1.9, [3, -8, 3]], [BEAT.contact, [3, -8, 4]], [2.15, [-4, 5, -3]], [2.38, [1, -2, 1]], [2.6, [-1, -4, 0]], [SIT, [-1, -4, 0]],
  [4.1, [15, -2, 0]], [4.32, [15, -1, 0]], [DOWN, [11, 0, 0]], [4.78, [1, 0, 0]], [5.05, [2, 0, 0]], [BEAT.placed, [15, 0, 0]], [5.8, [15, -2, 0]], [6.15, [10, 3, 0]], [6.5, [9, 0, 0]], [7.5, [8, 0, 0]]]);
const chest = k3([[0, [0, 0, 0]], [0.6, [0, -5, 3]], [1.9, [0, -6, 3]], [2.16, [-3.2, 3.6, -2]], [2.38, [0, -1, 0]], [2.6, [-2, -3, 0]], [SIT, [-2, -3, 0]], [4.1, [6, 0, 0]], [DOWN, [3, 0, 0]], [4.8, [0, 0, 0]], [BEAT.placed, [8, 0, 0]], [6.15, [5, 2, 0]], [6.6, [4, 0, 0]]]);
// Eyes lead every turn; the head follows about 80 ms later.
const headR = k3([[0, [4, -2, -3]], [0.08, [4, -2, -3]], [0.26, [2, -20, -4]], [0.6, [1, -23, -3]], [1.76, [0, -26, -3]], [1.95, [2, -30, -4]], [BEAT.contact, [3, -31, -4]], [2.1, [-5, -22, 3]], [2.3, [3, -15, -3]], [2.42, [3, -8, -3]], [2.75, [2, -4, -4]], [3.5, [2, -3, -4]],
  [4.1, [8, -2, -2]], [DOWN, [10, 0, -1]], [4.8, [4, 0, 0]], [5.08, [4, 0, 0]], [BEAT.placed, [9, 3, -1]], [6.1, [6, -2, -1]], [6.5, [4, 0, 0]], [7.5, [6, 0, 0]]]);
const eyeYaw = track([[0, 0], [0.04, 0], [0.13, -13], [0.4, -9], [1.8, -9], [2.1, -11], [2.35, -4], [2.55, 3], [3.5, 2], [4.2, 0]]);
const eyePitch = track([[0, 0], [2.0, 3], [2.3, 5], [2.55, 0], [3.9, 0], [4.3, 5], [4.8, 0], [5.4, 9], [6.2, 6], [6.8, 3]]);
const shoulderR = k3([[0, [0, 0, 0]], [0.3, [0, 0, -4]], [0.6, [0, 6, -14]], [1.9, [0, 8, -14]], [2.1, [0, -12, -5]], [2.35, [0, 4, -8]], [SIT, [0, 4, -6]], [DOWN, [0, 6, 0]], [BEAT.placed, [0, 16, -3]], [6.15, [0, 14, -2]], [6.6, [0, 8, 0]]]);
const shoulderL = k3([[0, [0, 0, 0]], [SIT, [0, 0, 0]], [DOWN, [0, -6, 0]], [BEAT.placed, [0, -16, 3]], [6.15, [0, -18, 8]], [6.6, [0, -8, 0]]]);

const IMPULSES: Impulse[] = [
  { time: 0.3, dir: [0.10, 0.02, 0], freq: 2.6, damping: 6 }, { time: BEAT.contact, dir: [0.40, 0.12, -0.08], freq: 3.4, damping: 5.5 }, { time: BEAT.release, dir: [0.05, 0.22, -0.16], freq: 3, damping: 5 },
  { time: 4.05, dir: [0, 0.16, 0.12], freq: 2.6, damping: 5 }, { time: DOWN, dir: [0, -0.22, 0.05], freq: 3.2, damping: 6 }, { time: 5.35, dir: [0, 0.04, -0.10], freq: 2.6, damping: 6 },
];

// ---------- hands ----------
/** Exactly where the hand must be when the laptop arrives. */
const catchHand = onLaptop("R", GRIPS.edge, laptopAt(BEAT.contact).position, laptopAt(BEAT.contact).rotation);
const FREE_R: Key<HandTarget>[] = [
  [0, IDLE_HAND], [0.14, IDLE_HAND], [0.27, hand("R", [-0.42, 0.8, 0.14], [-0.35, -0.9, 0.3], [0.9, -0.35, 0.1], HANDS.drooped)],
  [0.42, hand("R", [-0.555, 1.17, 0.25], [-0.82, -0.34, 0.42], [0.1, -0.85, -0.4], HANDS.drooped)],
  [0.6, hand("R", [-0.625, 1.215, 0.2], [-1, 0.16, 0.18], [0.12, 0.4, 0.9], HANDS.open)], [0.78, hand("R", [-0.625, 1.225, 0.2], [-0.94, 0.28, 0.2], [0.25, 0.3, 0.92], HANDS.tense)],
  [1.0, hand("R", [-0.635, 1.225, 0.18], [-0.97, 0.2, 0.12], [0.2, 0.2, 0.95], HANDS.tense)], [1.62, hand("R", [-0.63, 1.225, 0.18], [-0.98, 0.16, 0.1], [0.2, -0.1, 0.95], HANDS.open)],
  [1.88, { ...catchHand, shape: HANDS.cGrip }], [BEAT.contact, { ...catchHand, shape: HANDS.cGrip }],
];

function sampleHand(keys: Key<HandTarget>[], t: number): HandTarget {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (t < keys[i + 1][0]) return mixHand(keys[i][1], keys[i + 1][1], smooth(keys[i][0], keys[i + 1][0], t));
  return keys[keys.length - 1][1];
}

const typing = (s: "R" | "L", L: LaptopState): HandTarget => { const m = s === "R" ? -1 : 1, p = L.position; return hand(s, [p.x + m * 0.17, p.y + 0.082, p.z - 0.215], [m * -0.22, -0.16, 1], [0, -1, -0.16], HANDS.typing, [m * 0.9, -0.5, -0.5]); };

/** Beside the laptop, palm down on the desk. */
const DESK_REST = hand("R", [-0.475, DESK_TOP + 0.062, 0.2], [0.22, -0.1, 1], [0.05, -1, -0.1], HANDS.topHold, [-0.9, -0.35, -0.6]);

function rightHand(t: number, L: LaptopState): HandTarget {
  if (t < BEAT.contact) return sampleHand(FREE_R, t);
  const g = (x: keyof typeof GRIPS) => onLaptop("R", GRIPS[x], L.position, L.rotation);
  // Grip strength closes within two frames of contact.
  const edge = g("edge"); edge.shape = mixShape(HANDS.cGrip, HANDS.clamp, smooth(BEAT.contact - 0.01, BEAT.contact + 0.03, t));
  let h = edge;
  h = mixHand(h, g("roll"), smooth(2.13, 2.225, t)); h = mixHand(h, g("tray"), smooth(2.2, BEAT.supported + 0.02, t));
  // From the palm to the side edge while the left hand takes the other side.
  h = mixHand(h, g("side"), smoother(4.0, 4.36, t)); h = mixHand(h, g("top"), smoother(5.12, 5.4, t));
  if (t > BEAT.placed) {
    // Frame 21: this arm, nearest the camera, stays low on the desk so his face is clear.
    h = mixHand(h, DESK_REST, smoother(BEAT.placed, BEAT.openStart, t)); h = mixHand(h, typing("R", L), smoother(6.2, 6.55, t));
  }
  return h;
}

function leftHand(t: number, L: LaptopState): HandTarget {
  const idle = mirror(IDLE_HAND), b = Math.sin(t * 2.4) * 0.004;
  const react = window4(BEAT.contact, 2.1, 2.2, 2.6, t); idle.position.add(new Vector3(0.05 * react, 0.05 * react, -0.03 * react)); idle.position.y += b;
  if (t < 3.8) return idle;
  const g = (x: keyof typeof GRIPS) => onLaptop("L", GRIPS[x], L.position, L.rotation);
  const reach = hand("L", [0.4, 0.86, 0.26], [-0.1, -0.1, 1], [-1, -0.2, 0], HANDS.open);
  let h = mixHand(idle, reach, smoother(3.8, 4.1, t)); h = mixHand(h, g("side"), smoother(4.06, 4.36, t)); h = mixHand(h, g("top"), smoother(5.12, 5.4, t));
  if (t > BEAT.placed) { const lid = lidFrame(L); h = mixHand(h, onLaptop("L", LID_GRIP, lid.position, lid.rotation), smoother(BEAT.placed + 0.03, BEAT.openStart + 0.01, t)); }
  return mixHand(h, typing("L", L), smoother(6.13, 6.5, t));
}

// ---------- pose ----------
export function poseAt(t: number, L: LaptopState = laptopAt(t)): Pose {
  const breath = Math.sin(t * 2.4), calm = 1 - 0.6 * window4(0.5, 0.8, 2.3, 2.7, t);
  const c = chest(t) as [number, number, number]; c[0] -= breath * 0.8 * calm;
  // Settle after the drop into the chair, and recoil ringing after the catch.
  const s = sumImpulses(IMPULSES, t);
  const smirk = smooth(2.5, 2.72, t) * (1 - smooth(3.7, 4.0, t)) + 0.55 * smooth(5.45, 5.7, t);
  let face = mixFace(EXPRESSIONS.neutral, EXPRESSIONS.focused, window4(0.3, 0.6, 2.25, 2.45, t)); face = mixFace(face, EXPRESSIONS.smirk, smirk);
  const blink = Math.max(...[0.06, 2.12, 3.2, 4.5, 5.75].map((b, i) => Math.max(0, 1 - Math.abs(t - b) / (i === 1 ? 0.05 : 0.06))));
  face = { ...face, yaw: eyeYaw(t), pitch: eyePitch(t), blink };
  return { hips: hips(t), pelvis: [6 * smooth(SIT, SIT + 0.25, t) - 2 * smooth(DOWN - 0.1, DOWN + 0.2, t), 0, 0], spine: spine(t), chest: c as Triple, neck: [0, 0, 0], head: headR(t), shoulderR: shoulderR(t), shoulderL: shoulderL(t), handR: rightHand(t, L), handL: leftHand(t, L), face, sway: s };
}
