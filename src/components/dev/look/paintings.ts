/** Pictures drawn in code for the look test. */
import { CanvasTexture, SRGBColorSpace } from "three";

const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function canvas(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d")!); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }

/** A cobalt wall laid in thick strokes that follow slow whirlpools of air. */
export const swirlWall = () => canvas(2048, 820, (g) => {
  const eyes = [[250, 250, 150, 1], [760, 150, 105, -1], [1130, 330, 175, 1], [1610, 170, 130, -1], [1900, 420, 130, 1], [560, 480, 110, 1]];
  g.fillStyle = "#1c3f86"; g.fillRect(0, 0, 2048, 820); g.lineCap = "round";
  const cool = ["#16336f", "#1f4d9e", "#2a63bd", "#3b7fd0", "#5f9fd8", "#1a2f63", "#2f8aa8"], warm = ["#f3d27a", "#e9b94c", "#bcd3a0", "#8fc3cf"];
  for (let i = 0; i < 9500; i++) {
    let x = rnd(i, 1) * 2048, y = rnd(i, 2) * 820, near = 0; const len = 5 + Math.floor(rnd(i, 3) * 6);
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < len; s++) { let vx = 1.1 + 0.5 * Math.sin(y / 90 + x / 260), vy = 0.55 * Math.sin(x / 130 + y / 210); near = 0; for (const [ex, ey, r, d] of eyes) { const dx = x - ex, dy = y - ey, q = Math.hypot(dx, dy) || 1, f = Math.exp(-((q / r) ** 2) * 0.9) * 3.4; vx += (-dy / q) * d * f - (dx / q) * f * 0.12; vy += (dx / q) * d * f - (dy / q) * f * 0.12; near = Math.max(near, Math.exp(-((q / (r * 0.42)) ** 2))); } const l = Math.hypot(vx, vy) || 1; x += (vx / l) * 8; y += (vy / l) * 8; g.lineTo(x, y); }
    g.strokeStyle = rnd(i, 5) < near * 0.85 ? warm[Math.floor(rnd(i, 6) * 4)] : cool[Math.floor(rnd(i, 7) * 7)]; g.lineWidth = 5 + rnd(i, 8) * 6; g.stroke();
  }
});

/** What he is painting: the café in the snow, the next world. */
export const nightCafe = () => canvas(1000, 620, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 620); sky.addColorStop(0, "#142a5e"); sky.addColorStop(0.6, "#3f6db0"); sky.addColorStop(1, "#8db4dc"); g.fillStyle = sky; g.fillRect(0, 0, 1000, 620);
  g.fillStyle = "#1c2c5a"; for (let i = 0; i < 12; i++) { const h = 150 + rnd(i, 1) * 170; g.fillRect(i * 88 - 20, 470 - h, 78, h); } g.fillStyle = "#ffd479"; for (let i = 0; i < 60; i++) if (rnd(i, 4) > 0.4) g.fillRect((i % 20) * 52, 210 + Math.floor(i / 20) * 74, 15, 22);
  g.fillStyle = "#6b3527"; g.fillRect(300, 190, 420, 300); g.fillStyle = "#ffb44a"; g.fillRect(335, 270, 215, 165); g.fillRect(590, 280, 85, 210); g.fillStyle = "#ffe6a6"; g.fillRect(355, 290, 175, 100); g.fillStyle = "#b5402f"; g.fillRect(280, 225, 460, 40); g.fillStyle = "#f7f3e6"; for (let i = 0; i < 6; i++) g.fillRect(300 + i * 75, 225, 36, 40);
  g.fillStyle = "#eaf3fb"; g.fillRect(290, 172, 440, 26); g.fillRect(0, 486, 1000, 140); g.fillStyle = "#f3c98a"; g.beginPath(); g.ellipse(470, 520, 230, 32, 0, 0, 7); g.fill(); g.fillStyle = "#ffffff"; for (let i = 0; i < 130; i++) { g.beginPath(); g.arc(rnd(i, 7) * 1000, rnd(i, 8) * 560, 3 + rnd(i, 9) * 6, 0, 7); g.fill(); }
});
