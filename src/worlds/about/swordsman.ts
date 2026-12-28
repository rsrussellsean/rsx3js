/** His performance: waiting, the hand finding the hilt, the draw, and the blade held across the picture. */
import { Matrix4, Quaternion, Vector3 } from "three";
import { basePose, blinkAt, hand, HANDS, mixHand } from "@/components/avatar/poses";
import { handRotation, type HandShape, type HandTarget, type Pose, type Triple } from "@/components/avatar/rig";
import { ease, mix } from "@/components/avatar/cloth";

export const FIST: HandShape = { flex: [[58, 82, 44], [60, 84, 44], [60, 84, 44], [58, 82, 44]], spread: 0, thumb: [[0.35, 0.82, 0.45], [0.62, 0.74, 0.0], [0.86, 0.36, -0.36]] };
/** Beats, in seconds. */
export const BEAT = { reach: 1.1, grip: 1.75, sharpen: 2.05, click: 2.35, pull: 2.75, cut: 2.96, settle: 3.2, glint: 3.75, end: 9 };

export interface SwordAt { grip: Vector3; turn: Quaternion }
const V = (a: Triple) => new Vector3(...a);
/** A sword held at a point, pointing along `to`, edge facing `edge`. */
function held(grip: Triple, to: Triple, edge: Triple): SwordAt { const y = V(to).normalize(), x = V(edge); x.addScaledVector(y, -x.dot(y)).normalize(); return { grip: V(grip), turn: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y))) }; }
export const SHEATHED = held([0.16, 0.925, 0.29], [0.42, -0.3, -0.86], [0.7, 0.68, 0.1]);
const HELD = held([-0.34, 1.0, 0.46], [0.87, -0.23, 0.48], [0.1, -0.9, 0.2]);
const HIGH = held([-0.52, 1.28, 0.34], [-0.42, 0.86, 0.28], [-0.72, -0.2, 0.66]);
const between = (a: SwordAt, b: SwordAt, k: number, lift = 0): SwordAt => ({ grip: a.grip.clone().lerp(b.grip, k).add(new Vector3(0, 0, lift * Math.sin(Math.PI * k))), turn: a.turn.clone().slerp(b.turn, k) });

export function swordAt(t: number): SwordAt {
  const out = new Vector3(0, -1, 0).applyQuaternion(SHEATHED.turn), slide = 0.03 * ease(t, BEAT.click, BEAT.click + 0.08) + 0.3 * Math.pow(ease(t, BEAT.pull, BEAT.cut), 1.6), pulled = { grip: SHEATHED.grip.clone().addScaledVector(out, slide), turn: SHEATHED.turn };
  if (t < BEAT.cut) return pulled;
  if (t < BEAT.settle) return between(pulled, HIGH, ease(t, BEAT.cut, BEAT.settle), 0.12);
  const k = 1 - Math.pow(1 - Math.min(1, (t - BEAT.settle) / 0.42), 3), s = between(HIGH, HELD, k, 0.1); s.grip.y += Math.sin(t * 1.7) * 0.004; return s;
}
/** The right hand is placed from the sword, never the other way round, so the grip cannot slip. */
function gripping(s: SwordAt, pole: Triple): HandTarget {
  const F = new Vector3(1, 0, 0).applyQuaternion(s.turn), B = new Vector3(0, 1, 0).applyQuaternion(s.turn), P = new Vector3().crossVectors(B, F);
  return { position: s.grip.clone().addScaledVector(F, -0.112).addScaledVector(P, -0.046), rotation: handRotation("R", F.toArray() as Triple, P.toArray() as Triple), shape: FIST, pole: V(pole) };
}

export function swordsmanPose(t: number): Pose {
  const p = basePose(), breath = Math.sin(t * 1.8), reach = ease(t, BEAT.reach, BEAT.grip), sharp = ease(t, BEAT.sharpen, BEAT.sharpen + 0.12), drawn = ease(t, BEAT.cut - 0.05, BEAT.settle + 0.2), coil = reach * (1 - drawn);
  p.hips = [0.0, -0.012 * coil - 0.02 * drawn, 0]; p.pelvis = [0, 8 * coil - 6 * drawn, 0]; p.spine = [3 * coil + 2 * drawn, 6 * coil - 4 * drawn, 0]; p.chest = [4 * coil + 3 * drawn - breath * 0.6, 14 * coil - 12 * drawn, 0];
  p.shoulderR = [0, 14 * coil + 6 * drawn, 0]; p.head = [mix(1, 7, coil) + 4 * drawn, mix(-7, 2, reach) + 1 * drawn, mix(-2.5, 3, reach) - 6 * drawn];
  const rest = hand("R", [-0.4, 0.80 + breath * 0.004, 0.1], [-0.12, -0.96, 0.26], [0.95, -0.1, 0.3], HANDS.relaxed), grip = gripping(swordAt(t), t < BEAT.cut ? [-0.8, -0.45, -0.3] : [-1, -0.35 + 0.2 * drawn, -0.5]);
  p.handR = reach < 1 ? mixHand(rest, grip, reach) : grip;
  // The left hand steadies the scabbard at the hip throughout.
  const B = new Vector3(0, 1, 0).applyQuaternion(SHEATHED.turn), at = SHEATHED.grip.clone().addScaledVector(B, 0.235), F = V([-0.35, -0.55, 0.6]); F.addScaledVector(B, -F.dot(B)).normalize(); const P = new Vector3().crossVectors(B, F);
  p.handL = { position: at.addScaledVector(F, -0.1).addScaledVector(P, -0.05), rotation: handRotation("L", F.toArray() as Triple, P.toArray() as Triple), shape: FIST, pole: V([1, -0.1, -0.7]) };
  const look = ease(t, 0.5, 0.75) * (1 - ease(t, 1.5, 1.7)); // a glance towards the hilt before the hand moves
  p.face = { yaw: 7 * look * 0.7, pitch: 2.4 * look, blink: Math.max(blinkAt(t + 0.4) * (t < 1.9 || t > 4 ? 1 : 0), t > 1.9 && t < 2.05 ? 0.9 : 0), squint: mix(0.12, 0.5, sharp) - 0.12 * ease(t, BEAT.settle + 0.4, BEAT.settle + 0.9), brow: mix(0.1, 1, sharp), smirk: ease(t, BEAT.settle + 0.45, BEAT.settle + 0.8) };
  return p;
}
