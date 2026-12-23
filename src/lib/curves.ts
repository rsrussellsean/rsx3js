/** Keyframe tracks: smooth, no overshoot, and a pure function of time. */
export type Key<T> = readonly [time: number, value: T];

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smoother = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10); };
/** Rises over [a,b], holds, falls over [c,d]. */
export const window4 = (a: number, b: number, c: number, d: number, x: number) => smooth(a, b, x) * (1 - smooth(c, d, x));

/** Monotone cubic (Fritsch-Carlson): velocity stays continuous through every key. */
export function track(keys: readonly Key<number>[]): (t: number) => number {
  const n = keys.length, x = keys.map((k) => k[0]), y = keys.map((k) => k[1]);
  if (n === 1) return () => y[0];
  const d: number[] = [], m: number[] = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]));
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) continue;
    const h0 = x[i] - x[i - 1], h1 = x[i + 1] - x[i], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0;
    m[i] = (w0 + w1) / (w0 / d[i - 1] + w1 / d[i]);
  }
  return (t) => {
    if (t <= x[0]) return y[0];
    if (t >= x[n - 1]) return y[n - 1];
    let i = 0; while (t > x[i + 1]) i++;
    const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * y[i] + (s3 - 2 * s2 + s) * h * m[i] + (-2 * s3 + 3 * s2) * y[i + 1] + (s3 - s2) * h * m[i + 1];
  };
}

export type V3 = readonly [number, number, number];
export function track3(keys: readonly Key<V3>[]): (t: number) => [number, number, number] {
  const c = [0, 1, 2].map((i) => track(keys.map(([t, v]) => [t, v[i]] as const)));
  return (t) => [c[0](t), c[1](t), c[2](t)];
}

/** Stable pseudo-random number in [0,1) from integers. */
export const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
