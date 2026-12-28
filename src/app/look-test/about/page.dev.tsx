"use client";
/** The About world's opening shot, at finished quality. Click to replay. `?t=4` freezes a moment, `?view=side|back|close|full` moves the camera. */
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import { PANELS } from "@/content/profile";
import { Pace } from "@/styles3d/pace";
import { AboutWorld, SPEAK } from "@/worlds/about/AboutWorld";
import Bubble from "@/worlds/about/Bubble";
import "@/worlds/about/about.css";

function Shot({ avatar, speak }: { avatar: React.RefObject<AvatarHandle | null>; speak: (on: boolean) => void }) {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size), kit = useMemo(() => ({ world: new AboutWorld(), pace: new Pace(), start: -1, inside: false }), []), query = useMemo(() => new URLSearchParams(location.search), []);
  useEffect(() => { const again = () => { kit.start = -1; }; addEventListener("replay", again); return () => { removeEventListener("replay", again); kit.world.dispose(); }; }, [kit]);
  useFrame(({ clock }) => {
    const a = avatar.current; if (!a || !kit.pace.tick(performance.now())) return; kit.world.style.detail = kit.pace.detail; if (!kit.inside) { kit.world.enter(a); kit.inside = true; Object.assign(window, { shot: { gl, a, world: kit.world } }); } if (kit.start < 0) kit.start = clock.elapsedTime;
    const ask = (window as unknown as { look?: { t?: number; view?: string } }).look, frozen = ask?.t ?? query.get("t"), t = frozen != null ? Number(frozen) : clock.elapsedTime - kit.start, r = gl.getPixelRatio();
    speak(t >= SPEAK); kit.world.draw(gl, a, t, { target: null, x: 0, y: 0, w: Math.floor(size.width * r), h: Math.floor(size.height * r) }, frozen != null, ask?.view ?? query.get("view") ?? "");
    gl.setRenderTarget(null); gl.setScissorTest(false); document.documentElement.dataset.look = "ready"; document.documentElement.dataset.at = String(t);
  }, 1);
  return null;
}

export default function AboutShot() {
  const avatar = useRef<AvatarHandle | null>(null), [on, set] = useState(false), [talking, speak] = useState(false);
  useEffect(() => { const f = requestAnimationFrame(() => set(true)); return () => cancelAnimationFrame(f); }, []);
  return (
    <main style={{ position: "fixed", inset: 0, background: "#191831" }} onClick={() => dispatchEvent(new Event("replay"))}>
      {on && <Canvas dpr={[1, 1.5]} gl={{ antialias: false }}><Suspense fallback={null}><RsxAvatar driver={() => null} onReady={(h) => { avatar.current = h; }} /><Shot avatar={avatar} speak={speak} /></Suspense></Canvas>}
      <Bubble lines={PANELS[0]} show={talking} />
    </main>
  );
}
