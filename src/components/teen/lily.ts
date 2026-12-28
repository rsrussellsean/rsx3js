/** Crimson and ivory spider lilies, embroidered onto the haori. Drawn once onto a canvas laid flat over the coat, so a flower never slides on the cloth. */
import { CanvasTexture, LinearMipmapLinearFilter } from "three";

/** The stretch of coat the canvas covers, in head units: the front on the left half, the back on the right. */
export const CLOTH = { x: 3.6, top: 0.25, tall: 7.3 };
const RED = "#dc2039", IVORY = "#f1dfc5", GOLD = "#b98a43";
type Flower = [x: number, y: number, size: number, colour: string, lean: number, stem: number];

/** Frame 04 is the master: on his right shoulder red above ivory, on his left ivory above red. */
const FRONT: Flower[] = [
  [-1.04, -1.22, 0.68, RED, -0.15, 0.9], [-1.58, -2.16, 0.71, IVORY, 0.25, 1.1], [-2.30, -3.02, 0.57, RED, -0.3, 0.6], [-1.62, -3.36, 0.46, IVORY, 0.4, 0.5], [-2.35, -5.95, 0.74, IVORY, 0.1, 0.8], [-1.95, -4.75, 0.50, RED, -0.3, 0.6],
  [1.00, -1.26, 0.66, IVORY, 0.2, 1.0], [1.55, -2.14, 0.71, RED, -0.2, 1.1], [2.28, -3.00, 0.57, IVORY, 0.3, 0.6], [1.60, -3.34, 0.46, RED, -0.4, 0.5], [2.35, -5.95, 0.74, IVORY, 0, 0.8], [1.95, -4.75, 0.50, RED, 0.3, 0.6],
];
const BACK: Flower[] = [
  [-0.42, -1.55, 0.89, RED, -0.2, 1.4], [0.52, -2.55, 0.82, IVORY, 0.25, 1.4], [-1.52, -2.10, 0.68, IVORY, 0.2, 1.0], [1.50, -2.05, 0.68, RED, -0.2, 1.0], [-2.25, -3.05, 0.55, RED, 0, 0.6], [2.25, -3.05, 0.55, IVORY, 0, 0.6],
  [-1.05, -4.55, 0.68, IVORY, 0.1, 0.9], [0.95, -4.75, 0.64, RED, -0.1, 0.8], [0.05, -5.75, 0.70, IVORY, 0.2, 0.6], [-1.9, -5.9, 0.6, RED, 0, 0.6], [1.9, -6.0, 0.6, IVORY, 0, 0.6],
];

function flower(c: CanvasRenderingContext2D, size: number, colour: string, lean: number, stem: number) {
  const P = Math.PI, blade = (pts: [number, number][], wide: number) => {
    // A petal: a stroke that swells in the middle and curls at the end.
    const n = 26, at = (t: number) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * pts[0][k] + 3 * u * u * t * pts[1][k] + 3 * u * t * t * pts[2][k] + t * t * t * pts[3][k]); };
    const a: number[][] = [], b: number[][] = []; for (let i = 0; i <= n; i++) { const t = i / n, p = at(t), q = at(Math.min(1, t + 0.01)), o = at(Math.max(0, t - 0.01)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, w = wide * Math.sin(P * Math.min(1, t * 0.86 + 0.1)) ** 0.8; a.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); b.unshift([p[0] + (dy / l) * w, p[1] - (dx / l) * w]); }
    c.beginPath(); [...a, ...b].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill();
  };
  c.save(); c.rotate(lean); c.scale(size, size); c.lineCap = "round";
  c.strokeStyle = colour; c.lineWidth = 0.034; c.beginPath(); c.moveTo(0, 0.08); c.bezierCurveTo(0.05, 0.5 * stem, -0.12, 0.9 * stem, 0.02 + lean * 0.4, 1.35 * stem); c.stroke();
  c.fillStyle = colour;
  // Petals fan nearly all the way round, each one arching out and curling back under itself.
  for (let i = 0; i < 14; i++) {
    const s = i / 13 - 0.5, a = s * 5.0, side = Math.sign(s || 1), long = 0.62 - Math.abs(s) * 0.12 + (i % 3) * 0.07, curl = side * (1.3 + (i % 2) * 0.55), dir = (r: number, t: number): [number, number] => [Math.sin(t) * r, -Math.cos(t) * r];
    const p1 = dir(long * 0.45, a * 0.62), p2 = dir(long * 1.12, a * 0.86), e = dir(long * 1.02, a * 1.04), bend = dir(0.27, a + curl * 1.7); blade([[0, 0], p1, p2, [e[0] + bend[0], e[1] + bend[1]]], 0.030);
  }
  // Long stamens sweep out past the petals and tip upwards.
  for (let i = 0; i < 20; i++) {
    const s = i / 19 - 0.5, side = Math.sign(s || 1), a = s * 4.3, r = 0.98 + ((i * 7) % 5) * 0.04 - Math.abs(s) * 0.10, end = a - side * 0.24; c.lineWidth = 0.015; c.beginPath(); c.moveTo(0, 0); const e = [Math.sin(end) * r, -Math.cos(end) * r]; c.quadraticCurveTo(Math.sin(a * 1.1) * r * 0.74, -Math.cos(a * 1.1) * r * 0.74, e[0], e[1]); c.stroke(); c.beginPath(); c.ellipse(e[0], e[1], 0.026, 0.016, end, 0, 7); c.fill();
  }
  c.fillStyle = GOLD; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc((i - 2) * 0.035, -0.02 - (i % 2) * 0.03, 0.016, 0, 7); c.fill(); }
  c.restore();
}

export function embroidery(side = 2048) {
  const canvas = document.createElement("canvas"), k = side / (CLOTH.x * 2); canvas.width = side * 2; canvas.height = Math.round(k * CLOTH.tall); const c = canvas.getContext("2d")!;
  [FRONT, BACK].forEach((set, half) => { c.save(); c.beginPath(); c.rect(half * side, 0, side, canvas.height); c.clip(); for (const [x, y, size, colour, lean, stem] of set) { c.save(); c.translate(half * side + (x + CLOTH.x) * k, (CLOTH.top - y) * k); c.scale(k, k); flower(c, size, colour, lean, stem); c.restore(); } c.restore(); });
  const t = new CanvasTexture(canvas); t.flipY = false; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; return t;
}
