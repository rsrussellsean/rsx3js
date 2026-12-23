"use client";

import "@/app/dev.css";
import { useEffect, useState } from "react";
import { DURATION, FRAMES, frameAt } from "@/config/storyboard";
import type { Director, Tuning } from "../intro/director";

const KNOBS: [keyof Tuning, string, number][] = [["key", "Key light", 2], ["fill", "Fill light", 3], ["rim", "Rim light", 3], ["bloom", "Bloom", 3], ["particles", "Particles", 2], ["electricity", "Electricity", 2], ["motionBlur", "Motion blur", 2], ["dissolve", "Camera dissolve", 1]];
const n = (v: number) => v.toFixed(2);

/** Development-only cinematic preview. Never part of a production build. */
export default function CinematicPanel({ director, tl, hold }: { director: Director; tl: gsap.core.Timeline; hold: () => void }) {
  const [open, setOpen] = useState(true), [, tick] = useState(0), [speed, setSpeed] = useState(1), [mobile, setMobile] = useState(false);
  useEffect(() => { const id = setInterval(() => tick((x) => x + 1), 100); return () => clearInterval(id); }, []);
  useEffect(() => { document.documentElement.classList.toggle("rsx-mobile-preview", mobile); window.dispatchEvent(new Event("resize")); }, [mobile]);
  const t = director.clock.t, cur = frameAt(t), cam = director.state?.scene.camera;
  const seek = (s: number) => { hold(); tl.pause().time((s / DURATION) * tl.duration()); tick((x) => x + 1); };
  const play = () => { hold(); if (t >= DURATION - 0.01) tl.time(0); tl.play(); };
  if (!open) return <button className="cine-panel cine-mini" onClick={() => setOpen(true)}>Cinematic panel</button>;
  return (
    <aside className="cine-panel" aria-label="Cinematic preview (development only)">
      <header><b>{String(cur.id).padStart(2, "0")} {cur.title}</b><span>{n(t)} s · {Math.round(director.fps)} fps · {director.tier}</span><button onClick={() => setOpen(false)}>Hide</button></header>
      <input type="range" min={0} max={DURATION} step={0.005} value={t} onChange={(e) => seek(+e.target.value)} aria-label="Timeline" />
      <div className="row"><button onClick={() => seek(FRAMES[Math.max(cur.id - 2, 0)].time)}>Previous</button><button onClick={play}>Play</button><button onClick={() => { hold(); tl.pause(); }}>Pause</button><button onClick={() => { seek(0); play(); }}>Restart</button><button onClick={() => seek(FRAMES[Math.min(cur.id, 23)].time)}>Next</button></div>
      <div className="frames">{FRAMES.map((f) => <button key={f.id} aria-pressed={f.id === cur.id} title={f.title} onClick={() => seek(f.time)}>{f.id}</button>)}</div>
      <label>Speed <select value={speed} onChange={(e) => { setSpeed(+e.target.value); tl.timeScale(+e.target.value); }}>{[0.1, 0.25, 0.5, 0.75, 1, 1.5].map((s) => <option key={s}>{s}</option>)}</select></label>
      {cam && <pre>{`pos ${cam.position.toArray().map(n).join(" ")}\naim ${cam.target.toArray().map(n).join(" ")}\nfov ${n(cam.fov)}`}</pre>}
      {KNOBS.map(([k, label, max]) => <label key={k}><input type="checkbox" checked={director.tuning[k] > 0} onChange={(e) => { director.tuning[k] = e.target.checked ? 1 : 0; tick((x) => x + 1); }} />{label}<input type="range" min={0} max={max} step={0.05} value={director.tuning[k]} onChange={(e) => { director.tuning[k] = +e.target.value; tick((x) => x + 1); }} /></label>)}
      <label><input type="checkbox" checked={mobile} onChange={(e) => setMobile(e.target.checked)} />Mobile preview</label>
    </aside>
  );
}
