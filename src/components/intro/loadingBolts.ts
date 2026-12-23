import { hash } from "@/lib/curves";

/** Smooth 1D noise, -0.5 to 0.5. */
const noise = (x: number, seed: number) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, seed) * (1 - k) + hash(i + 1, seed) * k - 0.5; };
type P = readonly [number, number];

/**
 * A small bolt across the finished logo, left to right, in the film's style: rebuilt 30 times a second, four octaves of
 * noise, white-blue core in a blue glow. Drawn in 2D so it needs nothing from the 3D scene. Returns a stop function.
 */
export function strikeLogo(ms: number): () => void {
  const c = document.querySelector<HTMLCanvasElement>(".intro-bolts"), mark = document.querySelector(".intro-mark"), g = c?.getContext("2d"); if (!c || !mark || !g) return () => {};
  const W = (c.width = innerWidth), H = (c.height = innerHeight), b = mark.getBoundingClientRect(), u = b.height / 100, cy = b.top + b.height * 0.5, begin = performance.now(); let id = 0, last = -1;
  const bolt = (A: P, B: P, seed: number, amp: number, w: number, light: number) => {
    const n = 96, len = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / len, ny = (B[0] - A[0]) / len, p = new Path2D();
    for (let i = 0; i <= n; i++) { const k = i / n; let o = 0, f = 5, a = 1; for (let j = 0; j < 4; j++) { o += noise(k * f, seed * 7.1 + j * 3.7) * a; f *= 2.3; a *= 0.56; } o *= amp * len * Math.sin(Math.PI * k) ** 0.55; const x = A[0] + (B[0] - A[0]) * k + nx * o, y = A[1] + (B[1] - A[1]) * k + ny * o; if (i) p.lineTo(x, y); else p.moveTo(x, y); }
    for (const [size, color, alpha] of [[9, "#0a3dff", 0.16], [4, "#1f6bff", 0.4], [1.3, "#cfe6ff", 1]] as const) { g.lineWidth = Math.max(w * size, 0.8); g.strokeStyle = color; g.globalAlpha = Math.min(alpha * light, 1); g.stroke(p); }
  };
  const draw = (now: number) => {
    const t = (now - begin) / ms; if (t >= 1) { g.clearRect(0, 0, W, H); return; } id = requestAnimationFrame(draw);
    const tick = Math.floor(((now - begin) / 1000) * 30); if (tick === last || t < 0) return; last = tick;
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter"; g.lineJoin = "round";
    // One thin, almost straight bolt: its head shoots from the left edge of the screen, through the letters, to the right edge and the tail follows it out.
    const ease = (k: number) => { const x = Math.min(Math.max(k, 0), 1); return x * x * (3 - 2 * x); }, x0 = -10, x1 = W + 10;
    const head = x0 + (x1 - x0) * ease(t / 0.36), tail = x0 + (x1 - x0) * ease((t - 0.2) / 0.34), light = 1; if (head - tail < 4) return; const sway = Math.min((b.height * 0.13) / (head - tail), 0.03); // same height however long it is
    bolt([tail, cy], [head, cy], tick, sway, u * 0.8, light * 1.3); bolt([tail, cy], [head, cy], tick + 50, sway * 1.6, u * 0.35, light * 0.6);
    // A few tiny sparks at the leading tip while it travels.
    if (t < 0.38) for (let i = 0; i < 3; i++) { const an = (hash(tick + i * 13.1, i) - 0.5) * 2.4, k = b.height * (0.12 + 0.14 * hash(tick + i * 7.7, 4)); bolt([head, cy], [head + Math.cos(an) * k, cy + Math.sin(an) * k], tick + i * 9 + 90, 0.25, u * 0.35, 0.9); }
  };
  id = requestAnimationFrame(draw); return () => { cancelAnimationFrame(id); g.clearRect(0, 0, W, H); };
}
