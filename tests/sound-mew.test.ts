import { describe, expect, it } from "vitest";
import { MEWS, mew } from "../src/worlds/contact/sounds/mew";

const RATE = 44100;
const all = Array.from({ length: MEWS }, (_, v) => mew(RATE, v));

/** Strength of each frequency bin in a Hann-windowed stretch of 1024 samples starting at `at` (naive FFT). */
function spectrum(x: Float32Array, at: number) {
  const N = 1024, re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = (x[at + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
  for (let j = 0, i = 1; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
  for (let len = 2; len <= N; len <<= 1) for (let i = 0; i < N; i += len) for (let k = 0; k < len / 2; k++) {
    const a = (-2 * Math.PI * k) / len, wr = Math.cos(a), wi = Math.sin(a), p = i + k, q = p + len / 2;
    const xr = re[q] * wr - im[q] * wi, xi = re[q] * wi + im[q] * wr;
    re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi;
  }
  return Array.from({ length: N / 2 }, (_, k) => re[k] ** 2 + im[k] ** 2);
}
const hz = (k: number) => (k * RATE) / 1024;
/** Brightness: the spectrum's centre of gravity in Hz around fraction `u` of the sound. */
function bright(x: Float32Array, u: number) {
  const s = spectrum(x, Math.max(0, Math.min(x.length - 1024, Math.round(u * x.length) - 512)));
  let a = 0, b = 0; s.forEach((p, k) => { a += p * hz(k); b += p; });
  return a / b;
}
/** Pitch near fraction `u`: strongest autocorrelation lag between 450 and 1100 Hz. */
function pitch(x: Float32Array, u: number) {
  const at = Math.round(u * x.length) - 512, lo = Math.floor(RATE / 1100), hi = Math.ceil(RATE / 450), r: number[] = [];
  for (let lag = lo; lag <= hi; lag++) { let s = 0, e = 0; for (let i = 0; i < 1024; i++) { const a = x[Math.max(0, at + i)], b = x[Math.min(x.length - 1, Math.max(0, at + i + lag))]; s += a * b; e += b * b; } r.push(s / Math.sqrt(e + 1e-9)); }
  const best = Math.max(...r); const lag = lo + r.findIndex((v, i) => v > 0.85 * best && v >= (r[i - 1] ?? -1) && v >= (r[i + 1] ?? -1));
  return RATE / lag;
}
const path = (x: Float32Array) => [0.2, 0.3, 0.45, 0.6, 0.75, 0.85].map((u) => pitch(x, u));

describe("the cat's mew", () => {
  it("is a short, clean, well-behaved sound", () => {
    for (const x of all) {
      expect(x.length / RATE).toBeGreaterThanOrEqual(0.3);
      expect(x.length / RATE).toBeLessThanOrEqual(0.55);
      expect(x.every(Number.isFinite)).toBe(true);
      expect(Math.max(...x.map(Math.abs))).toBeCloseTo(0.8, 5);
      expect(Math.abs(x[0])).toBeLessThan(0.02);
      expect(Math.abs(x[x.length - 1])).toBeLessThan(0.02);
      expect(Math.abs(x.reduce((a, b) => a + b, 0) / x.length)).toBeLessThan(0.01);
    }
  });
  it("keeps its pitch in a kitten's range and follows the intended rise and fall", () => {
    for (const x of all) for (const f of path(x)) { expect(f).toBeGreaterThan(480); expect(f).toBeLessThan(1050); }
    const [q, plain, chirp] = all.map(path);
    expect(q[5]).toBeGreaterThan(q[3] * 1.12);      // questioning: dips then ends upwards
    expect(plain[0]).toBeGreaterThan(plain[5] * 1.2); // plain: high early, settles lower
    expect(plain[1]).toBeGreaterThan(plain[4]);
    expect(chirp[0]).toBeGreaterThan(chirp[5]);
  });
  it("opens and closes its mouth: duller at the start and end than when open", () => {
    for (const x of all) { const open = Math.max(bright(x, 0.15), bright(x, 0.3), bright(x, 0.5)); expect(bright(x, 0.04)).toBeLessThan(open * 0.85); expect(bright(x, 0.93)).toBeLessThan(open * 0.85); }
  });
  it("has almost nothing above 8 kHz", () => {
    for (const x of all) for (const u of [0.2, 0.5, 0.8]) {
      const s = spectrum(x, Math.round(u * x.length) - 512), top = s.reduce((a, p, k) => a + (hz(k) > 8000 ? p : 0), 0);
      expect(top / s.reduce((a, p) => a + p, 0)).toBeLessThan(0.0005);
    }
  });
  it("makes three clearly different variants", () => {
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      const pa = path(all[a]), pb = path(all[b]), gap = pa.reduce((s, f, i) => s + Math.abs(f - pb[i]) / f, 0) / pa.length;
      expect(Math.abs(all[a].length - all[b].length) / RATE > 0.03 || gap > 0.1).toBe(true);
    }
  });
  it("wraps `which` and repeats exactly", () => {
    expect(mew(RATE, MEWS + 1)).toEqual(all[1]);
    expect(mew(RATE, -1)).toEqual(all[MEWS - 1]);
    expect(mew(RATE, 2)).toEqual(all[2]);
  });
  it("stays soft at other rates and is quick to make", () => {
    expect(mew(22050, 0).every(Number.isFinite)).toBe(true);
    const t = performance.now(); for (let v = 0; v < MEWS; v++) mew(RATE, v);
    expect(performance.now() - t).toBeLessThan(150);
  });
});
