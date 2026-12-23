import { BEAT } from "@/config/storyboard";
import { smooth, window4 } from "@/lib/curves";

/** build runs 0 (absent) to 1 (solid). The five stages of the materialization live inside it. */
export interface BuildState { build: number; energy: number; visible: boolean }
const stage = (a: number, b: number, t: number): BuildState => {
  const build = Math.min(Math.max((t - a) / (b - a), 0), 1);
  return { build, energy: window4(a, a + 0.15, b, b + 0.45, t), visible: t >= a };
};
export const throneAt = (t: number) => stage(BEAT.chairStart, BEAT.chairSolid, t);
export const deskAt = (t: number) => stage(BEAT.deskStart, BEAT.deskSolid, t);
/** Permanent accent lights, once each piece is complete. */
export const accentAt = (t: number, solid: number) => 0.55 + 1.3 * (1 - smooth(solid, solid + 0.5, t));
