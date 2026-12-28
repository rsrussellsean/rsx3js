import { TAU, dice, blank, level, type Samples } from "./shape";

/** How many different mews there are; `which` wraps round. */
export const MEWS = 3;

/** Pitch path in Hz: [fraction of the sound, Hz]. Kitten range, up fast then easing down (or ending on a question). */
const PITCH: number[][][] = [
  [[0, 540], [0.12, 820], [0.35, 760], [0.62, 640], [0.82, 760], [1, 930]], // questioning, ends upwards
  [[0, 600], [0.2, 930], [0.5, 780], [1, 560]],                              // plain, rises then settles
  [[0, 760], [0.22, 970], [0.55, 860], [1, 790]],                            // short and chirpy
];
/** Mouth path: [fraction, F1, F2, F3, F2 weight, F3 weight, loudness, tilt]; a low tilt (Hz) makes the sound dull. Closed "m" (dull, nasal) -> open "e/a" -> round "oo". */
const M = [380, 1100, 2200, 0.2, 0.08, 0.5, 500], A = [750, 1700, 2900, 1, 0.6, 1, 4000], E = [560, 2200, 3000, 1.1, 0.7, 1, 4000], OO = [450, 850, 2400, 0.5, 0.15, 0.8, 600];
const MOUTH: number[][][] = [
  [[0, ...M], [0.22, ...E], [0.5, ...A], [0.8, ...OO], [1, ...OO]],
  [[0, ...M], [0.28, ...A], [0.55, ...A], [0.85, ...OO], [1, ...OO]],
  [[0, ...M], [0.3, ...E], [0.65, ...E], [1, ...OO]],
];
const SECONDS = [0.52, 0.46, 0.32];
const BAND = [150, 200, 300];
const BLOCK = 32;

/** Smoothly blend between the keys either side of `u`, writing the values (without the time) into `out`. */
function at(keys: number[][], u: number, out: number[]) {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1];
  const k = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))), s = k * k * (3 - 2 * k);
  for (let j = 1; j < a.length; j++) out[j - 1] = a[j] + (b[j] - a[j]) * s;
}
/** A resonance's pull on frequency `f`: 1 at its centre, falling away either side. */
const peak = (f: number, centre: number, width: number) => 1 / (1 + ((f - centre) / width) ** 2);

/** The little mew a cat makes when picked up: a gliding harmonic voice through moving resonances (m, then e/a, then oo) with a breath of noise. */
export function mew(rate: number, which: number): Samples {
  const v = ((Math.round(which) % MEWS) + MEWS) % MEWS;
  const out = blank(SECONDS[v], rate), n = out.length, rnd = dice(1301 + v * 17);
  // Harmonics stop well below the rate's limit (aliasing) and below 7.5 kHz (stay soft, never shrill).
  const top = Math.min(0.45 * rate, 7500), gain = new Float32Array(Math.ceil(top / 400) + 2);
  const p = [0], m = [0, 0, 0, 0, 0, 0, 0];
  const hiss = Math.exp(-TAU * 2500 / rate);
  let phase = 0, h1 = 0, h2 = 0, h3 = 0, h4 = 0, count = 1;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), t = i / rate;
    if (i % BLOCK === 0) {
      at(PITCH[v], u, p); at(MOUTH[v], u, m);
      count = Math.max(1, Math.min(gain.length, Math.floor(top / p[0])));
      for (let h = 1; h <= count; h++) {
        const f = h * p[0];
        gain[h - 1] = (peak(f, m[0], BAND[0]) + m[3] * peak(f, m[1], BAND[1]) + m[4] * peak(f, m[2], BAND[2]) + 0.02) * Math.exp(-f / m[6]) / h ** 1.1;
      }
    }
    // Vibrato fades in after the first rise so the start stays clean.
    const f0 = p[0] * (1 + 0.02 * Math.sin(TAU * 6.5 * t) * Math.min(1, t / 0.12));
    phase += f0 / rate;
    // One sin and cos per sample; each next harmonic follows from the last two (cheap, and exact enough).
    const w = TAU * phase, c2 = 2 * Math.cos(w);
    let s = 0, prev = 0, cur = Math.sin(w);
    for (let h = 1; h <= count; h++) { s += gain[h - 1] * cur; const next = c2 * cur - prev; prev = cur; cur = next; }
    // Soft start and end: raised-cosine fades.
    const fade = Math.min(1, t / 0.04, (n / rate - t) / 0.09), soft = Math.sin(Math.min(1, Math.max(0, fade)) * Math.PI / 2) ** 2;
    // Breath: noise smoothed four times so it is a gentle hush, not a hiss.
    h1 = h1 * hiss + (rnd() - 0.5) * (1 - hiss); h2 = h2 * hiss + h1 * (1 - hiss); h3 = h3 * hiss + h2 * (1 - hiss); h4 = h4 * hiss + h3 * (1 - hiss);
    out[i] = (s * m[5] + h4 * 0.8 * m[5]) * soft;
  }
  return level(out, 0.8);
}
