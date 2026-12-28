import { describe, expect, it } from "vitest";
import { KEY_COUNT, keyHz, piano } from "../src/worlds/contact/sounds/piano";

const RATE = 44100;
const rms = (a: Float32Array, from: number, to: number) => { let t = 0; for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++) t += a[i] * a[i]; return Math.sqrt(t / ((to - from) * RATE)); };
/** Strength of one frequency over a stretch (single-bin Fourier sum). */
function power(a: Float32Array, hz: number, from: number, to: number) {
  let re = 0, im = 0; const w = 2 * Math.PI * hz / RATE;
  for (let i = Math.round(from * RATE); i < Math.round(to * RATE); i++) { re += a[i] * Math.cos(w * i); im += a[i] * Math.sin(w * i); }
  return Math.hypot(re, im);
}
/** Strongest pitch in the note's body as cents off `hz`: a coarse scan, then a fine one around the best. */
function strongest(a: Float32Array, hz: number) {
  const at = (c: number) => power(a, hz * 2 ** (c / 1200), 0.05, 0.25);
  let best = 0;
  for (let c = -100; c <= 100; c += 10) if (at(c) > at(best)) best = c;
  const mid = best;
  for (let c = mid - 8; c <= mid + 8; c += 2) if (at(c) > at(best)) best = c;
  return best;
}
const notes = Array.from({ length: KEY_COUNT }, (_, k) => piano(RATE, k));

describe("piano", () => {
  it("makes a 1.4 s mono note with finite samples peaking at 0.8", () => {
    for (const a of notes) {
      expect(a.length).toBe(Math.round(1.4 * RATE));
      expect(a.every(Number.isFinite)).toBe(true);
      expect(Math.max(...a.map(Math.abs))).toBeCloseTo(0.8, 5);
    }
  });
  it("starts and ends at silence, with a quick attack", () => {
    for (const a of notes) {
      expect(Math.abs(a[0])).toBeLessThan(0.01);
      expect(Math.abs(a[a.length - 1])).toBe(0);
      expect(rms(a, 0, 0.0005)).toBeLessThan(rms(a, 0.02, 0.06) * 0.2); // no click at the start
      expect(rms(a, 0.01, 0.02)).toBeGreaterThan(rms(a, 0.02, 0.06) * 0.5); // but full within about 10 ms
      const peakAt = a.findIndex((v) => Math.abs(v) > 0.6);
      expect(peakAt / RATE).toBeLessThan(0.08);
    }
  });
  it("decays over time and higher notes are shorter", () => {
    for (const a of notes) { expect(rms(a, 0.1, 0.2)).toBeGreaterThan(rms(a, 0.5, 0.6)); expect(rms(a, 0.5, 0.6)).toBeGreaterThan(rms(a, 1.0, 1.1)); }
    expect(rms(notes[0], 0.7, 1.1) / rms(notes[0], 0.1, 0.2)).toBeGreaterThan(rms(notes[13], 0.7, 1.1) / rms(notes[13], 0.1, 0.2));
  });
  it("rings at the pitch keyHz names, within a few cents", () => {
    for (let k = 0; k < KEY_COUNT; k++) expect(Math.abs(strongest(notes[k], keyHz(k)))).toBeLessThanOrEqual(6);
  });
  it("keyHz rises left to right, stays in range and clamps", () => {
    for (let k = 1; k < KEY_COUNT; k++) expect(keyHz(k)).toBeGreaterThan(keyHz(k - 1));
    expect(keyHz(0)).toBeGreaterThan(200); expect(keyHz(KEY_COUNT - 1)).toBeLessThan(1600);
    expect(keyHz(-3)).toBe(keyHz(0)); expect(keyHz(99)).toBe(keyHz(KEY_COUNT - 1));
  });
  it("lets the upper partials fade faster than the fundamental", () => {
    const a = notes[2], f = keyHz(2), ratio = (hz: number) => power(a, hz, 0.8, 1.0) / power(a, hz, 0.05, 0.25);
    expect(ratio(f * 4)).toBeLessThan(ratio(f) * 0.6);
  });
});
