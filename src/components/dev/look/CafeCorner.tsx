"use client";
/** ROUGH, for the look test: the café on a snowy night, drawn as pixels. */
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Group, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry } from "three";
import { Box, Cone, Model, Rod } from "./props";

const range = (n: number) => Array.from({ length: n }, (_, i) => i), rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

function Snow({ n, z, depth, size, speed }: { n: number; z: number; depth: number; size: number; speed: number }) {
  const mesh = useMemo(() => { const m = new InstancedMesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color: "#ffffff" }), n); m.userData.unlined = true; m.frustumCulled = false; return m; }, [n, size]), M = useMemo(() => new Matrix4(), []);
  useFrame(({ clock }) => { const t = Math.floor(clock.elapsedTime * 10) / 10; for (let i = 0; i < n; i++) { const y = 4.2 - ((rnd(i, 2) * 5 + t * speed * (0.7 + rnd(i, 3) * 0.6)) % 5), x = (rnd(i, 1) - 0.5) * 9 + Math.sin(t * 0.7 + i) * 0.16; mesh.setMatrixAt(i, M.makeTranslation(x, y, z - rnd(i, 4) * depth)); } mesh.instanceMatrix.needsUpdate = true; });
  return <primitive object={mesh} />;
}
function Steam() {
  const g = useRef<Group>(null); useFrame(({ clock }) => { const t = Math.floor(clock.elapsedTime * 10) / 10; g.current?.children.forEach((c, i) => { const k = (t * 0.45 + i / 6) % 1; c.position.set(Math.sin(k * 7 + i) * 0.045, k * 0.42, 0); c.scale.setScalar(0.4 + Math.sin(k * Math.PI) * 0.8); }); });
  return <group ref={g} position={[-0.78, 0.9, 0.68]}>{range(6).map((i) => <mesh key={i} userData={{ unlined: true }}><planeGeometry args={[0.045, 0.045]} /><meshBasicMaterial color="#e6f2fb" /></mesh>)}</group>;
}
function Lamp({ x, y, z = -0.7 }: { x: number; y: number; z?: number }) {
  return <group position={[x, y, z]}><Rod at={[0, 1, 0]} r={0.012} h={1.7} color="#141017" /><Cone at={[0, 0.1, 0]} r={0.27} h={0.22} sides={16} color="#24433f" /><mesh position={[0, -0.03, 0]}><sphereGeometry args={[0.095, 12, 10]} /><meshBasicMaterial color="#ffe9a8" /></mesh><pointLight position={[0, -0.25, 0.1]} intensity={3.4} distance={5} decay={1.7} color="#ffc27a" /></group>;
}
function Street() {
  const glow = useMemo(() => ["#ffd479", "#ffb44a", "#f0c48c"].map((c) => new Color(c).getStyle()), []);
  return <group>
    <Box at={[0, 3, -13]} size={[30, 12, 0.1]} color="#1f2f5c" glow={0.9} /><Box at={[0, 0.2, -12.5]} size={[30, 3.6, 0.1]} color="#2b437c" glow={0.9} />
    {range(15).map((i) => { const h = 2.2 + rnd(i, 1) * 2.6, x = (i - 7) * 1.35; return <group key={i} position={[x, 0, -9 - (i % 3)]}><Box at={[0, h / 2 - 0.4, 0]} size={[1.2, h, 0.6]} color={i % 2 ? "#151f3f" : "#1f2f5c"} glow={0.5} /><Box at={[0, h - 0.36, 0]} size={[1.28, 0.12, 0.7]} color="#b9d6ef" glow={0.8} />{range(12).map((w) => rnd(i * 13 + w, 5) > 0.5 && <Box key={w} at={[((w % 3) - 1) * 0.33, h - 0.85 - Math.floor(w / 3) * 0.46, 0.32]} size={[0.15, 0.22, 0.02]} color={glow[(w + i) % 3]} glow={1.1} />)}</group>; })}
    <Box at={[0, -0.1, -5.5]} size={[24, 0.9, 6]} color="#86aedb" glow={0.5} />
    {[-2.1, 2.25].map((x) => <group key={x} position={[x, 0, -4]}><Rod at={[0, 1.3, 0]} r={0.04} h={2.5} color="#0d1328" /><Box at={[0, 2.62, 0]} size={[0.24, 0.3, 0.24]} color="#ffd479" glow={1.6} /><Box at={[0, 2.81, 0]} size={[0.32, 0.07, 0.32]} color="#e6f2fb" glow={0.9} /></group>)}
  </group>;
}

export function CafeCorner() {
  const wood = "#73443a", dark = "#38242a", oak = "#ba7c4e";
  return <>
    <hemisphereLight args={["#6d86c8", "#5a3830", 0.75]} /><directionalLight position={[-1.6, 2.6, 5]} intensity={1.5} color="#ffeedd" castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.03} /><directionalLight position={[1, 3, -4]} intensity={2.6} color="#86b4ff" />
    <pointLight position={[0, 1.15, 0.55]} intensity={0.9} distance={1.8} color="#8cc4ff" />
    <Street /><Snow n={150} z={-2.2} depth={6} size={0.055} speed={0.55} /><Snow n={60} z={-1.95} depth={0.4} size={0.075} speed={0.8} />
    {/* Wall and a wide window with snow on the sill */}
    {([[-3.9, 1.9, 2.6, 4.8], [3.95, 1.9, 2.7, 4.8]] as const).map(([x, y, w, h]) => <Box key={x} at={[x, y, -1.7]} size={[w, h, 0.16]} color="#533232" />)}<Box at={[0, 0.3, -1.7]} size={[5.3, 1.0, 0.16]} color="#533232" /><Box at={[0, 3.9, -1.7]} size={[5.3, 0.9, 0.16]} color="#533232" />
    {[-2.6, -0.88, 0.88, 2.6].map((x) => <Box key={x} at={[x, 2.1, -1.66]} size={[0.09, 2.7, 0.14]} color={dark} />)}{[3.43, 2.72].map((y) => <Box key={y} at={[0, y, -1.66]} size={[5.3, 0.07, 0.13]} color={dark} />)}<Box at={[0, 0.83, -1.5]} size={[5.5, 0.09, 0.45]} color={wood} /><Box at={[0, 0.9, -1.72]} size={[5.1, 0.12, 0.1]} color="#e6f2fb" glow={0.5} />
    <Box at={[0, -0.05, 0]} size={[14, 0.1, 6]} color="#533232" />
    {[-1.95, 1.95].map((x) => <Lamp key={x} x={x} y={2.62} />)}
    {/* Shelf of jars on the left, hanging menu board on the right */}
    {[1.55, 2.2].map((y, r) => <group key={y}><Box at={[-3.35, y, -1.45]} size={[1.25, 0.06, 0.34]} color={oak} />{range(5).map((i) => <Rod key={i} at={[-3.85 + i * 0.25, y + 0.15, -1.42]} r={0.075} h={0.18 + rnd(i, r) * 0.12} color={["#9c5f5c", "#3f6b52", "#d9a066", "#5a84c0", "#e2783a"][(i + r * 2) % 5]} />)}</group>)}
    {[2.95, 3.85].map((x) => <Rod key={x} at={[x, 3.3, -1.1]} r={0.012} h={1} color="#141017" />)}<Box at={[3.4, 2.15, -1.12]} size={[1.42, 1.5, 0.06]} color={oak} /><Box at={[3.4, 2.15, -1.08]} size={[1.28, 1.36, 0.04]} color="#0d1328" />{range(5).map((i) => <Box key={i} at={[3.26 - (i ? 0 : -0.14), 2.66 - i * 0.24, -1.05]} size={[i ? 0.62 + rnd(i, 2) * 0.25 : 0.7, i ? 0.045 : 0.09, 0.01]} color={i ? "#b9d6ef" : "#ffd479"} glow={0.6} />)}<Box at={[3.4, 1.62, -1.05]} size={[0.5, 0.13, 0.01]} color="#0088ff" glow={0.8} />
    {/* Table, chair, laptop, coffee, notebook */}
    <Box at={[0.05, 0.635, 0.5]} size={[3.2, 0.07, 0.95]} color={oak} /><Box at={[0.05, 0.54, 0.93]} size={[3.1, 0.14, 0.05]} color="#965d42" />{[-1.4, 1.5].map((x) => <Box key={x} at={[x, 0.3, 0.55]} size={[0.1, 0.6, 0.75]} color={wood} />)}
    <Box at={[0, 0.95, -0.66]} size={[0.98, 0.95, 0.12]} color="#b04a34" /><Box at={[0, 0.45, -0.3]} size={[0.9, 0.12, 0.6]} color="#b04a34" /><Model name="laptop" open at={[0, 0.6935, 0.42]} />
    <Rod at={[-0.78, 0.76, 0.68]} r={0.085} h={0.17} color="#e6f2fb" /><Rod at={[-0.78, 0.68, 0.68]} r={0.14} h={0.02} color="#b9d6ef" /><Rod at={[-0.78, 0.846, 0.68]} r={0.07} h={0.01} color="#38242a" /><Steam />
    <Box at={[0.85, 0.695, 0.66]} size={[0.42, 0.05, 0.3]} turn={[0, -0.2, 0]} color="#3d5f9f" /><Box at={[1.32, 0.71, 0.5]} size={[0.2, 0.08, 0.2]} color="#fbe3bd" /><Box at={[1.32, 0.77, 0.5]} size={[0.18, 0.06, 0.18]} color="#e2783a" />
    {([[-2.05, 0.88, 6], [2.05, 0.88, 5]] as const).map(([x, y, n]) => <group key={x} position={[x, y, -1.4]}><Rod at={[0, 0.1, 0]} r={0.1} r2={0.13} h={0.2} color="#e2783a" />{range(n).map((i) => <Cone key={i} at={[(i - (n - 1) / 2) * 0.07, 0.36, 0]} r={0.05} h={0.42} sides={4} turn={[0, 0, -(i - (n - 1) / 2) * 0.32]} color={i % 2 ? "#3f6b52" : "#6f9a5e"} />)}</group>)}
  </>;
}
