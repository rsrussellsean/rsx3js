/** Teenage Russell's poses, each named after its storyboard frame. Units: heads of Frame 04, chin at 0, floor at -8.5. */
import type { Pose } from "./Teen";

export const POSES: Record<string, Pose> = {
  /** Frame 12: at ease, feet apart, sword at his hip. */
  stand: {
    hips: [0, -0.06, 0], head: [2, 0, 0], drawn: false,
    left: { at: [1.62, -3.62, 0.12], fingers: [0.14, -0.98, 0.12], thumb: [-0.3, 0.1, 0.94], elbow: [0.6, 0, -1], curl: 0.30 }, right: { at: [-1.62, -3.62, 0.12], fingers: [-0.14, -0.98, 0.12], thumb: [0.3, 0.1, 0.94], elbow: [-0.6, 0, -1], curl: 0.30 },
    feet: { left: { at: [0.98, -7.98, -0.1], toes: 20 }, right: { at: [-0.98, -7.98, -0.1], toes: -20 } },
  },
  /** Frame 03: risen, blade low at his side. */
  drawn: {
    hips: [0.05, -0.08, 0], turn: [0, 18, 0], spine: [0, 4, 0], chest: [-3, 6, 0], neck: [-4, 6, 0], head: [-4, 8, 2], drawn: true,
    left: { at: [1.55, -3.55, -0.1], fingers: [0.16, -0.98, 0.1], thumb: [-0.3, 0.1, 0.94], elbow: [0.6, 0, -1], curl: 0.38 }, right: { at: [-1.98, -3.42, 0.45], fingers: [-0.20, -0.93, 0.30], thumb: [-0.86, -0.12, 0.50], elbow: [-0.6, 0.0, -1], curl: 0.93, thumbCurl: 0.9 },
    feet: { left: { at: [0.92, -7.98, 0.25], toes: 28 }, right: { at: [-0.95, -7.98, -0.35], toes: -8 } },
  },
  /** Frame 06: blade home, both hands on it. */
  hold: {
    hips: [0, -0.06, 0], neck: [5, 0, 0], head: [9, 0, 0], drawn: false, hilt: true, mouth: 0.95, sheath: { at: [-0.32, 1.02, 1.30], along: [0.985, -0.17, 0.02], edge: [0, 1, 0.1], free: true },
    left: { at: [0, 0, 0], fingers: [0.1, -0.55, 0.85], thumb: [-1, 0, 0], elbow: [0.9, -0.5, -0.2] }, right: { at: [0, 0, 0], fingers: [-0.1, -0.55, 0.85], thumb: [1, 0, 0], elbow: [-0.9, -0.5, -0.2] },
    feet: { left: { at: [1.05, -7.98, 0.1], toes: 20 }, right: { at: [-1.05, -7.98, -0.1], toes: -20 } },
  },
  /** Frame 07: coiled low, facing screen right, hand on the hilt. */
  charge: {
    hips: [-0.55, -1.95, 0], turn: [14, 42, -6], spine: [18, 4, -4], chest: [16, 6, 0], neck: [-14, 14, 0], head: [-16, 20, 0], drawn: false, hilt: true, mouth: 0.8, sheath: { at: [0.15, 0.55, 1.45], along: [0.97, -0.10, 0.12], edge: [0, 1, 0.1], free: true },
    left: { at: [0, 0, 0], fingers: [0.1, -0.5, 0.85], thumb: [-1, 0, 0], elbow: [0.8, -0.5, -0.4] }, right: { at: [0, 0, 0], fingers: [-0.1, -0.6, 0.8], thumb: [1, 0, 0], elbow: [-1, 0.0, -0.2] },
    feet: { left: { at: [2.15, -7.98, 0.2], toes: 72, knee: [0.95, 0.5, 0.5] }, right: { at: [-3.55, -7.98, -0.3], toes: 40, knee: [0.3, 0.3, 1] } },
  },
};
