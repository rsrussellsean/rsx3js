import { expect, it } from "vitest";
import { Pace } from "@/styles3d/pace";

const run = (p: Pace, gap: number, frames: number, from = 1000) => { let drawn = 0; for (let i = 0; i < frames; i++) if (p.tick(from + i * gap)) drawn++; return drawn; };

it("a 120 Hz screen still draws about 60 times a second", () => { const n = run(new Pace(), 1000 / 120, 240); expect(n).toBeGreaterThan(115); expect(n).toBeLessThan(127); });
it("a 60 Hz screen draws every frame and stays sharp", () => { const p = new Pace(), d = p.detail; expect(run(p, 1000 / 60, 200)).toBeGreaterThan(197); expect(p.detail).toBe(d); });
it("a slow computer gets a softer picture, down to the last step", () => { const p = new Pace([1.5, 1, 0.8], 0); run(p, 40, 400); expect(p.detail).toBe(0.8); });
it("coming back from another tab does not lower the sharpness", () => { const p = new Pace(), d = p.detail; run(p, 1000 / 60, 40); run(p, 1000 / 60, 40, 90000); expect(p.detail).toBe(d); });
