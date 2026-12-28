import { blank, level, TAU, type Samples } from "./shape";

/** White keys on the café's little upright piano; 0 is the leftmost and lowest. */
export const KEY_COUNT = 14;

/** The notes a cat can play. The café music is in C major (chroma match 0.79, next best G major 0.69; moderate confidence: C and G are the strongest notes, F and B are weak), tuned about 35 cents flat of A=440. A C-major pentatonic (C D E G A) has no half-step clashes, so any random neighbours sound fine over it. */
const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31];
const C4_HZ = 261.6256 * 2 ** (-35 / 1200);

/** Pitch of a key, rising left to right; keys outside the keyboard use the nearest end. */
export function keyHz(key: number): number {
  const k = Math.min(KEY_COUNT - 1, Math.max(0, Math.round(key)));
  return C4_HZ * 2 ** (STEPS[k] / 12);
}

/** Strength of each overtone: a felt hammer keeps the low ones and softens the rest. */
const AMP = [1, 0.55, 0.32, 0.2, 0.12, 0.07, 0.04];

/**
 * One soft felt-upright note, mono, 1.4 s. Every partial is a sine stepped by a rotation and a decay
 * stepped by one multiply, so the whole keyboard costs a few milliseconds instead of millions of sin/exp calls.
 */
export function piano(rate: number, key: number): Samples {
  const hz = keyHz(key), out = blank(1.4, rate), n = out.length;
  const ring = 0.7 * (260 / hz) ** 0.3;           // higher notes die sooner
  const add = (f: number, amp: number, tau: number) => {
    if (f >= rate / 2.2) return;
    const w = TAU * f / rate, c = Math.cos(w), s = Math.sin(w), d = Math.exp(-1 / (tau * rate));
    let x = 1, y = 0, g = amp;                    // x + iy turns by one step per sample, g shrinks by one step
    for (let i = 0; i < n; i++) {
      out[i] += g * y;
      const nx = x * c - y * s; y = x * s + y * c; x = nx; g *= d;
    }
  };
  AMP.forEach((a, j) => {
    const m = j + 1, f = hz * m * Math.sqrt(1 + 0.0004 * m * m); // strings are slightly stiff: overtones run sharp
    add(f, a, ring / (1 + 0.9 * j));              // higher partials die faster
  });
  add(hz * 1.0025, 0.3, ring * 0.8);              // a second string a hair off gives the toy-like shimmer
  add(95, 0.5, 0.02);                             // the hammer thump
  const up = Math.round(0.004 * rate), down = Math.round(0.25 * rate);
  for (let i = 0; i < up; i++) out[i] *= i / up;  // a few ms of attack: quick but not a click
  for (let i = 0; i < down; i++) out[n - 1 - i] *= (1 - Math.cos(Math.PI * i / down)) / 2; // ends fully silent
  return level(out, 0.8);
}
