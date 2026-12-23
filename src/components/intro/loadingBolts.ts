import { hash } from "@/lib/curves";

/** Smooth 1D noise, -0.5 to 0.5. */
const noise = (x: number, seed: number) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, seed) * (1 - k) + hash(i + 1, seed) * k - 0.5; };
type P = readonly [number, number];

/**
 * Lightning over the finished logo, in the film's style: rebuilt 30 times a second, four octaves of
 * noise, white-blue core in a blue glow. Drawn in 2D so it needs nothing from the 3D scene. Returns a stop function.
 */
export function strikeLogo(ms: number): () => void {
  const c = document.querySelector<HTMLCanvasElement>(".intro-bolts"), mark = document.querySelector(".intro-mark"), g = c?.getContext("2d"); if (!c || !mark || !g) return () => {};
  const W = (c.width = innerWidth), H = (c.height = innerHeight), b = mark.getBoundingClientRect(), u = b.height / 100, cy = b.top + b.height * 0.5, begin = performance.now(); let id = 0, last = -1;
  const bolt = (A: P, B: P, seed: number, amp: number, w: number, light: number) => {
    const n = 34, len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len, p = new Path2D();
    for (let i = 0; i <= n; i++) { const k = i / n; let o = 0, f = 5, a = 1; for (let j = 0; j < 4; j++) { o += noise(k * f, seed * 7.1 + j * 3.7) * a; f *= 2.3; a *= 0.56; } o *= amp * len * Math.sin(Math.PI * k) ** 0.55; const x = A[0] + (B[0] - A[0]) * k + nx * o, y = A[1] + (B[1] - A[1]) * k + ny * o; if (i) p.lineTo(x, y); else p.moveTo(x, y); }
    for (const [size, color, alpha] of [[9, "#0a3dff", 0.16], [4, "#1f6bff", 0.4], [1.3, "#cfe6ff", 1]] as const) { g.lineWidth = Math.max(w * size, 0.8); g.strokeStyle = color; g.globalAlpha = Math.min(alpha * light, 1); g.stroke(p); }
  };
  const draw = (now: number) => {
    const t = (now - begin) / ms; if (t >= 1) { g.clearRect(0, 0, W, H); return; } id = requestAnimationFrame(draw);
    const tick = Math.floor(((now - begin) / 1000) * 30); if (tick === last || t < 0) return; last = tick;
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter"; g.lineJoin = "round";
    const r = (i: number, k = 0) => hash(tick * 1.37 + i * 13.1, k + i), inX = (k: number) => b.left + b.width * k, edge = (k: number): P => [inX(k), cy + (r(k * 9, 2) < 0.5 ? -1 : 1) * b.height * 0.33];
    // The strike: out of the dark above, onto the letters.
    const hit = Math.max(1 - t / 0.42, 0);
    if (hit > 0) for (let i = 0; i < 3; i++) { const to: P = [inX(0.16 + i * 0.34), cy - b.height * 0.3], from: P = [to[0] + (i - 1) * W * 0.16 + (hash(i, 3) - 0.5) * W * 0.12, -20]; bolt(from, to, i + Math.floor(tick / 2) * 5, 0.3, u * 1.15, hit * 1.5); const m: P = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]; bolt(m, [m[0] + (r(i, 4) - 0.5) * W * 0.22, m[1] + H * 0.14], i + 40 + tick, 0.35, u * 0.55, hit); }
    // Then current crawling over the letters and snapping off them.
    const live = Math.min(t / 0.12, 1) * (1 - t) ** 0.7;
    for (let i = 0; i < 9; i++) { if (r(i, 7) < 0.25) continue; const k = r(i, 1); bolt(edge(k), edge(Math.min(k + 0.1 + r(i, 5) * 0.16, 1)), i + 80 + tick, 0.5, u * 0.6, live); }
    for (let i = 0; i < 8; i++) { if (r(i, 9) < 0.4) continue; const a = edge(r(i, 3)), an = Math.atan2((a[1] - cy) * 2.2, a[0] - inX(0.5)) + (r(i, 6) - 0.5), k = b.height * (0.35 + 0.75 * r(i, 8)); bolt(a, [a[0] + Math.cos(an) * k, a[1] + Math.sin(an) * k], i + 120 + tick, 0.4, u * 0.5, live * 0.9); }
  };
  id = requestAnimationFrame(draw); return () => { cancelAnimationFrame(id); g.clearRect(0, 0, W, H); };
}
