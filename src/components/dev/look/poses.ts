/** One pose per world for the look test. */
import { hand, HANDS, namedPose, blinkAt } from "@/components/avatar/poses";
import type { Pose } from "@/components/avatar/rig";

export function typingPose(t: number): Pose {
  const p = namedPose("idle", t), tap = (k: number) => Math.max(0, Math.sin(t * 11 + k * 2.1)) ** 3 * 0.012;
  const up = Math.sin(t * 0.5) > 0.72 ? 1 : 0;
  return { ...p, hips: [0, -0.14, -0.202], pelvis: [4, 0, 0], spine: [8.8, 0, 0], chest: [4.1 - Math.sin(t * 2) * 0.6, 0, 0], head: [up ? 1 : 5, Math.sin(t * 0.4) * 3, -1.5], shoulderR: [0, 8, 0], shoulderL: [0, -8, 0],
    handR: hand("R", [-0.17, 0.7655 + tap(0), 0.185], [0.22, -0.16, 1], [0, -1, -0.16], HANDS.typing, [-0.9, -0.5, -0.5]), handL: hand("L", [0.17, 0.7655 + tap(1), 0.185], [-0.22, -0.16, 1], [0, -1, -0.16], HANDS.typing, [0.9, -0.5, -0.5]),
    face: { ...p.face, pitch: up ? 0 : 3.6, squint: 0.16, brow: -0.1, smirk: 0.4, blink: blinkAt(t) } };
}
/** Drawing on the wall beside him, weight back, looking at us. */
export function inkPose(t: number): Pose {
  const p = namedPose("idle", t);
  return { ...p, chest: [0, -6, 2], head: [3, 6, -5], handR: hand("R", [-0.6, 1.36 + Math.sin(t * 2.2) * 0.012, 0.16], [-0.62, 0.62, 0.35], [0.35, 0.1, 0.9], HANDS.pinch), face: { ...p.face, squint: 0.3, brow: 0.2, yaw: 0 } };
}
/** Facing the easel, glancing back over the shoulder. */
export function paintPose(t: number): Pose {
  const p = namedPose("idle", t), s = Math.sin(t * 1.5);
  return { ...p, spine: [3, 0, 0], chest: [0, 8, 0], shoulderR: [0, 14, 0], neck: [0, -14, 0], head: [0, -28, -4], handR: hand("R", [-0.24, 1.2 + s * 0.09, 0.42], [0.12, 0.35 + s * 0.12, 1], [0.95, -0.1, 0], HANDS.pinch, [-0.7, -0.7, -0.4]), handL: hand("L", [0.34, 0.8, 0.16], [0.1, -0.75, 0.6], [-0.9, -0.2, 0], HANDS.relaxed), face: { ...p.face, smirk: 0.7, squint: 0, brow: -0.2, yaw: -4, blink: blinkAt(t) || -0.22 } };
}
/** At the laptop in the evening: one hand types, the other waves. */
export function sunsetPose(t: number): Pose {
  const p = typingPose(t), w = Math.sin(t * 6.5);
  return { ...p, spine: [4, 0, 0], head: [0, 3, 5], handR: hand("R", [-0.6 + w * 0.03, 1.36, 0.2], [-0.12 + w * 0.32, 1, 0], [0, 0, 1], HANDS.open, [-1, -0.8, -0.1]), face: { ...p.face, pitch: 0, smirk: 1, squint: 0, blink: blinkAt(t) || -0.12 } };
}
