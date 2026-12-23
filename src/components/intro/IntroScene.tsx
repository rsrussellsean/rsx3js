"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Dust } from "@/components/effects/DigitalParticles";
import Electricity from "@/components/effects/Electricity";
import EnergyTrail from "@/components/effects/EnergyTrail";
import Shockwave from "@/components/effects/Shockwave";
import { BEAT, DURATION } from "@/config/storyboard";
import { INTRO } from "@/config/introConfig";
import type { LoadStage } from "./CinematicIntro";
import type { Director } from "./director";
import { Lighting, Studio } from "./Environment";
import { Furniture } from "./Furniture";
import Laptop from "./Laptop";
import Pipeline from "./Pipeline";

/** Slowest acceptable frame, in ms, before the film drops resolution. */
const BUDGET = 24, MIN_DPR = 0.6;
const THRONE: [number, number] = [0, 1.82], DESK: [number, number] = [0, 0.68];

/** Draw one frame of each look before the film starts, so no shader compiles mid-shot. */
type Loading = { director: Director; onReady: () => void; onStage: (s: LoadStage) => void };
function Warmup({ director, onReady, onStage }: Loading) {
  const { advance, setFrameloop } = useThree(), done = useRef(false);
  useEffect(() => {
    if (done.current) return; done.current = true; let live = true; const start = director.clock.t;
    (async () => {
      performance.mark("rsx-scene"); onStage("shaders"); await director.compile(); performance.mark("rsx-compiled"); onStage("frames");
      for (const t of [2.05, 2.4, 1.1, 3.95, 4.9, 6.6, DURATION, start]) { if (!live) return; director.clock.t = t; advance(performance.now() / 1000); await new Promise((r) => requestAnimationFrame(r)); }
      performance.mark("rsx-warm");
      // Play the heaviest shot unseen and count real frames. A blocking pixel read-back is no use here: it mostly times the queue behind other apps.
      const pace = async () => { const d: number[] = []; director.clock.t = 4.9; let last = 0; for (let i = 0; i < 12; i++) { advance(performance.now() / 1000); const n = await new Promise<number>(requestAnimationFrame); if (i > 2) d.push(n - last); last = n; } return d.sort((a, b) => a - b)[d.length >> 1]; };
      for (let tries = 0; tries < 4; tries++) { const ms = await pace(); if (!live) return; if (ms < BUDGET || !director.soften()) break; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
      director.clock.t = start; advance(performance.now() / 1000); if (live) { director.playing = true; setFrameloop("always"); onReady(); }
    })();
    return () => { live = false; done.current = false; };
  }, [director, advance, setFrameloop, onReady, onStage]);
  return null;
}

export default function IntroScene({ director, onReady, onStage }: Loading) {
  const setAvatar = useCallback((h: AvatarHandle) => { director.avatar = h; }, [director]);
  const driver = useCallback(() => director.state?.scene.pose ?? null, [director]);
  // Resolution lives in state so a window resize doesn't undo a reduction.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, director.quality.dpr)), now = useRef(dpr);
  useEffect(() => { director.soften = () => { if (now.current <= MIN_DPR) return false; now.current = Math.max(now.current * 0.8, MIN_DPR); setDpr(now.current); return true; }; }, [director]);
  // The film's props are only used here. The avatar's file stays cached for the rest of the site.
  useEffect(() => () => { const { laptop, throne, desk } = INTRO.models; useGLTF.clear([laptop, throne, desk]); }, []);
  return (
    <Canvas shadows="percentage" frameloop="never" dpr={dpr} gl={{ alpha: true, antialias: false, stencil: false, depth: false, powerPreference: "high-performance" }} style={{ position: "absolute", inset: 0 }} aria-hidden="true">
      <Suspense fallback={null}>
        <Pipeline director={director} /><Studio director={director} /><Lighting director={director} />
        <RsxAvatar driver={driver} onReady={setAvatar} />
        <Laptop director={director} />
        <Furniture director={director} url={INTRO.models.throne} span={THRONE} cell={0.115} glow="#0a7dff" solidAt={BEAT.chairSolid} state={(s) => s.scene.throne} sampleFrom="ThroneUpholstery" fades />
        <Furniture director={director} url={INTRO.models.desk} span={DESK} cell={0.17} glow="#00cfff" spread={0.8} solidAt={BEAT.deskSolid} state={(s) => s.scene.desk} sampleFrom="DeskBody" />
        <Electricity director={director} /><EnergyTrail director={director} /><Shockwave director={director} /><Dust director={director} count={director.quality.dust} />
        <Warmup director={director} onReady={onReady} onStage={onStage} />
      </Suspense>
    </Canvas>
  );
}
