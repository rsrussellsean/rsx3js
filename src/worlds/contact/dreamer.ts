/** What he does at his table: types, watches the snow, turns and waves, and pets the cat. */
import { ease } from "@/components/avatar/cloth";
import { blinkAt, hand, HANDS, mixHand, namedPose } from "@/components/avatar/poses";
import type { Pose, Triple } from "@/components/avatar/rig";

/** How much of each action he is doing, 0 to 1. `reply` is typing along with the visitor. */
export interface Mood { wave: number; gaze: number; reply: number; /** Petting the cat: how far his hand has gone to it, and where its wrist belongs. */ pet: { k: number; at: Triple }; /** Glancing down at the cat beside him. */ glance: number }

const mix3 = (a: Triple, b: Triple, k: number) => a.map((v, i) => v + (b[i] - v) * k) as unknown as Triple;

export function dreamerPose(t: number, { wave, gaze, reply, pet, glance }: Mood): Pose {
  const p = namedPose("idle", t), pace = reply > 0.5 ? 15 : 9.5, still = Math.max(wave, gaze, pet.k), fond = ease(pet.k), tap = (k: number) => Math.max(0, Math.sin(t * pace + k * 2.3)) ** 2 * 0.026 * (1 - still);
  const breath = Math.sin(t * 1.9), nod = Math.sin(t * 2.6) * 1.6 * (1 - wave), w = Math.sin(t * 8.5);
  const type = (s: 1 | -1, k: number) => hand(s < 0 ? "R" : "L", [s * (0.15 + Math.sin(t * 3 + k * 2) * 0.02), 0.772 + tap(k), 0.19 + tap(k + 0.7) * 0.4], [-s * 0.22, -0.16, 1], [0, -1, -0.16], HANDS.typing, [s * 0.9, -0.5, -0.5]);
  const hello = hand("L", [0.68 + w * 0.02, 1.3, -0.12 - w * 0.03], [0.2 + w * 0.16, 1, -0.12 - w * 0.25], [0.72, 0, 0.7], HANDS.open, [1, -0.8, 0]);
  const strokes = hand("L", pet.at, [0.5, -0.3, 0.8], [0, -1, -0.35], HANDS.relaxed, [1, -0.5, -0.4]);
  // The window is on his right, the visitor to his left.
  const head = mix3(mix3(mix3(mix3([4 + nod, 8, -1.5], [-9 + breath, -24, 3], ease(gaze)), [0, 34, 6], ease(wave)), [11, 44 + breath, 7], ease(glance)), [7, 30 + breath, 8], fond);
  return { ...p, feet: { out: 0.02, down: 0.061, forward: 0.16 }, hips: [0, -0.14, -0.202], pelvis: [4, 0, 0], spine: [mix3([8, 0, 0], [2, 0, 0], still)[0], 0, 0], chest: [3 - breath * 0.8, wave * 10, 0], neck: [0, wave * 8, 0], head,
    shoulderR: [0, 8, 0], shoulderL: [0, -8, wave * 6], handR: type(-1, 0), handL: mixHand(mixHand(type(1, 1), hello, ease(wave)), strokes, fond),
    face: { ...p.face, yaw: wave * 4 - gaze * 3, pitch: (1 - still) * 3, squint: 0, brow: -0.15 - wave * 0.2, smirk: 0.55 + Math.max(wave, fond, glance) * 0.45, blink: blinkAt(t) || -0.15 } };
}
