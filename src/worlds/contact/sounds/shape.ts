/** What every café sound shares. A sound is plain samples worked out in code, mono, from -1 to 1, so it needs no file and can be tested without a browser. */
export type Samples = Float32Array<ArrayBuffer>;
export const TAU = Math.PI * 2;

/** Repeatable randomness from 0 to 1: the same seed always makes the same sound. */
export function dice(seed: number) {
  let s = seed | 0;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** An empty stretch of sound this many seconds long. */
export const blank = (seconds: number, rate: number): Samples => new Float32Array(Math.round(seconds * rate));
/** Scale in place so the loudest sample is exactly `peak`. */
export function level(out: Samples, peak: number): Samples { let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); if (top > 0) for (let i = 0; i < out.length; i++) out[i] *= peak / top; return out; }
