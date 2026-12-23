"use client";

/** Development only: the avatar on his own, with no intro code loaded. */
import { OrbitControls } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useState } from "react";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import type { PoseName } from "@/components/avatar/poses";
import type { ExpressionName } from "@/components/avatar/expressions";

const plain = (a: AvatarHandle) => { a.uniforms.uRimPower.value = 0; };
const POSES: PoseName[] = ["idle", "reach", "hold", "seated"], FACES: ExpressionName[] = ["neutral", "focused", "smirk"];
/** Camera position and what it looks at. Drag to turn from there. */
type Point = [number, number, number];
const VIEWS: Record<"full" | "face" | "profile" | "behind" | "jacket", [Point, Point]> = {
  full: [[-0.6, 1.4, 5.3], [0, 1.17, 0]], face: [[-0.55, 1.72, 2.6], [0, 1.72, 0]], profile: [[-2.7, 1.75, 0.6], [0, 1.72, 0]], behind: [[0.6, 1.9, -2.8], [0, 1.72, 0]], jacket: [[-0.4, 1.15, 2.5], [0, 1.0, 0]],
};
function Look({ at }: { at: keyof typeof VIEWS }) {
  const camera = useThree((s) => s.camera), [from, to] = VIEWS[at];
  useLayoutEffect(() => { camera.position.set(...from); }, [camera, from]);
  return <OrbitControls key={at} target={to} />;
}

export default function AvatarPreview() {
  const [pose, setPose] = useState<PoseName>("idle"), [face, setFace] = useState<ExpressionName>("neutral"), [view, setView] = useState<keyof typeof VIEWS>("full");
  return (
    <main style={{ position: "fixed", inset: 0, background: "#8b9099" }}>
      <Canvas className="plain-canvas" shadows camera={{ position: [-0.6, 1.4, 5.3], fov: 30 }}>
        {/* Plain white studio light, with the blue rim off, so the model is judged on its own. */}
        <hemisphereLight args={["#ffffff", "#b9b4b0", 2.1]} /><directionalLight position={[-1.6, 3.6, 4.6]} intensity={1.7} castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.02} shadow-radius={6} /><directionalLight position={[3, 2.5, -4]} intensity={1.2} /><directionalLight position={[-3, 2.5, -4]} intensity={1.2} />
        <Suspense fallback={null}><RsxAvatar pose={pose} expression={face} onReady={plain} /></Suspense><Look at={view} />
      </Canvas>
      <div style={{ position: "fixed", top: 16, left: 16, display: "flex", gap: 8, color: "#fff" }}>{POSES.map((p) => <button key={p} id={`pose-${p}`} onClick={() => setPose(p)} aria-pressed={p === pose}>{p}</button>)}<span>|</span>{FACES.map((f) => <button key={f} id={`face-${f}`} onClick={() => setFace(f)} aria-pressed={f === face}>{f}</button>)}<span>|</span>{(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => <button key={v} id={`view-${v}`} onClick={() => setView(v)} aria-pressed={v === view}>{v}</button>)}</div>
    </main>
  );
}
