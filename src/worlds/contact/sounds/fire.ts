import { TAU, dice, blank, level, type Samples } from "./shape";

const SECONDS = 12;
/** How loud the rumble is before the crackles are added (the filtered noise is quiet, so this lifts it). */
const BED = 0.3;

/** A soft wood fire: a low breathing rumble with irregular crackles on top. Loops without a seam. */
export function fire(rate: number): Samples {
  const out = blank(SECONDS, rate), n = out.length, rnd = dice(1407);

  // Rumble: white noise kept between about 110 and 380 Hz, because laptop and phone speakers play nothing much lower. It starts a little before the end of the loop, so the filters are already settled at the start and the end flows into it.
  const white = new Float32Array(n);
  for (let i = 0; i < n; i++) white[i] = rnd() * 2 - 1;
  const a1 = 1 - Math.exp(-TAU * 260 / rate), a2 = 1 - Math.exp(-TAU * 380 / rate), a3 = 1 - Math.exp(-TAU * 110 / rate);
  let p = 0, q = 0, low = 0;
  for (let i = n - 4000; i < n; i++) { p += a1 * (white[i] - p); q += a2 * (p - q); low += a3 * (q - low); }
  // Breathing: whole numbers of cycles over the loop (3 and 7), done with turning pairs instead of sin() per sample, so it is quick and the swell also joins up.
  const [c1, s1, c2, s2] = [Math.cos(TAU * 3 / n), Math.sin(TAU * 3 / n), Math.cos(TAU * 7 / n), Math.sin(TAU * 7 / n)];
  const ph1 = rnd() * TAU, ph2 = rnd() * TAU;
  let x1 = Math.cos(ph1), y1 = Math.sin(ph1), x2 = Math.cos(ph2), y2 = Math.sin(ph2);
  for (let i = 0; i < n; i++) {
    p += a1 * (white[i] - p); q += a2 * (p - q); low += a3 * (q - low);
    out[i] = (q - low) * (0.7 + 0.2 * y1 + 0.1 * y2) * BED;
    const u1 = x1 * c1 - y1 * s1, u2 = x2 * c2 - y2 * s2; y1 = x1 * s1 + y1 * c1; y2 = x2 * s2 + y2 * c2; x1 = u1; x2 = u2;
  }

  // Crackles: a short burst of noise with a fast fade, softened twice and with its deep end taken off, so it snaps like wood instead of hissing. Many tiny ticks, a few big pops, some in clusters. They wrap past the end into the start.
  const crack = (at: number, size: number) => {
    const ms = 2 + 28 * Math.pow(rnd(), 2) * Math.min(1, size * 1.4), len = Math.max(8, Math.round(ms * rate / 1000));
    const a = 1 - Math.exp(-TAU * (900 + 2600 * rnd()) / rate), fade = Math.exp(-5.5 / len), sign = rnd() < 0.5 ? -1 : 1;
    const src = Math.floor(rnd() * n);
    let lp = 0, soft = 0, deep = 0, env = size, pos = at % n;
    for (let k = 0; k < len; k++) {
      lp += a * (white[(src + k) % n] - lp);
      soft += a * (lp - soft); deep += a3 * 3 * (soft - deep); const d = (soft - deep) * sign * 0.6 / Math.sqrt(a);
      out[pos] += d * env; env *= fade; if (++pos === n) pos = 0;
    }
  };
  const ticks = Math.round(SECONDS * 22), pops = Math.round(SECONDS * 1.6);
  for (let k = 0; k < ticks + pops; k++) {
    const pop = k >= ticks, at = Math.floor(rnd() * n);
    const size = pop ? 0.4 + 0.25 * rnd() : 0.1 + 0.34 * Math.pow(rnd(), 2);
    crack(at, size);
    if (rnd() < (pop ? 0.2 : 0.3)) for (let c = 1 + Math.floor(rnd() * 3); c > 0; c--) crack(at + Math.floor((0.004 + rnd() * 0.05) * rate * (4 - c)), size * (0.2 + 0.5 * rnd()));
  }
  return level(out, 0.8);
}
