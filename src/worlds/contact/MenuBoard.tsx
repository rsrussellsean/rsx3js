"use client";
/** The café's menu board as a real form, laid over the board in the picture, plus his reply and the two things you can click. */
import { useState, type CSSProperties, type FormEvent } from "react";
import { EMAIL, GITHUB, LINKEDIN } from "@/content/profile";
import type { Letter } from "@/lib/mail";
import type { Act, Layout, Spot } from "./ContactWorld";
import "./contact.css";

type Status = "" | "sending" | "sent" | "failed" | "empty";
const over = (s: Spot): CSSProperties => ({ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, height: `${s.h * 100}%` });

export default function MenuBoard({ layout, act, send }: { layout: Layout; act: (a: Act) => void; send: (l: Letter) => Promise<void> }) {
  const [status, set] = useState<Status>(""), [copied, copy] = useState("Copy"), [hi, greet] = useState(0);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (status === "sending") return;
    const form = e.currentTarget, f = new FormData(form), read = (k: string) => String(f.get(k) ?? "").trim(), letter = { name: read("name"), email: read("email"), message: read("message") };
    if (!letter.name || !letter.message) { set("empty"); return; }
    set("sending"); try { await send(letter); form.reset(); set("sent"); act("send"); } catch { set("failed"); }
  }
  const wave = () => { act("wave"); greet((n) => n + 1); setTimeout(() => greet((n) => n - 1), 2300); };
  const copyEmail = async () => { try { await navigator.clipboard.writeText(EMAIL); copy("Copied!"); setTimeout(() => copy("Copy"), 2500); } catch { copy("Select it"); } };
  const says = status === "sent" ? "Thanks for stopping by!" : hi > 0 ? "Hi there!" : "";
  return (
    <div className="cafe">
      <button type="button" className="spot" style={over(layout.him)} aria-label="Wave to Russell" onClick={wave} />
      <button type="button" className="spot" style={over(layout.cup)} aria-label="Warm up the coffee" onClick={() => act("steam")} />
      <p className={`says ${says ? "on" : ""}`} style={{ left: `${(layout.him.x + layout.him.w * 0.12) * 100}%`, top: `${layout.him.y * 100}%` }} aria-live="polite">{says}</p>
      <form className={`menu ${layout.board ? "" : "below"}`} style={layout.board ? over(layout.board) : undefined} onSubmit={submit} onInput={() => { act("type"); if (status && status !== "sending") set(""); }}>
        <h2>Get in touch</h2>
        <label>Name<input required name="name" autoComplete="name" maxLength={90} /></label>
        <label>Email<input required type="email" name="email" autoComplete="email" maxLength={200} /></label>
        <label className="wide">Message<textarea required name="message" maxLength={3500} /></label>
        <button className="go" disabled={status === "sending"}>{status === "sending" ? "Sending..." : status === "sent" ? "Sent!" : status === "failed" ? "Try again" : "Send message"}</button>
        <p className="note" role="status">{status === "failed" ? <>It didn&apos;t send. Your message is still here, or <a href={`mailto:${EMAIL}`}>email me directly</a>.</> : status === "empty" ? "Please fill in every line." : status === "sent" ? "Your message is on its way." : ""}</p>
        <div className="direct"><a href={`mailto:${EMAIL}`}>{EMAIL}</a><button type="button" onClick={copyEmail}>{copied}</button></div>
        <div className="links"><a href={GITHUB} target="_blank" rel="noreferrer">GitHub</a><a href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn</a></div>
      </form>
    </div>
  );
}
