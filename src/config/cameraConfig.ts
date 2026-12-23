import type { Key, V3 } from "@/lib/curves";

/**
 * One continuous take. `follow` makes a key relative to the laptop, which is how
 * the tracking shots stay locked to it. Vertical FOV in degrees, framed for 16:9.
 */
export interface Shot { t: number; pos: V3; look: V3; fov: number; follow?: boolean; note: string }

export const SHOTS: Shot[] = [
  { t: 0.0, pos: [-1.62, 1.2, 5.5], look: [-1.62, 1.16, 0], fov: 30, note: "01 wide, negative space left" },
  { t: 0.24, pos: [-0.66, 1.62, 3.05], look: [-0.62, 1.66, 0], fov: 29, note: "02 push in" },
  { t: 0.42, pos: [-0.6, 1.6, 2.95], look: [-0.58, 1.64, 0], fov: 29, note: "03 raise" },
  { t: 0.62, pos: [-0.62, 1.56, 2.8], look: [-0.6, 1.6, 0], fov: 29, note: "04 reach" },
  { t: 0.78, pos: [-0.72, 1.44, 1.62], look: [-0.62, 1.36, 0.15], fov: 32, note: "05 hand close-up" },
  { t: 0.95, pos: [0.62, 1.6, 1.28], look: [-3.0, 0.93, 0.08], fov: 38, note: "06 over the shoulder" },
  { t: 1.075, pos: [-6.28, 0.5, 2.15], look: [-6.47, 0.13, 0.3], fov: 31, note: "07 low laptop reveal" },
  { t: 1.14, pos: [-6.26, 0.48, 2.1], look: [-6.47, 0.15, 0.3], fov: 31, note: "07 hold" },
  { t: 1.25, pos: [-6.2, 0.5, 2.2], look: [-6.4, 0.6, 0.3], fov: 32, note: "08 levitation" },
  { t: 1.42, pos: [-0.55, 0.12, 2.55], look: [-0.5, 0.02, 0], fov: 34, follow: true, note: "09 launch" },
  { t: 1.58, pos: [-0.35, 0.42, 1.72], look: [-0.08, 0.0, 0], fov: 34, follow: true, note: "10 alongside" },
  { t: 1.74, pos: [-1.2, 0.5, 0.95], look: [1.1, 0.02, -0.12], fov: 38, follow: true, note: "11 behind the laptop" },
  { t: 1.92, pos: [-0.86, 1.42, 2.3], look: [-0.68, 1.34, 0], fov: 32, note: "12 catch preparation" },
  { t: 2.04, pos: [-0.78, 1.22, 1.24], look: [-0.74, 1.13, 0.12], fov: 29, note: "13 impact" },
  { t: 2.12, pos: [-0.75, 1.23, 1.3], look: [-0.71, 1.15, 0.12], fov: 29.5, note: "13 impact hold" },
  { t: 2.3, pos: [-0.66, 1.42, 2.6], look: [-0.46, 1.46, 0.05], fov: 31, note: "14 secure" },
  { t: 2.44, pos: [-0.48, 1.4, 3.15], look: [-0.36, 1.48, 0.05], fov: 31, note: "15 release" },
  { t: 2.75, pos: [-0.5, 1.44, 3.0], look: [-0.32, 1.5, 0.05], fov: 30, note: "16 confidence" },
  { t: 3.45, pos: [-0.5, 1.44, 2.88], look: [-0.32, 1.5, 0.05], fov: 30, note: "16 hold" },
  { t: 3.78, pos: [1.95, 1.4, 5.0], look: [0.1, 1.06, -0.15], fov: 31, note: "17 chair reveal" },
  { t: 4.05, pos: [1.75, 0.95, 4.5], look: [0.04, 1.04, -0.12], fov: 31, note: "17 to 18" },
  { t: 4.42, pos: [0.62, 0.7, 2.95], look: [0, 1.1, -0.05], fov: 32, note: "18 low heroic" },
  { t: 4.75, pos: [0.16, 1.08, 3.2], look: [0, 1.1, 0], fov: 31, note: "18 to 19" },
  { t: 5.06, pos: [0, 1.38, 3.75], look: [0, 1.12, 0], fov: 31, note: "19 symmetrical" },
  { t: 5.52, pos: [-1.2, 1.86, 2.4], look: [-0.02, 1.08, 0.1], fov: 31, note: "20 place" },
  { t: 5.82, pos: [-2.2, 1.5, 1.35], look: [0.02, 1.08, 0.18], fov: 31, note: "20 to 21 orbit" },
  { t: 6.12, pos: [-2.62, 1.44, 0.3], look: [0.04, 1.2, 0.36], fov: 34, note: "21 profile" },
  { t: 6.38, pos: [-2.15, 1.62, -0.45], look: [0.0, 1.14, 0.42], fov: 33, note: "21 to 22" },
  { t: 6.58, pos: [-1.42, 1.54, -0.78], look: [-0.02, 1.2, 0.44], fov: 32, note: "22 over the shoulder" },
];

/** The last move locks onto the display itself, computed from the real screen plane. */
export const DIVE = { from: 6.58, mid: 7.05, to: 7.5, fov: 31 } as const;

export type FovKeys = Key<number>[];
