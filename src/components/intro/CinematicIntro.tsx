"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createClock } from "@/animations/masterTimeline";
import { FRAMES } from "@/config/storyboard";
import { strikeLogo } from "./loadingBolts";
import { INTRO } from "@/config/introConfig";
import { ScrollTrigger } from "@/lib/gsap";
import { Director, pickTier } from "./director";

const IntroScene = dynamic(() => import("./IntroScene"), { ssr: false });
const DEV = process.env.NODE_ENV !== "production";
// The panel and its styles only exist in development builds.
const Panel = DEV ? dynamic(() => import("../dev/CinematicPanel"), { ssr: false }) : null;

export const REPLAY_EVENT = "rsx:replay";
const root = () => document.documentElement;
const hero = () => document.getElementById("home");

class Guard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export const canPlay = () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; }
};
const noop = () => () => {};

/**
 * Plays the film over the live page. The page underneath is always there: the
 * film ends by getting out of the way, so nobody can be stuck behind it.
 */
export default function CinematicIntro() {
  // The inline script in layout.tsx decides before first paint and leaves its answer on <html>.
  const firstVisit = useSyncExternalStore(noop, () => root().classList.contains("rsx-intro"), () => false);
  const [run, setRun] = useState(0), [ended, setEnded] = useState(false);
  const replay = useCallback(() => { if (!canPlay()) return; window.scrollTo(0, 0); root().classList.add("rsx-intro"); setEnded(false); setRun((r) => r + 1); }, []);
  useEffect(() => { window.addEventListener(REPLAY_EVENT, replay); return () => window.removeEventListener(REPLAY_EVENT, replay); }, [replay]);

  const finish = useCallback((seen: boolean) => {
    // Same frame: the page takes its normal place and the overlay disappears.
    const h = hero(); root().classList.remove("rsx-intro", "rsx-screen"); if (h) h.style.transform = "";
    document.getElementById("site")?.removeAttribute("inert");
    if (seen) try { localStorage.setItem(INTRO.storageKey, "1"); } catch {}
    setEnded(true); requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);
  if (ended || !(firstVisit || run > 0)) return null;
  return <Film key={run} finish={finish} />;
}

/** Loading logo: at the start of each stage, how far it heads and roughly how long that stage takes. It eases in, so it waits rather than overshoots. */
const LOADING = { files: { to: 0.45, secs: 2.5 }, shaders: { to: 0.85, secs: 4 }, frames: { to: 0.96, secs: 1.2 }, ready: { to: 1, secs: 0.3 } };
export type LoadStage = keyof typeof LOADING;
// The loading screen lives in the page's HTML (LoadingMark), so it is driven from <html>.
const showLoad = (s: LoadStage) => { const h = root(); h.style.setProperty("--load", String(LOADING[s].to)); h.style.setProperty("--load-time", `${LOADING[s].secs}s`); h.classList.toggle("rsx-ready", s === "ready"); };
const clearLoad = () => { const h = root(); h.style.removeProperty("--load"); h.style.removeProperty("--load-time"); h.classList.remove("rsx-ready"); };

function Film({ finish }: { finish: (seen: boolean) => void }) {
  const [director] = useState(() => new Director(pickTier())), [ready, setReady] = useState(false), [parts, setParts] = useState<ReturnType<typeof createClock> | null>(null);
  const over = useRef(false), end = useCallback((seen: boolean) => { if (!over.current) { over.current = true; finish(seen); } }, [finish]);
  const frozen = useRef(false);

  useEffect(() => {
    const site = document.getElementById("site"), h = hero(); site?.setAttribute("inert", ""); let shown = false;
    director.onScreen = (css) => { if (over.current) return; const on = css !== null; if (on !== shown) { root().classList.toggle("rsx-screen", on); shown = on; } if (h && css) h.style.transform = css; };
    const c = createClock(() => { if (!frozen.current) end(true); }); director.clock = c.clock;
    if (DEV) { const f = Number(new URLSearchParams(location.search).get("frame")); if (f) { frozen.current = true; c.tl.time((FRAMES[f - 1].time / 7.5) * c.tl.duration()); } }
    setParts(c); // eslint-disable-line react-hooks/set-state-in-effect -- GSAP owns this object; it must be built in the browser
    if (DEV) Object.assign(window, { __rsx: { director, tl: c.tl, hold: () => { frozen.current = true; c.tl.pause(); }, seek: (t: number) => { frozen.current = true; c.tl.pause().time((t / 7.5) * c.tl.duration()); } } });
    return () => { c.tl.kill(); site?.removeAttribute("inert"); };
  }, [director, end]);

  useEffect(() => { if (ready) return; const id = setTimeout(() => end(false), INTRO.loadTimeoutMs); return () => clearTimeout(id); }, [ready, end]);
  useEffect(() => {
    if (!ready || !parts) return; let begun = false, still = () => {}; const zap = setTimeout(() => { still = strikeLogo(1100); }, LOADING.ready.secs * 1000);
    // Let the loading screen clear first, so his opening pose is seen.
    const id = setTimeout(() => { begun = true; if (!frozen.current) parts.tl.play(0).paused(document.hidden); }, INTRO.openingHoldMs);
    const vis = () => { if (begun && !frozen.current) parts.tl.paused(document.hidden); }; document.addEventListener("visibilitychange", vis); return () => { clearTimeout(id); clearTimeout(zap); still(); document.removeEventListener("visibilitychange", vis); };
  }, [ready, parts]);
  useEffect(() => { const key = (e: KeyboardEvent) => { if (e.key === "Escape") end(true); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [end]);
  const onReady = useCallback(() => { showLoad("ready"); setReady(true); }, []), onStage = useCallback((s: LoadStage) => showLoad(s), []);
  useEffect(() => { showLoad("files"); return clearLoad; }, []);

  return (<>
    <div id="rsx-intro" role="region" aria-label="Intro animation" data-ready={ready}>
      <Guard onError={() => end(false)}>{parts && <IntroScene director={director} onReady={onReady} onStage={onStage} />}</Guard>
      {Panel && parts && <Panel director={director} tl={parts.tl} hold={() => { frozen.current = true; }} />}
    </div>
    {/* Outside the film so it stays above the loading screen too. */}
    <button type="button" className="intro-skip" onClick={() => end(true)}>Skip intro</button>
  </>);
}
