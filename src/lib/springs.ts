/** Closed-form damped springs. No simulation state, so scrubbing always agrees with playback. */
export interface Impulse { time: number; dir: readonly [number, number, number]; freq?: number; damping?: number }

export const ring = (dt: number, freq = 4, damping = 5) => (dt <= 0 ? 0 : Math.exp(-damping * dt) * Math.sin(dt * freq * Math.PI * 2));

export function sumImpulses(list: readonly Impulse[], t: number): [number, number, number] {
  const o: [number, number, number] = [0, 0, 0];
  for (const i of list) { const k = ring(t - i.time, i.freq, i.damping); o[0] += i.dir[0] * k; o[1] += i.dir[1] * k; o[2] += i.dir[2] * k; }
  return o;
}
