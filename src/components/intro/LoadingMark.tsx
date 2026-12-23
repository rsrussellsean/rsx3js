import type { CSSProperties } from "react";

/** Fixed scatter, so every visit looks the same. */
const rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const DUST = Array.from({ length: 64 }, (_, i) => {
  const near = rnd(i, 1) > 0.82, secs = 7 + rnd(i, 2) * 8;
  return { left: `${(rnd(i, 3) * 100).toFixed(1)}%`, top: `${(12 + rnd(i, 4) * 92).toFixed(1)}%`, size: near ? 7 + rnd(i, 5) * 6 : 1.8 + rnd(i, 5) * 1.8, near, light: near ? 0.4 : 0.4 + rnd(i, 6) * 0.6, secs, delay: -rnd(i, 7) * secs, x: (rnd(i, 8) - 0.5) * 90, y: -(50 + rnd(i, 9) * 130) };
});

/**
 * The loading screen: black, dust, and the logo filling up. It is part of the page's HTML, so it shows
 * before any script has run; the intro then drives it through --load and the rsx-ready class on <html>.
 */
export default function LoadingMark() {
  return (
    <div className="intro-veil" aria-hidden="true">
      {DUST.map((d, i) => <i key={i} className={d.near ? "intro-dust near" : "intro-dust"} style={{ left: d.left, top: d.top, width: d.size, height: d.size, animationDuration: `${d.secs.toFixed(1)}s`, animationDelay: `${d.delay.toFixed(1)}s`, "--x": `${d.x.toFixed(0)}px`, "--y": `${d.y.toFixed(0)}px`, "--a": d.light.toFixed(2) } as CSSProperties} />)}
      <div className="intro-mark">RSX<div className="intro-fill"><span>RSX</span></div></div>
    </div>
  );
}
