import { describe, expect, it } from "vitest";
import { fire } from "../src/worlds/contact/sounds/fire";

const RATE = 44100;
const s = fire(RATE);
const rms = (a: ArrayLike<number>, from = 0, to = a.length) => { let e = 0; for (let i = from; i < to; i++) e += a[i] * a[i]; return Math.sqrt(e / (to - from)); };
/** Mean absolute step between neighbours. */
const step = (a: ArrayLike<number>, from: number, to: number) => { let e = 0; for (let i = from + 1; i < to; i++) e += Math.abs(a[i] - a[i - 1]); return e / (to - from - 1); };

describe("fire", () => {
  it("is mono, 12 seconds long, finite, peaking at 0.8", () => {
    expect(s.length).toBe(12 * RATE);
    expect(s.every(Number.isFinite)).toBe(true);
    let top = 0; for (const v of s) top = Math.max(top, Math.abs(v));
    expect(top).toBeCloseTo(0.8, 5);
  });

  it("has no DC offset", () => {
    let sum = 0; for (const v of s) sum += v;
    expect(Math.abs(sum / s.length)).toBeLessThan(0.01);
  });

  it("loops without a click or a jump in level", () => {
    const join = Math.abs(s[0] - s[s.length - 1]), ordinary = step(s, 0, s.length);
    expect(join).toBeLessThan(ordinary * 6);
    const before = rms(s, s.length - 4410), after = rms(s, 0, 4410);
    expect(before / after).toBeGreaterThan(0.4);
    expect(before / after).toBeLessThan(2.5);
  });

  it("keeps most of its energy low, like a rumble", () => {
    // One-pole low-pass at about 400 Hz; compare what is left with the whole.
    const a = 1 - Math.exp(-2 * Math.PI * 400 / RATE);
    let y = 0, low = 0, all = 0;
    for (const v of s) { y += a * (v - y); low += y * y; all += v * v; }
    expect(low / all).toBeGreaterThan(0.55);
  });

  it("has distinct, irregular crackles over the bed", () => {
    const crest = 0.8 / rms(s); expect(crest).toBeGreaterThan(8); expect(crest).toBeLessThan(25);
    // Listen above about 1000 Hz, where a crackle is heard and the rumble is not, in 5 ms windows.
    const a = 1 - Math.exp(-2 * Math.PI * 1000 / RATE), size = Math.round(RATE * 0.005), snaps: number[] = []; let x = 0, y = 0, sum = 0;
    s.forEach((v, i) => { x += a * (v - x); const h = v - x; y += a * (h - y); sum += (h - y) ** 2; if (i % size === size - 1) { snaps.push(Math.sqrt(sum / size)); sum = 0; } });
    const quiet = [...snaps].sort((m, n) => m - n)[snaps.length >> 1], starts = snaps.flatMap((e, i) => (e > quiet * 4 && !(snaps[i - 1] > quiet * 4) ? [i] : []));
    expect(Math.max(...snaps) / quiet).toBeGreaterThan(20); expect(starts.length).toBeGreaterThan(100); expect(starts.length).toBeLessThan(400);
    // No rhythm: the gaps between them vary a lot.
    const gaps = starts.slice(1).map((v, i) => v - starts[i]), mean = gaps.reduce((m, n) => m + n, 0) / gaps.length;
    expect(Math.sqrt(gaps.reduce((m, g) => m + (g - mean) ** 2, 0) / gaps.length) / mean).toBeGreaterThan(0.5);
  });

  it("is the same every time", () => {
    const b = fire(RATE);
    expect(b.length).toBe(s.length);
    expect(b.every((v, i) => v === s[i])).toBe(true);
  });
});
