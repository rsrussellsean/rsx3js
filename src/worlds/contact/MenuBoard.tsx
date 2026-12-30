"use client";
/** The café's live HTML: the form laid over the board in the picture, his replies, the things you can click, and the button and drag that show the whole café as a box. */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent } from "react";
import { EMAIL, GITHUB, LINKEDIN } from "@/content/profile";
import type { Letter } from "@/lib/mail";
import type { Act, Layout, Spot } from "./ContactWorld";
import { CafeSound, type Channel, type Heard } from "./cafeSound";
import { Cake, Cup, Grain, Sprig, Swash } from "./chalk";
import "./contact.css";

type Status = "" | "sending" | "sent" | "failed" | "empty";
/** What the board can ask of the camera. */
export interface View { look: (box: boolean) => void; turnBy: (degrees: number) => void; glide: (perSecond: number) => void; carry: (x: number, y: number) => void; letGo: () => void; pet: () => void; follow: (cat: (s: Spot | null) => void) => void; listen: (ear: (h: Heard) => void) => void; nudged: (by: (n: "near" | "tap" | "gone") => void) => void }
const over = (s: Spot): CSSProperties => ({ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` });

export default function MenuBoard({ layout, act, send, view, box, setBox, here = true, still = false }: { layout: Layout; act: (a: Act) => void; send: (l: Letter) => Promise<void>; view: View; box: boolean; setBox: (on: boolean) => void; /** the visitor is in the café */ here?: boolean; /** there is only a still picture */ still?: boolean }) {
  const [status, set] = useState<Status>(""), [copied, copy] = useState("Copy"), [hi, greet] = useState(0), [veil, cover] = useState(false), [held, hold] = useState(false), root = useRef<HTMLDivElement>(null), drag = useRef({ id: -1, x: 0, from: 0, at: 0, speed: 0, on: false });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (status === "sending") return;
    const form = e.currentTarget, f = new FormData(form), read = (k: string) => String(f.get(k) ?? "").trim(), letter = { name: read("name"), email: read("email"), message: read("message") };
    if (!letter.name || !letter.message) { set("empty"); return; }
    set("sending"); try { await send(letter); form.reset(); set("sent"); act("send"); } catch { set("failed"); }
  }
  const wave = () => { act("wave"); greet((n) => n + 1); setTimeout(() => greet((n) => n - 1), 2300); };
  const copyEmail = async () => { try { await navigator.clipboard.writeText(EMAIL); copy("Copied!"); setTimeout(() => copy("Copy"), 2500); } catch { copy("Select it"); } };
  const sound = useRef<CafeSound | null>(null), [heard, hear] = useState<Record<Channel, "off" | "on" | "failed">>({ music: "off", effects: "off" });
  useEffect(() => { view.listen((h) => sound.current?.hear(h)); return () => { view.listen(() => {}); sound.current?.dispose(); sound.current = null; }; }, [view]);
  useEffect(() => { sound.current?.leave(!here); }, [here]);
  const toggle = (c: Channel) => { const on = heard[c] !== "on", now = (v: "off" | "on" | "failed") => hear((h) => ({ ...h, [c]: v })); now(on ? "on" : "off"); (sound.current ??= new CafeSound()).play(c, on).catch(() => now("failed")); };
  const go = useCallback((on: boolean) => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) { setBox(on); view.look(on); return; }
    cover(true); setTimeout(() => { setBox(on); view.look(on); setTimeout(() => cover(false), 80); }, 180); // reduced motion: a short fade, no flight
  }, [setBox, view]);
  useEffect(() => {
    if (!box || !here) return; const key = (e: KeyboardEvent) => { if (e.key === "Escape") go(false); else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); view.turnBy(e.key === "ArrowLeft" ? 4 : -4); } };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [box, here, go, view]);

  // Sideways drags turn the box. A press only becomes a drag after a few pixels, so clicks on him still land.
  const down = (e: PointerEvent) => { if (box && e.isPrimary && e.button === 0) { drag.current = { id: e.pointerId, x: e.clientX, from: e.clientX, at: e.timeStamp, speed: 0, on: false }; view.glide(0); } };
  const move = (e: PointerEvent) => {
    const d = drag.current; if (d.id !== e.pointerId) return; if (!d.on) { if (Math.abs(e.clientX - d.from) < 6) return; d.on = true; hold(true); root.current?.setPointerCapture(e.pointerId); }
    const degrees = (-(e.clientX - d.x) * 110) / innerWidth, dt = Math.max(1, e.timeStamp - d.at) / 1000; view.turnBy(degrees); d.speed = d.speed * 0.6 + (degrees / dt) * 0.4; d.x = e.clientX; d.at = e.timeStamp;
  };
  const up = (e: PointerEvent) => { const d = drag.current; if (d.id !== e.pointerId) return; d.id = -1; if (d.on) { hold(false); if (e.timeStamp - d.at < 80) view.glide(d.speed); } };

  // The cat's button follows it round the room. Hold it to carry the cat; a quick tap pets it.
  const cat = useRef<HTMLButtonElement>(null), grab = useRef({ id: -1, x: 0, y: 0, timer: 0, on: false });
  useEffect(() => { view.follow((s) => { const b = cat.current; if (!b) return; b.hidden = !s; if (s) Object.assign(b.style, { left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` }); }); return () => view.follow(() => {}); }, [view]);
  const [carrying, lift] = useState(false), carry = () => { const g = grab.current, r = root.current!.getBoundingClientRect(); if (!g.on) { g.on = true; lift(true); sound.current?.mew(); } view.carry((g.x - r.left) / r.width, (g.y - r.top) / r.height); };
  const pick = (e: PointerEvent) => { if (!e.isPrimary || e.button !== 0) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); clearTimeout(grab.current.timer); grab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, timer: window.setTimeout(carry, 160) }; };
  const pull = (e: PointerEvent) => { const g = grab.current; if (g.id !== e.pointerId) return; e.stopPropagation(); const far = Math.hypot(e.clientX - g.x, e.clientY - g.y); if (!g.on && far < 5) return; g.x = e.clientX; g.y = e.clientY; carry(); };
  const drop = (e: PointerEvent) => { const g = grab.current; if (g.id !== e.pointerId) return; e.stopPropagation(); g.id = -1; clearTimeout(g.timer); if (g.on) { g.on = false; lift(false); view.letGo(); } else if (e.type === "pointerup") view.pet(); };

  // Each tap of the cat's paw sets the Send button wobbling. It never presses it.
  const sendButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { view.nudged((n) => { const b = sendButton.current; if (!b) return; if (n === "tap") b.animate([{ rotate: "0deg" }, { rotate: "-3deg", translate: "-3px 0" }, { rotate: "2.2deg" }, { rotate: "-1.2deg" }, { rotate: "0deg" }], { duration: 520, easing: "ease-out" }); }); return () => view.nudged(() => {}); }, [view]);

  const says = status === "sent" ? "Thanks for stopping by!" : hi > 0 ? "Hi there!" : "", below = !layout.board;
  return (
    <div ref={root} className={`cafe ${box ? "box" : ""} ${held ? "held" : ""}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {!still && <><button type="button" className="spot" style={over(layout.him)} aria-label="Wave to Russell" onClick={wave} />
      <button type="button" className="spot" style={over(layout.cup)} aria-label="Warm up the coffee" onClick={() => act("steam")} /></>}
      {box && layout.board && <button type="button" className="spot" style={over(layout.board)} aria-label="Back to the contact form" onClick={() => go(false)} />}
      <p className={`says ${says && !held ? "on" : ""}`} style={{ left: `${(layout.him.x + layout.him.w * 0.12) * 100}%`, top: `${layout.him.y * 100}%` }} aria-live="polite">{says}</p>
      <button ref={cat} type="button" hidden className={`spot cat ${carrying ? "carried" : ""}`} aria-label="Pet the cat, or hold to carry it" onPointerDown={pick} onPointerMove={pull} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop} onContextMenu={(e) => e.preventDefault()} onClick={(e) => { if (e.detail === 0) view.pet(); }} />
      <form className={`menu ${below ? "below" : ""}`} inert={box} style={below ? undefined : over(layout.board!)} onSubmit={submit} onInput={() => { act("type"); if (status && status !== "sending") set(""); }}>
        <Grain />
        <header><Sprig side="left" /><h2>Get in touch</h2><Sprig side="right" /><Swash /></header>
        <label>Name<input required name="name" autoComplete="name" maxLength={90} /></label>
        <label>Email<input required type="email" name="email" autoComplete="email" maxLength={200} /></label>
        <label className="wide">Message<textarea required name="message" maxLength={3500} /></label>
        <button ref={sendButton} className="go" disabled={status === "sending"}><span>{status === "sending" ? "Sending..." : status === "sent" ? "Sent!" : status === "failed" ? "Try again" : "Send message"}</span></button>
        <p className="note" role="status">{status === "failed" ? <>It didn&apos;t send. Your message is still here, or <a href={`mailto:${EMAIL}`}>email me directly</a>.</> : status === "empty" ? "Please fill in every line." : status === "sent" ? "Your message is on its way." : ""}</p>
        <footer><Cup /><div><div className="direct"><a href={`mailto:${EMAIL}`}>{EMAIL}</a><button type="button" onClick={copyEmail}>{copied}</button></div>
        <div className="links"><a href={GITHUB} target="_blank" rel="noreferrer">GitHub</a><a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a></div></div><Cake /></footer>
      </form>
      {!still && <div className="zoom"><button type="button" onClick={() => go(!box)}>{box ? "Back to the table" : "See the whole café"}</button>{box && <p>Drag to turn</p>}</div>}
      <div className="sounds">{([["music", "Music"], ["effects", "SFX"]] as const).map(([c, name]) => <button key={c} type="button" className={`sound ${c}`} aria-pressed={heard[c] === "on"} onClick={() => toggle(c)}><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" /><span aria-live="polite">{heard[c] === "failed" ? `${name} failed, retry` : `${name} ${heard[c]}`}</span></button>)}</div>
      <div className={`veil ${veil ? "on" : ""}`} aria-hidden="true" />
    </div>
  );
}
