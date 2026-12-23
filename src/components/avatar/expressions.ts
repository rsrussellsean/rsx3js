import type { Face } from "./rig";

/** Calm and unimpressed by default; the smirk is earned. */
export const EXPRESSIONS = {
  neutral: { yaw: 0, pitch: 0, blink: 0, squint: 0, brow: 0, smirk: 0 },
  focused: { yaw: 0, pitch: 0, blink: 0, squint: 0.55, brow: 0.8, smirk: 0 },
  smirk: { yaw: 0, pitch: 0, blink: 0, squint: 0.3, brow: -0.25, smirk: 1 },
} satisfies Record<string, Face>;
export type ExpressionName = keyof typeof EXPRESSIONS;

export function mixFace(a: Face, b: Face, k: number): Face {
  const o = { ...a }; for (const key of Object.keys(o) as (keyof Face)[]) o[key] = a[key] + (b[key] - a[key]) * k; return o;
}
