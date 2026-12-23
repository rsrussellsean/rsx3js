/** Where hands sit on the laptop, in the laptop's own space (origin at its centre, lid facing +y, hinge at +z). */
import { Quaternion, Vector3 } from "three";
import { handRotation, type HandShape, type HandTarget, type Side, type Triple } from "@/components/avatar/rig";
import { HANDS } from "@/components/avatar/poses";
import { LAPTOP } from "@/config/introConfig";

export interface Grip { p: Triple; F: Triple; P: Triple; shape: HandShape; pole?: Triple }

export const GRIPS = {
  /** Frame 12-13: fingers on the lid, thumb below, wrist beyond the right edge. */
  edge: { p: [0.5, 0.071, 0.02], F: [-1, 0.09, 0.03], P: [0.09, -1, 0], shape: HANDS.clamp },
  /** Passing around the edge while the fingers roll underneath. */
  roll: { p: [0.5, -0.02, -0.07], F: [-1, 0.03, 0.1], P: [0.04, -0.1, 1], shape: HANDS.tray },
  /** Frames 14-17: flat on the palm. */
  tray: { p: [0.17, -0.0585, 0.05], F: [-0.62, 0, 0.78], P: [0, 1, 0], shape: HANDS.tray, pole: [-0.35, -1, -0.5] },
  /** Frames 18-19: side edges in both palms. */
  side: { p: [-0.437, -0.115, 0.055], F: [0.1, 1, 0.05], P: [1, -0.1, 0], shape: HANDS.edgeHold, pole: [-0.8, -0.6, -0.6] },
  /** Frame 20: steering it down onto the desk. */
  top: { p: [-0.425, 0.066, -0.13], F: [0.42, -0.1, 0.9], P: [0.12, -1, -0.05], shape: HANDS.topHold, pole: [-0.9, -0.35, -0.6] },
} satisfies Record<string, Grip>;

/** Lid-space grip for opening: fingertips under the free edge. */
export const LID_GRIP: Grip = { p: [-0.23, 0.05, -0.655], F: [0.1, -0.22, 1], P: [0, -1, -0.22], shape: HANDS.pinch, pole: [-0.8, -0.5, -0.4] };

export function onLaptop(side: Side, g: Grip, lp: Vector3, lq: Quaternion, slip = 0): HandTarget {
  const m = side === "L" ? -1 : 1, local = handRotation(side, [g.F[0] * m, g.F[1], g.F[2]], [g.P[0] * m, g.P[1], g.P[2]]);
  const pole = g.pole ?? [-0.45, -0.5, -1];
  return { position: new Vector3((g.p[0] + slip) * m, g.p[1], g.p[2]).applyQuaternion(lq).add(lp), rotation: lq.clone().multiply(local), shape: g.shape, pole: new Vector3(pole[0] * m, pole[1], pole[2]) };
}

/** Signed distance from a world point to the closed laptop slab. */
export function laptopDistance(world: Vector3, lp: Vector3, lq: Quaternion): number {
  const q = world.clone().sub(lp).applyQuaternion(lq.clone().invert());
  const dx = Math.abs(q.x) - LAPTOP.width / 2, dy = Math.abs(q.y) - LAPTOP.half, dz = Math.abs(q.z) - LAPTOP.depth / 2;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0);
}
