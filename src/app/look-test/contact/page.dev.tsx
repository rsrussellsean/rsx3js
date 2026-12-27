"use client";
/** The Contact world at finished quality. Click him, click the coffee, or type in the form. `?t=4` freezes a moment, `?act=wave|send|steam` starts one at t=0. The form never sends from here. */
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Model } from "@/components/dev/look/props";
import { ContactWorld, type Act, type Layout } from "@/worlds/contact/ContactWorld";
import MenuBoard from "@/worlds/contact/MenuBoard";
import type { Group } from "three";

function Shot({ avatar, acts, place }: { avatar: React.RefObject<AvatarHandle | null>; acts: React.RefObject<Act[]>; place: (l: Layout) => void }) {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size), laptop = useRef<Group>(null), kit = useMemo(() => ({ world: new ContactWorld(), inside: false, start: -1 }), []), query = useMemo(() => new URLSearchParams(location.search), []);
  useEffect(() => { const w = kit.world; if (laptop.current) w.place(laptop.current); const act = query.get("act") as Act | null; if (act) w.act(act, 0); return () => w.dispose(); }, [kit, query]);
  useEffect(() => { place(kit.world.layout(size.width, size.height)); }, [kit, place, size.width, size.height]);
  useFrame(({ clock }) => {
    const a = avatar.current; if (!a) return; if (!kit.inside) { kit.world.enter(a); kit.inside = true; Object.assign(window, { shot: { gl, world: kit.world } }); } if (kit.start < 0) kit.start = clock.elapsedTime;
    const ask = (window as unknown as { look?: { t?: number } }).look, frozen = ask?.t ?? query.get("t"), t = frozen != null ? Number(frozen) : clock.elapsedTime - kit.start, r = gl.getPixelRatio();
    for (const x of acts.current.splice(0)) kit.world.act(x, t);
    kit.world.draw(gl, a, t, { target: null, x: 0, y: 0, w: Math.floor(size.width * r), h: Math.floor(size.height * r) }); gl.setRenderTarget(null); gl.setScissorTest(false); document.documentElement.dataset.look = "ready"; document.documentElement.dataset.at = String(t);
  }, 1);
  return <group ref={laptop}><Model name="laptop" open /></group>;
}

export default function ContactShot() {
  const avatar = useRef<AvatarHandle | null>(null), acts = useRef<Act[]>([]), [on, set] = useState(false), [layout, place] = useState<Layout | null>(null), act = useCallback((a: Act) => { acts.current.push(a); }, []);
  useEffect(() => { const f = requestAnimationFrame(() => set(true)); return () => cancelAnimationFrame(f); }, []);
  return (
    <main style={{ position: "fixed", inset: 0, background: "#0a1238" }}>
      {on && <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: false }}><Suspense fallback={null}><RsxAvatar driver={() => null} onReady={(h) => { avatar.current = h; }} /><Shot avatar={avatar} acts={acts} place={place} /></Suspense></Canvas>}
      {layout && <MenuBoard layout={layout} act={act} send={async () => { await new Promise((r) => setTimeout(r, 700)); if (new URLSearchParams(location.search).has("fail")) throw new Error("test"); }} />}
    </main>
  );
}
useGLTF.preload("/models/rsx-laptop.glb");
