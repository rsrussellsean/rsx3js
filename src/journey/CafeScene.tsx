"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { Group } from "three";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Model } from "@/components/dev/look/props";
import { ContactWorld, type Act, type Layout } from "@/worlds/contact/ContactWorld";
import SafeCanvas from "./SafeCanvas";

/** `meet` hands over the world, `asked` gives what the visitor did since the last frame, `place` says where the live HTML goes. */
interface Props { meet: (w: ContactWorld | null) => void; asked: () => Act[]; here: boolean; place: (l: Layout) => void; ready: () => void }

const onRest = (w: ContactWorld, lay: () => void) => { w.onRest = lay; lay(); };

function Room({ world, avatar, meet, asked, here, place, ready }: Props & { world: ContactWorld; avatar: React.RefObject<AvatarHandle | null> }) {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size), laptop = useRef<Group>(null);
  const run = useRef({ inside: false, prepared: false, drawn: false, t: 0 });
  useEffect(() => { meet(world); if (laptop.current) world.place(laptop.current); return () => meet(null); }, [world, meet]);
  useEffect(() => onRest(world, () => place(world.layout(size.width, size.height))), [world, place, size.width, size.height]);
  useFrame((_, dt) => {
    const a = avatar.current, kit = run.current; if (!a) return;
    if (!kit.inside) { kit.inside = true; world.enter(a); const go = () => { kit.prepared = true; }; world.prepare(gl).then(go, go); } if (!kit.prepared) return;
    // Time only passes while someone is in the café, so the cat is always asleep when they first arrive
    if (here) kit.t += Math.min(dt, 0.1); const r = gl.getPixelRatio();
    for (const x of asked()) world.act(x, kit.t);
    world.draw(gl, a, kit.t, { target: null, x: 0, y: 0, w: Math.floor(size.width * r), h: Math.floor(size.height * r) }); gl.setRenderTarget(null); gl.setScissorTest(false);
    if (!kit.drawn) { kit.drawn = true; ready(); }
  }, 1);
  return <group ref={laptop}><Model name="laptop" open /></group>;
}

/** The live café. It draws while it can be seen, and until its first picture is done. */
export default function CafeScene({ drawing, fail, ...room }: Props & { drawing: boolean; fail: () => void }) {
  const avatar = useRef<AvatarHandle | null>(null), [world, built] = useState<ContactWorld | null>(null);
  useEffect(() => { let gone = false, made: ContactWorld | null = null; ContactWorld.gently().then((w) => { made = w; if (gone) w.dispose(); else built(w); }, () => { if (!gone) fail(); }); return () => { gone = true; made?.dispose(); }; }, [fail]);
  if (!world) return null;
  return (
    <SafeCanvas fail={fail}>
      <Canvas shadows="percentage" dpr={[1, 1.5]} gl={{ antialias: false, alpha: true }} frameloop={drawing ? "always" : "never"} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <Suspense fallback={null}><RsxAvatar driver={() => null} onReady={(h) => { avatar.current = h; }} /><Room world={world} avatar={avatar} {...room} /></Suspense>
      </Canvas>
    </SafeCanvas>
  );
}
