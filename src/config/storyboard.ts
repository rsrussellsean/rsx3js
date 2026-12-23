/** The approved 24-frame storyboard. Times are story seconds (0 to 7.5). */
export interface StoryFrame { id: number; time: number; title: string; act: string }

const A = ["The Summoning", "The Flight", "The Catch", "The Manifestation", "Enter My World"];
const f = (id: number, time: number, title: string, act: number): StoryFrame => ({ id, time, title, act: A[act] });

export const FRAMES: StoryFrame[] = [
  f(1, 0.0, "Idle", 0), f(2, 0.22, "Attention", 0), f(3, 0.42, "Raise", 0), f(4, 0.6, "Reach", 0), f(5, 0.78, "Energy", 0), f(6, 0.95, "Activation", 0),
  f(7, 1.08, "Awakening", 1), f(8, 1.25, "Levitation", 1), f(9, 1.42, "Launch", 1), f(10, 1.58, "High-speed flight", 1), f(11, 1.76, "Target reveal", 1), f(12, 1.92, "Catch preparation", 1),
  f(13, 2.04, "Impact", 2), f(14, 2.3, "Secure catch", 2), f(15, 2.42, "Energy release", 2), f(16, 2.75, "Confidence", 2),
  f(17, 3.75, "Chair manifestation", 3), f(18, 4.4, "Throne sitting", 3), f(19, 5.05, "Workstation manifestation", 3),
  f(20, 5.55, "Place laptop", 4), f(21, 6.1, "Open laptop", 4), f(22, 6.55, "Screen reveal", 4), f(23, 7.05, "Enter the screen", 4), f(24, 7.5, "Portfolio transition", 4),
];

export const DURATION = 7.5;

/** Beats that several systems share. */
export const BEAT = {
  energyOn: 0.64, link: 0.86, wake: 1.0, launch: 1.36, contact: 2.02, supported: 2.3, release: 2.35,
  chairStart: 3.5, chairSolid: 4.3, sitStart: 3.86, seated: 4.46, leftGrab: 4.12,
  deskStart: 4.62, deskSolid: 5.12, placed: 5.52, openStart: 5.78, openEnd: 6.42, screenOn: 5.95, dissolve: 6.56, end: DURATION,
} as const;

export const frameAt = (t: number) => FRAMES.reduce((best, x) => (x.time <= t + 1e-4 ? x : best), FRAMES[0]);
