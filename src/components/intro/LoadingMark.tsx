import type { CSSProperties } from "react";
import { SHOTS } from "@/config/cameraConfig";
import { TIERS } from "@/config/introConfig";
import { hash } from "@/lib/curves";

/**
 * The film's own dust (see Dust in DigitalParticles) as its opening shot sees it: same specks, places and sizes.
 * Positions are in vh from the middle of the screen, which is how the film's camera scales too.
 */
const DUST = (() => {
  const { pos, look, fov } = SHOTS[0], zoom = 50 / Math.tan((fov * Math.PI) / 360), out = [];
  for (let i = 0; i < TIERS.high.dust; i++) {
    const [rx, ry, rz, rw] = [0, 1, 2, 3].map((k) => hash(i, 5 + k)), wrap = (x: number) => ((((x - look[0] + 3.5) % 7) + 7) % 7) - 3.5 + look[0];
    const x = wrap((hash(i, 1) - 0.5) * 7 + Math.sin(rx * 6.3) * 0.25) - pos[0], y = hash(i, 2) * 3.2 - pos[1], far = pos[2] - (hash(i, 3) - 0.5) * 6 - Math.cos(rz * 6.3) * 0.25;
    if (far < 1) continue;
    const X = (x / far) * zoom, Y = (-y / far) * zoom; if (Math.abs(X) > 120 || Math.abs(Y) > 62) continue;
    const secs = 5 + rw * 5, speed = 14 / far, light = Math.min(0.4 + 0.9 * rw * rw, 1), size = ((100 / 60) * (0.5 + ry)) / far; // nearer specks cross the screen faster
    out.push({ X, Y, size, light, secs, delay: -rx * secs, dx: (rx - 0.5) * speed * 0.8 * secs, dy: -speed * (0.5 + ry) * secs * 0.5, seen: size * light * (Math.abs(X) < 30 ? 1.6 : 1) });
  }
  // Only the most visible ones, with some to spare for the middle, which is all a phone shows. Each is animated on its own,
  // and that competes with the 3D scene being prepared: all 200 added over 3 s to the load, 60 add under 1 s.
  return out.sort((a, b) => b.seen - a.seen).slice(0, 60);
})();
const vh = (n: number) => `${n.toFixed(2)}vh`;

/**
 * The loading screen: black, dust, and the logo filling up. It is part of the page's HTML, so it shows
 * before any script has run; the intro then drives it through --load and the rsx-ready class on <html>.
 */
export default function LoadingMark() {
  return (
    <div className="intro-veil" aria-hidden="true">
      {DUST.map((d, i) => <i key={i} className="intro-dust" style={{ left: `calc(50% + ${vh(d.X)})`, top: `calc(50% + ${vh(d.Y)})`, width: `max(2.4px, ${vh(d.size * 1.5)})`, animationDuration: `${d.secs.toFixed(1)}s`, animationDelay: `${d.delay.toFixed(1)}s`, "--x": vh(d.dx), "--y": vh(d.dy), "--a": d.light.toFixed(2) } as CSSProperties} />)}
      <div className="intro-flash" />
      <div className="intro-mark">RSX<div className="intro-fill"><span>RSX</span></div></div>
      <canvas className="intro-bolts" />
    </div>
  );
}
