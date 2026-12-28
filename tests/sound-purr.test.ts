import { describe, expect, it } from "vitest";
import { BREATH, PURR_SECONDS, purr } from "../src/worlds/contact/sounds/purr";

const RATE = 44100;
const x = purr(RATE);

/** In-place radix-2 FFT. */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(a * k), s = Math.sin(a * k), u = i + k, v = u + len / 2;
      const tr = re[v] * c - im[v] * s, ti = re[v] * s + im[v] * c;
      re[v] = re[u] - tr; im[v] = im[u] - ti; re[u] += tr; im[u] += ti;
    }
  }
}

/** Share of the energy that lies between two frequencies, from Hann-windowed 8192-sample frames across the loop. */
function band(lo: number, hi: number) {
  const N = 8192;
  let inBand = 0, all = 0;
  for (let hop = 0; hop + N <= x.length; hop += N / 2) {
    const re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) re[i] = x[hop + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));
    fft(re, im);
    for (let k = 1; k < N / 2; k++) { const f = (k * RATE) / N, e = re[k] ** 2 + im[k] ** 2; all += e; if (f >= lo && f <= hi) inBand += e; }
  }
  return inBand / all;
}

/** Loudness over time: the rectified signal averaged over 6 ms around each sample. */
function envelope() {
  const w = Math.round(0.003 * RATE), sum = new Float64Array(x.length + 1), env = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) sum[i + 1] = sum[i] + Math.abs(x[i]);
  for (let i = 0; i < x.length; i++) { const a = Math.max(0, i - w), b = Math.min(x.length, i + w); env[i] = (sum[b] - sum[a]) / (b - a); }
  return env;
}

describe("purr", () => {
  it("is a loop of two breaths, finite, peaking at 0.8", () => {
    expect(x.length).toBe(Math.round(PURR_SECONDS * RATE));
    expect(PURR_SECONDS).toBe(BREATH * 2);
    expect(x.every(Number.isFinite)).toBe(true);
    expect(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0)).toBeCloseTo(0.8, 5);
  });
  it("has no DC offset", () => {
    const mean = x.reduce((a, b) => a + b, 0) / x.length;
    expect(Math.abs(mean)).toBeLessThan(0.01);
  });
  it("wraps without a click", () => {
    let typical = 0;
    for (let i = 1; i < x.length; i++) typical += Math.abs(x[i] - x[i - 1]);
    typical /= x.length - 1;
    expect(Math.abs(x[0] - x[x.length - 1])).toBeLessThan(typical * 8);
  });
  it("pulses 20-32 times a second in both breaths", () => {
    const env = envelope(), step = Math.round(0.002 * RATE);
    for (const [from, to] of [[0.3, 1.1], [1.6, 2.1], [2.7, 3.5], [4.0, 4.5]]) {
      const sm: number[] = [];
      for (let i = Math.round(from * RATE); i < to * RATE; i += step) sm.push(env[i]);
      const top = Math.max(...sm);
      let peaks = 0;
      for (let i = 2; i < sm.length - 2; i++) if (sm[i] > sm[i - 1] && sm[i] >= sm[i + 1] && sm[i] > sm[i - 2] && sm[i] > sm[i + 2] && sm[i] > top * 0.25) peaks++;
      expect(peaks / (to - from)).toBeGreaterThan(20);
      expect(peaks / (to - from)).toBeLessThan(32);
    }
  });
  it("has a louder out-breath, a quieter in-breath and a dip between", () => {
    const env = envelope(), at = (p: number, q: number) => { let m = 0; for (let i = Math.round(p * RATE); i < q * RATE; i++) m = Math.max(m, env[i]); return m; };
    const out = at(0.2, 1.2), inn = at(1.5, 2.2), dip = at(1.33, 1.42);
    expect(out).toBeGreaterThan(inn * 1.3);
    expect(inn).toBeGreaterThan(dip * 1.5);
    expect(dip).toBeGreaterThan(0);
  });
  it("keeps its energy where small speakers can play it", () => {
    expect(band(150, 700)).toBeGreaterThan(0.6);
    expect(band(3000, RATE / 2)).toBeLessThan(0.03);
  });
  it("is the same every time", () => {
    expect(purr(RATE)).toEqual(x);
  });
});
