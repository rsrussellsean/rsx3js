"use client";

/** Development only: the avatar on his own, with no intro code loaded. */
import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useState } from "react";
import RsxAvatar from "@/components/avatar/RsxAvatar";
import type { PoseName } from "@/components/avatar/poses";
import type { ExpressionName } from "@/components/avatar/expressions";

const POSES: PoseName[] = ["idle", "reach", "hold", "seated"], FACES: ExpressionName[] = ["neutral", "focused", "smirk"];
export default function AvatarPreview() {
  const [pose, setPose] = useState<PoseName>("idle"), [face, setFace] = useState<ExpressionName>("neutral");
  return (
    <main style={{ position: "fixed", inset: 0, background: "#070d18" }}>
      <Canvas className="plain-canvas" shadows camera={{ position: [-0.8, 1.6, 4.6], fov: 32 }}>
        <hemisphereLight args={["#9db8e8", "#0a1020", 0.6]} /><directionalLight position={[-2.4, 4.6, 3.8]} intensity={2.6} castShadow /><directionalLight position={[-3, 2.6, -3.6]} color="#1668ff" intensity={3} /><directionalLight position={[3.6, 2.4, -3.2]} color="#1668ff" intensity={3} />
        <Suspense fallback={null}><RsxAvatar pose={pose} expression={face} /></Suspense><OrbitControls target={[0, 1.15, 0]} />
      </Canvas>
      <div style={{ position: "fixed", top: 16, left: 16, display: "flex", gap: 8, color: "#fff" }}>{POSES.map((p) => <button key={p} id={`pose-${p}`} onClick={() => setPose(p)} aria-pressed={p === pose}>{p}</button>)}<span>|</span>{FACES.map((f) => <button key={f} id={`face-${f}`} onClick={() => setFace(f)} aria-pressed={f === face}>{f}</button>)}</div>
    </main>
  );
}
