import { Quaternion, Vector3 } from "three";
import { euler } from "@/components/avatar/rig";
import { BEAT } from "@/config/storyboard";
import { DESK_TOP, LAPTOP } from "@/config/introConfig";
import { hash, smooth, smoother, track, track3, window4, type Key, type V3 } from "@/lib/curves";

const FLOOR = LAPTOP.half + 0.004;
/** Laptop centre while it lies on the desk. */
export const ON_DESK: V3 = [0, DESK_TOP + LAPTOP.half + 0.003, 0.4];
/** The point in space where the hand meets it. */
export const CATCH: V3 = [-1.12, 1.135, 0.16];

const POS: Key<V3>[] = [
  [0, [-6.5, FLOOR, 0.3]], [1.1, [-6.5, FLOOR, 0.3]], [1.25, [-6.45, 0.62, 0.32]], [1.36, [-6.28, 0.82, 0.3]], [1.46, [-5.6, 0.92, 0.28]],
  [1.58, [-4.25, 1.0, 0.25]], [1.76, [-2.45, 1.1, 0.2]], [1.87, [-1.55, 1.13, 0.17]], [1.95, [-1.33, 1.135, 0.16]], [BEAT.contact, CATCH],
  [2.085, [-0.965, 1.115, 0.13]], [2.15, [-0.94, 1.12, 0.15]], [2.3, [-0.72, 1.18, 0.3]], [2.45, [-0.68, 1.19, 0.33]], [2.75, [-0.635, 1.2, 0.34]], [3.5, [-0.625, 1.205, 0.34]],
  [3.86, [-0.59, 1.17, 0.35]], [4.12, [-0.19, 0.955, 0.3]], [4.27, [-0.04, 0.868, 0.215]], [4.42, [0, 0.79, 0.185]], [4.62, [0, 0.835, 0.185]], [4.84, [0, 0.965, 0.205]], [5.1, [0, 0.965, 0.205]],
  [5.3, [0, 0.9, 0.34]], [BEAT.placed, ON_DESK], [DURATION_END(), ON_DESK],
];
function DURATION_END() { return BEAT.end; }

// Pitch tips the lid towards the camera; yaw and roll are flight attitude.
const PITCH: Key<number>[] = [[0, 8], [1.08, 0], [1.25, 34], [1.42, 30], [1.58, 40], [1.76, 24], [1.9, 20], [BEAT.contact, 13], [2.085, 7], [2.3, 17], [2.6, 22], [3.5, 23], [3.86, 27], [4.12, 52], [4.42, 54], [4.84, 78], [5.08, 78], [5.3, 40], [BEAT.placed, 0]];
const YAW: Key<number>[] = [[0, -14], [1.1, -14], [1.25, -20], [1.42, -10], [1.58, -8], [1.76, 6], [1.9, 3], [BEAT.contact, 2], [2.085, -5], [2.3, 7], [2.75, 9], [3.5, 9], [4.12, 4], [4.42, 0]];
const ROLL: Key<number>[] = [[0, 0], [1.1, 0], [1.25, -13], [1.42, -9], [1.58, 7], [1.76, 7], [1.9, 3], [BEAT.contact, 1], [2.085, 7], [2.16, -3], [2.3, 2], [2.6, 0]];

const pos = track3(POS), pitch = track(PITCH), yaw = track(YAW), roll = track(ROLL);

export interface LaptopState { position: Vector3; rotation: Quaternion; open: number; screen: number }

export function laptopAt(t: number): LaptopState {
  const position = new Vector3(...pos(t)), tick = Math.floor(t * 60);
  // Awakening: a tight rattle against the floor before it lifts.
  const shake = window4(0.98, 1.06, 1.12, 1.24, t);
  position.x += (hash(tick, 1) - 0.5) * 0.012 * shake; position.y += hash(tick, 2) * 0.012 * shake;
  // Breathing carries into the held laptop, then a soft settle on the desk.
  position.y += Math.sin(t * 2.4) * 0.004 * window4(2.7, 3.0, 3.6, 3.9, t);
  const r = euler([pitch(t) + (hash(tick, 3) - 0.5) * 2.4 * shake, yaw(t), roll(t) + (hash(tick, 4) - 0.5) * 2 * shake]);
  const k = smoother(BEAT.openStart, BEAT.openEnd, t);
  return { position, rotation: r, open: LAPTOP.openAngle * k, screen: smooth(BEAT.screenOn, BEAT.screenOn + 0.3, t) };
}

const HINGE = new Vector3(...LAPTOP.hinge);
/** Lid frame in world space. Lid space has its origin on the hinge. */
export function lidFrame(s: LaptopState) {
  const q = s.rotation.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), s.open));
  return { position: HINGE.clone().applyQuaternion(s.rotation).add(s.position), rotation: q };
}
/** Display plane: centre, the viewer's right, up, and the normal towards the viewer. */
export function screenFrame(s: LaptopState) {
  const f = lidFrame(s), at = (x: number, y: number, z: number) => new Vector3(x, y, z).applyQuaternion(f.rotation);
  return { center: at(...LAPTOP.screen.offset).add(f.position), right: at(-1, 0, 0), up: at(0, 0, -1), normal: at(0, -1, 0) };
}
