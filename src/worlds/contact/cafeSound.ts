/** Everything you hear in the café: the music, and four sounds worked out in code. Music and effects are switched on apart, and neither is fetched or made until it is asked for, and it all falls silent while the tab is hidden or the visitor is elsewhere on the page. */
import { fire } from "./sounds/fire";
import { mew, MEWS } from "./sounds/mew";
import { KEY_COUNT, piano } from "./sounds/piano";
import { purr } from "./sounds/purr";
import type { Samples } from "./sounds/shape";

const FILE = "/worlds/cafe-jazz.mp3", FADE = 0.6;
/** Three bars at 72 BPM: ten seconds exactly. The file holds a little of the loop's end before it and of its start after it, so an MP3 decoder's padding never leaves a gap. */
const LOOP = { from: 0.1, long: 10 };
/** How loud each one is; the effects stay under the music. */
const LOUD = { music: 0.4, fire: 0.35, purr: 0.3, piano: 0.17, mew: 0.16 };
/** What the café has to say about sound, ten times a second: is the cat purring, and has it just struck a piano key? */
export interface Heard { purring: boolean; key: number | null }

/** The two things a visitor can switch on, each by itself. */
export type Channel = "music" | "effects";

export class CafeSound {
  private ctx: AudioContext | null = null; private out: Partial<Record<Channel, GainNode>> = {}; private on = { music: false, effects: false }; private loading: Partial<Record<Channel, Promise<void>>> = {}; private rest = 0; private gone = false; private away = false;
  private keys: AudioBuffer[] = []; private mews: AudioBuffer[] = []; private hum: AudioBuffer | null = null; private humming: { from: AudioBufferSourceNode; gain: GainNode } | null = null; private said = 0;
  constructor() { document.addEventListener("visibilitychange", this.settle); }
  /** Start or stop one of them. Call it from a click: browsers allow no sound before one. Rejects if it cannot be loaded. */
  async play(which: Channel, on: boolean) {
    this.on[which] = on; if (!on) { this.settle(); return; }
    const ctx = (this.ctx ??= new AudioContext()); void ctx.resume();
    try { await (this.loading[which] ??= which === "music" ? this.loadMusic(ctx) : this.makeEffects(ctx)); } catch (e) { delete this.loading[which]; this.on[which] = false; this.settle(); throw e; }
    this.settle();
  }
  /** The visitor has left the café, or come back: it is only heard from inside. */
  leave(away: boolean) { this.away = away; this.settle(); }
  /** The cat, being picked up. A different mew each time. */
  mew() { if (this.on.effects && this.mews.length) this.once(this.mews[this.said++ % MEWS], LOUD.mew); }
  hear({ purring, key }: Heard) {
    const { ctx, hum, humming } = this, on = this.on.effects; if (on && key !== null && this.keys[key]) this.once(this.keys[key], LOUD.piano);
    if (!ctx || !hum || (purring && on) === !!humming) return; const now = ctx.currentTime;
    if (humming) { this.humming = null; humming.gain.gain.setTargetAtTime(0, now, 0.12); humming.from.stop(now + 0.7); return; }
    this.humming = this.start(hum, 0, true); this.humming.gain.gain.setTargetAtTime(LOUD.purr, now, 0.25);
  }
  dispose() { this.gone = true; this.on = { music: false, effects: false }; document.removeEventListener("visibilitychange", this.settle); this.settle(); const { ctx } = this; setTimeout(() => void ctx?.close(), FADE * 1000 + 100); }

  private start(buffer: AudioBuffer, loud: number, loop = false, to: Channel = "effects") { const ctx = this.ctx!, from = ctx.createBufferSource(), gain = ctx.createGain(); from.buffer = buffer; from.loop = loop; gain.gain.value = loud; from.connect(gain).connect(this.out[to]!); if (to === "music") { from.loopStart = LOOP.from; from.loopEnd = LOOP.from + LOOP.long; from.start(0, LOOP.from); } else from.start(); return { from, gain }; }
  private once(buffer: AudioBuffer, loud: number) { if (!document.hidden && !this.away) this.start(buffer, loud); }
  private open(ctx: AudioContext, which: Channel) { const g = ctx.createGain(); g.gain.value = 0; g.connect(ctx.destination); this.out[which] = g; }
  private async loadMusic(ctx: AudioContext) {
    const file = await fetch(FILE); if (!file.ok) throw new Error(`Café music: ${file.status}`);
    const music = await ctx.decodeAudioData(await file.arrayBuffer()); if (this.gone) return;
    this.open(ctx, "music"); this.start(music, LOUD.music, true, "music");
  }
  private async makeEffects(ctx: AudioContext) {
    // Each is made in its own turn, so the picture keeps moving meanwhile
    const rate = ctx.sampleRate, make = async (work: () => Samples) => { await new Promise((r) => setTimeout(r)); const s = work(), b = ctx.createBuffer(1, s.length, rate); b.copyToChannel(s, 0); return b; };
    const hearth = await make(() => fire(rate)), hum = await make(() => purr(rate)), keys: AudioBuffer[] = [], mews: AudioBuffer[] = [];
    for (let i = 0; i < KEY_COUNT; i++) keys.push(await make(() => piano(rate, i))); for (let i = 0; i < MEWS; i++) mews.push(await make(() => mew(rate, i)));
    if (this.gone) return; this.open(ctx, "effects"); Object.assign(this, { hum, keys, mews }); this.start(hearth, LOUD.fire, true);
  }
  /** Fade each to where it should be now; with nothing left to hear, pause, so it picks up where it left off. */
  private settle = () => {
    const { ctx, on } = this; clearTimeout(this.rest); if (!ctx) return; const now = ctx.currentTime, shown = !document.hidden && !this.away;
    if (shown && (on.music || on.effects)) void ctx.resume(); else if (!this.gone) this.rest = window.setTimeout(() => void ctx.suspend(), FADE * 1000 + 50);
    for (const which of ["music", "effects"] as const) { const g = this.out[which]?.gain; if (!g) continue; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(on[which] && shown ? 1 : 0, now + FADE); }
  };
}
