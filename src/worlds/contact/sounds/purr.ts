import { blank, dice, level, TAU, type Samples } from "./shape";

/** Seconds in one breath (out then in) and in the whole loop. The loop is two whole breaths, so its end meets its start. */
export const BREATH = 2.4;
export const PURR_SECONDS = BREATH * 2;

/** Where a moment sits in a breath: how loud, how fast, how deep and how breathy. Out-breath first, then a short dip, the in-breath, a dip. */
function breath(p: number) {
  const out = p < 0.55;
  const swell = out ? Math.sin(Math.PI * Math.min(1, p / 0.55)) : Math.sin(Math.PI * Math.min(1, Math.max(0, (p - 0.6) / 0.37)));
  return out
    ? { amp: 0.12 + 0.88 * swell, pulses: 24, pitch: 215, air: 0.35 }
    : { amp: 0.08 + 0.42 * swell, pulses: 27.5, pitch: 255, air: 0.6 };
}

/** A small contented purr: a train of soft throaty pulses (~25 a second) riding two breaths. Each pulse is a damped low resonance plus a breath of filtered noise, with real energy at 150-700 Hz so laptop and phone speakers can play it. Pulses are written round the loop's end, so it repeats without a click. */
export function purr(rate: number): Samples {
  const out = blank(PURR_SECONDS, rate), n = out.length, rnd = dice(0x9a77);
  const tail = Math.round(0.05 * rate);
  for (let t = 0.004; t < PURR_SECONDS - 0.01;) {
    const b = breath((t % BREATH) / BREATH);
    const amp = b.amp * (0.75 + 0.5 * rnd());
    const f = b.pitch * (0.9 + 0.2 * rnd()), f2 = f * (2.1 + 0.3 * rnd());
    const w = (TAU * f) / rate, w2 = (TAU * f2) / rate;
    const r = Math.exp(-1 / (rate * (0.007 + 0.004 * rnd()))), r2 = Math.exp(-1 / (rate * 0.004));
    const c1 = 2 * r * Math.cos(w), c2 = 2 * r2 * Math.cos(w2);
    let lo = 0, hi = 0, lo2 = 0, lo3 = 0;
    // Kick both resonators with one impulse each, so they ring and fade by themselves.
    let y1 = Math.sin(w), y0 = 0, z1 = 0.5 * Math.sin(w2), z0 = 0;
    const start = Math.round(t * rate), air = b.air * 0.55;
    for (let k = 0; k < tail; k++) {
      const ring = y1 + z1;
      const next = c1 * y1 - r * r * y0, next2 = c2 * z1 - r2 * r2 * z0;
      y0 = y1; y1 = next; z0 = z1; z1 = next2;
      // Noise: three soft low-pass steps for warmth, minus a slow one to drop the rumble below ~150 Hz.
      lo += 0.2 * (rnd() * 2 - 1 - lo); lo2 += 0.25 * (lo - lo2); lo3 += 0.3 * (lo2 - lo3); hi += 0.02 * (lo3 - hi);
      const fade = Math.exp(-k / (rate * 0.009)), rise = k < 60 ? Math.sin((Math.PI / 2) * (k / 60)) ** 2 : 1;
      const s = (ring * 0.9 + (lo3 - hi) * air * 9) * fade * rise * amp;
      const idx = (start + k) % n;
      out[idx] += s;
    }
    t += (1 / b.pulses) * (0.88 + 0.24 * rnd());
  }
  return level(out, 0.8);
}
