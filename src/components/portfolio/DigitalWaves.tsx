"use client";

import { useEffect, useRef } from "react";
import { prefersReduced } from "@/lib/gsap";

const COLS = 150, ROWS = 34;

/** A dotted digital sea along the foot of the hero. Pauses off screen and holds still for reduced motion. */
export default function DigitalWaves() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d"); if (!g) return; let raf = 0, visible = true, last = 0; const still = prefersReduced();
    const size = () => { const d = Math.min(devicePixelRatio, 1.5); c.width = c.offsetWidth * d; c.height = c.offsetHeight * d; };
    const height = (x: number, z: number, t: number) => 0.78 * (Math.cos(x * 5.9 - 0.15) * 0.5 + 0.5) ** 1.3 * (0.75 + 0.25 * z) + 0.13 * Math.sin(x * 9 + z * 5 + t * 0.7) + 0.07 * Math.sin(x * 17 - z * 8 - t * 1.05);
    const draw = (ms: number) => {
      const t = ms / 1000, W = c.width, H = c.height, cols = W < 700 ? 80 : COLS; g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
      for (let r = 0; r < ROWS; r++) {
        const z = r / (ROWS - 1), base = H * (0.62 + 0.42 * z * z), amp = H * (0.52 + 0.1 * z), dot = (0.75 + 1.35 * z) * (H / 420); g.fillStyle = `rgba(${20 + 30 * (1 - z)},${110 + 50 * (1 - z)},255,${1 - 0.4 * z})`; g.beginPath();
        for (let i = 0; i <= cols; i++) { const u = i / cols, x = (u - 0.5) * (1 + 0.55 * z) + 0.5; if (x < -0.01 || x > 1.01) continue; const y = base - height(x, z, t) * amp + H * 0.06; g.rect(x * W - dot, y - dot, dot * 2, dot * 2); }
        g.fill();
        if (r === 0) { g.strokeStyle = "rgba(60,160,255,.85)"; g.lineWidth = 1.4 * (H / 420); g.shadowColor = "#0a7dff"; g.shadowBlur = 16; g.beginPath(); for (let i = 0; i <= cols; i++) { const x = i / cols, y = base - height(x, 0, t) * amp + H * 0.06; if (i) g.lineTo(x * W, y); else g.moveTo(0, y); } g.stroke(); g.shadowBlur = 0; }
      }
    };
    const loop = (ms: number) => { raf = requestAnimationFrame(loop); const cover = document.documentElement.classList; if (!visible || document.hidden || (cover.contains("rsx-intro") && !cover.contains("rsx-screen")) || ms - last < 15) return; last = ms; draw(ms); };
    const ro = new ResizeObserver(() => { size(); draw(last || 4000); }); ro.observe(c); const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; }); io.observe(c); size(); draw(4000);
    if (!still) raf = requestAnimationFrame(loop); return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);
  return <canvas ref={ref} className="plain-canvas" />;
}
