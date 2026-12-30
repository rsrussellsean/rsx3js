"use client";
/** A rough corner of each world: enough to judge the art style, not final scenery. */
import { useTexture } from "@react-three/drei";
import { useMemo } from "react";
import { AdditiveBlending, CanvasTexture, CatmullRomCurve3, DoubleSide, LineCurve3, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace, Vector3, type Texture } from "three";
import { nightCafe, swirlWall } from "./paintings";
import { Box, Cone, Lettering, Model, Rod, Tube, type V3 } from "./props";

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** Repeatable scatter. */
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

export function HomeCorner() {
  return <>
    <color attach="background" args={["#050508"]} /><fog attach="fog" args={["#050508", 6, 13]} />
    <hemisphereLight args={["#5c78b8", "#0a0a12", 0.5]} />
    <directionalLight position={[-2.4, 3.6, 4]} intensity={2.1} color="#fff1e4" castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.02} shadow-radius={5} />
    <directionalLight position={[3.5, 2.6, -3]} intensity={2.4} color="#3b8cff" /><directionalLight position={[-3.5, 2.4, -3]} intensity={2.2} color="#2a6cff" />
    <pointLight position={[0, 1.05, 0.5]} intensity={0.28} distance={1.8} color="#8cc4ff" />
    <Model name="throne" /><Model name="desk" /><Model name="laptop" open at={[0, 0.6835, 0.4]} />
    <Lettering text="RUSSELL SEAN" at={[-1.72, 1.74, -1.5]} width={2.5} /><Lettering text="GONZALVE" at={[1.62, 1.74, -1.5]} width={2.5} />
    <Box at={[0, -0.02, 0]} size={[30, 0.04, 30]} color="#0a0b10" rough={0.7} />
    {range(9).map((i) => <Box key={i} at={[(i - 4) * 1.4, 2.5, -3.2]} size={[0.006, 6, 0.006]} color="#24283a" glow={0.5} />)}
  </>;
}

export function InkCorner() {
  const wave = useMemo(() => new CatmullRomCurve3(range(9).map((i) => new Vector3(-1.02 - i * 0.17, 1.78 + Math.sin(i * 0.95) * 0.2, 0.18 - i * 0.075))), []);
  const curtain = useMemo(() => new CatmullRomCurve3(range(7).map((i) => new Vector3(1.05 + (i % 2) * 0.05 + i * 0.09, 0, -1.12 + (i % 2) * 0.1))), []);
  return <>
    <Box at={[0, 2, -1.4]} size={[9, 5, 0.1]} color="#fff" /><Box at={[0, -0.05, 0]} size={[9, 0.1, 6]} color="#fff" />
    <Box at={[0, 0.09, -1.32]} size={[9, 0.18, 0.06]} color="#fff" />
    {/* Window and the town outside it */}
    <Box at={[1.85, 1.75, -1.33]} size={[1.5, 1.7, 0.06]} color="#fff" /><Box at={[1.5, 1.75, -1.29]} size={[0.6, 1.5, 0.05]} color="#999" kind="grey" /><Box at={[2.2, 1.75, -1.29]} size={[0.6, 1.5, 0.05]} color="#999" kind="grey" /><Box at={[1.85, 0.86, -1.2]} size={[1.7, 0.07, 0.28]} color="#fff" />
    {curtain.points.map((p, i) => <Rod key={i} at={[p.x + (i > 3 ? 1.25 : -0.25), 1.72, p.z]} r={0.075} h={1.95} color="#fff" />)}
    {/* Shelf */}
    <Box at={[-1.9, 1.02, -1.2]} size={[1.5, 0.05, 0.34]} color="#fff" />
    {range(9).map((i) => <Box key={i} at={[-2.5 + i * 0.13, 1.045 + 0.2 + rnd(i, 1) * 0.05, -1.2]} size={[0.1, 0.4 + rnd(i, 1) * 0.1, 0.24]} turn={[0, 0, i === 8 ? -0.22 : 0]} color={i % 3 === 1 ? "#111" : "#fff"} kind={i % 3 === 1 ? "black" : i % 4 === 2 ? "grey" : "white"} />)}
    <group position={[1.35, 0, -0.45]} rotation={[0, -0.42, 0]} scale={0.8}><Model name="desk" ink /><Model name="laptop" ink open at={[-0.1, 0.6835, 0.5]} turn={[0, 2.8, 0]} /><Rod at={[-0.75, 0.75, 0.6]} r={0.07} h={0.18} color="#fff" /><Box at={[0.72, 0.7, 0.55]} size={[0.42, 0.07, 0.3]} turn={[0, 0.3, 0]} color="#fff" /><Box at={[0.7, 0.765, 0.55]} size={[0.36, 0.06, 0.28]} turn={[0, 0.05, 0]} color="#111" kind="black" /></group>
    <Tube curve={wave} r={0.02} color="#0088ff" kind="accent" />
  </>;
}

/** The painted picture appearing on its canvas, stroke by stroke. */
function Canvas3({ url, ...rest }: { url: string } & Omit<Painted, "map">) { return <Picture map={useTexture(url, (t) => { t.colorSpace = SRGBColorSpace; })} {...rest} />; }
interface Painted { map: Texture; at: V3; turn?: V3; w: number; done?: number }
function Picture({ map, at, turn, w, done = 1 }: Painted) {
  const h = w * 0.62;
  const m = useMemo(() => {
    const k = new MeshStandardMaterial({ map, roughness: 0.8 });
    k.onBeforeCompile = (s) => {
      s.uniforms.uDone = { value: done };
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uDone;\nfloat hq(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float sq(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hq(i), hq(i+vec2(1,0)), f.x), mix(hq(i+vec2(0,1)), hq(i+1.), f.x), f.y); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          { vec2 q = vMapUv; float lane = floor((q.y + q.x * .18) * 9.), a = q.x + (hq(vec2(lane, 3.)) - .5) * .34 + (sq(q * vec2(9., 90.)) - .5) * .12; float paint = smoothstep(uDone + .015, uDone - .015, a);
            float wet = paint * smoothstep(uDone - .09, uDone - .01, a); diffuseColor.rgb = mix(vec3(.86, .83, .76), diffuseColor.rgb, paint); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0., .24, .95), wet * (uDone < 1. ? .85 : 0.)); }`);
    };
    k.userData.kind = "white"; return k;
  }, [map, done]);
  return <group position={at} rotation={turn}>
    <Box at={[0, 0, -0.035]} size={[w + 0.14, h + 0.14, 0.06]} color="#a8742e" rough={0.4} metal={0.5} /><Box at={[0, 0, -0.02]} size={[w + 0.05, h + 0.05, 0.06]} color="#5a3a1a" />
    <mesh position={[0, 0, 0.014]} material={m} receiveShadow><planeGeometry args={[w, h]} /></mesh>
  </group>;
}
export function Beam({ at, turn }: { at: V3; turn?: V3 }) {
  const m = useMemo(() => new MeshBasicMaterial({ color: "#ffdca0", transparent: true, opacity: 0.045, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }), []);
  return <mesh position={at} rotation={turn} material={m} userData={{ unlined: true }}><cylinderGeometry args={[0.12, 1.25, 4.4, 32, 1, true]} /></mesh>;
}
/** Sunflowers in a clay jar: ragged gold petals round a dark seed head. */
export function Sunflowers({ at }: { at: V3 }) {
  const heads: [number, number, number, number][] = [[-0.3, 1.28, 0.1, 0.2], [0.02, 1.5, 0, 0.23], [0.32, 1.3, 0.08, 0.2], [-0.14, 1.08, 0.26, 0.17], [0.2, 1.02, 0.27, 0.18]];
  return <group position={at}><Rod at={[0, 0.32, 0]} r={0.2} r2={0.28} h={0.64} color="#c98a3c" /><Rod at={[0, 0.66, 0]} r={0.2} h={0.07} color="#e8c47a" />
    {heads.map(([x, y, z, r], n) => <group key={n}><Tube curve={new LineCurve3(new Vector3(x * 0.2, 0.62, z * 0.2), new Vector3(x, y, z - 0.03))} r={0.02} color="#4f7a3a" /><group position={[x, y, z]} rotation={[-0.1 + z, x * 0.9, n]}>{range(13).map((i) => { const a = (i / 13) * Math.PI * 2; return <Cone key={i} at={[Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, 0]} r={r * 0.3} h={r * 0.95} sides={4} turn={[0, 0, a - Math.PI / 2]} color={i % 3 ? "#f2b22e" : "#e08a1e"} />; })}<mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.45, 1]}><sphereGeometry args={[r * 0.52, 14, 10]} /><meshStandardMaterial color="#5a3216" roughness={0.9} /></mesh></group></group>)}
  </group>;
}
export function MuseumCorner() {
  const wall = useMemo(() => new MeshStandardMaterial({ map: swirlWall(), roughness: 0.9 }), []), cafe = useMemo(() => nightCafe(), []);
  return <>
    <color attach="background" args={["#33405c"]} />
    <hemisphereLight args={["#9fb8e6", "#7a4a34", 1.0]} />
    <spotLight position={[-0.6, 4.6, 3.2]} angle={0.62} penumbra={0.7} intensity={62} color="#ffdfae" castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={0.03} shadow-radius={6} />
    <spotLight position={[-3, 4.4, 1.2]} angle={0.5} penumbra={0.8} intensity={30} color="#ffcf90" target-position={[-3, 1.4, -2]} />
    <directionalLight position={[4, 3, 2]} intensity={0.9} color="#7fa8ff" />
    <mesh position={[0, 2.4, -2.04]} material={wall} receiveShadow><planeGeometry args={[14, 5.6]} /></mesh><Box at={[0, 0.45, -2.0]} size={[14, 0.9, 0.12]} color="#6d3b2c" rough={0.5} /><Box at={[0, 0.93, -1.96]} size={[14, 0.07, 0.2]} color="#b98a4a" rough={0.5} />
    <Box at={[0, 4.1, -1.95]} size={[14, 0.16, 0.24]} color="#c9a465" />
    <Box at={[0, -0.05, 0]} size={[16, 0.1, 10]} color="#8a4f2e" rough={0.35} />
    {range(15).map((i) => <Box key={i} at={[(i - 7) * 0.72, 0.003, 0]} size={[0.018, 0.006, 10]} color="#5b2f1c" />)}
    {([-4.3, -1.55, 2.95] as const).map((x) => <group key={x} position={[x, 0, -1.7]}><Rod at={[0, 2.2, 0]} r={0.24} r2={0.2} h={3.8} sides={28} color="#d9c9a6" /><Rod at={[0, 0.16, 0]} r={0.36} h={0.32} color="#c2ac82" /><Rod at={[0, 4.02, 0]} r={0.22} r2={0.36} h={0.26} color="#c2ac82" /></group>)}
    <Canvas3 url="/images/projects/likhenyo-1.webp" at={[-2.95, 2.25, -2]} w={1.9} /><Canvas3 url="/images/projects/calvision-1.webp" at={[4.6, 2.25, -2]} w={1.9} />
    {/* Easel */}
    <group position={[0.78, 0, -0.3]} rotation={[0, -0.5, 0]}>
      <Picture map={cafe} at={[0, 1.42, 0]} turn={[-0.08, 0, 0]} w={1.75} done={0.6} />
      <Rod at={[-0.5, 0.95, -0.09]} r={0.03} h={2.0} turn={[-0.06, 0, -0.1]} color="#7a4a26" /><Rod at={[0.5, 0.95, -0.09]} r={0.03} h={2.0} turn={[-0.06, 0, 0.1]} color="#7a4a26" /><Rod at={[0, 1, -0.4]} r={0.03} h={2.1} turn={[0.3, 0, 0]} color="#7a4a26" /><Box at={[0, 0.83, 0.03]} size={[1.5, 0.05, 0.14]} color="#7a4a26" />
    </group>
    {/* Potted greenery and paint pots */}
    <Sunflowers at={[2.3, 0, -0.75]} />
    {["#0088ff", "#e2543a", "#f2b63c"].map((c, i) => <group key={c}><Rod at={[-0.05 + i * 0.24, 0.09, 0.75 - i * 0.06]} r={0.085} h={0.18} color="#e8e2d2" /><Rod at={[-0.05 + i * 0.24, 0.183, 0.75 - i * 0.06]} r={0.07} h={0.01} color={c} glow={0.15} /></group>)}
    <Beam at={[1.1, 2.4, -1.3]} /><Beam at={[-2.95, 2.6, -1.4]} turn={[0.12, 0, 0]} />
  </>;
}

/** Bands of sunset sky with the glow gathered round the sun. */
function Sky({ at, size }: { at: V3; size: [number, number] }) {
  const m = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!, up = g.createLinearGradient(0, 0, 0, 256);
    ([[0, "#4a3563"], [0.22, "#86527c"], [0.44, "#cf6a70"], [0.62, "#f28a4e"], [0.78, "#ffbd62"], [1, "#ffe7a0"]] as const).forEach(([k, v]) => up.addColorStop(k, v)); g.fillStyle = up; g.fillRect(0, 0, 512, 256);
    const glow = g.createRadialGradient(330, 176, 8, 330, 176, 150); glow.addColorStop(0, "#fff3c0ee"); glow.addColorStop(0.35, "#ffd07866"); glow.addColorStop(1, "#ffb05000"); g.fillStyle = glow; g.fillRect(0, 0, 512, 256);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; const k = new MeshBasicMaterial({ map: t }); k.userData.kind = "white"; return k;
  }, []);
  return <mesh position={at} material={m}><planeGeometry args={size} /></mesh>;
}
const CLOUDS: [number, number, number, string][] = [[-5.6, 5.5, 3.2, "#e98a7c"], [-4.4, 5.2, 2.1, "#ffb27c"], [-1.2, 6.2, 2.6, "#a8607c"], [3.9, 5.7, 3.4, "#f39a70"], [5.0, 5.4, 2.0, "#ffd08c"], [0.9, 4.7, 1.9, "#ffb27c"], [-6.4, 4.1, 2.2, "#ffb878"]];
/** Rows of towers against the light, nearer rows darker. */
function Skyline({ z, base, color, tall, seed, lit }: { z: number; base: number; color: string; tall: number; seed: number; lit?: boolean }) {
  return <>{range(20).map((i) => { const h = 0.7 + rnd(i, seed) ** 1.6 * tall, x = -9.5 + i + rnd(i, seed + 1) * 0.3; return <group key={i}>
    <Box at={[x, base + h / 2, z]} size={[0.72 + rnd(i, seed + 2) * 0.4, h, 0.3]} color={color} glow={0.75} />{rnd(i, seed + 4) > 0.75 && <Box at={[x, base + h + 0.2, z]} size={[0.05, 0.4, 0.05]} color={color} glow={0.75} />}
    {lit && range(5).map((k) => rnd(i * 7 + k, seed + 3) > 0.45 && <Box key={k} at={[x - 0.2 + (k % 2) * 0.32, base + h - 0.3 - Math.floor(k / 2) * 0.36, z + 0.17]} size={[0.11, 0.13, 0.01]} color="#ffc86e" glow={1.3} />)}</group>; })}</>;
}
/** Contact: at the laptop again, in a room full of evening sun, the city going down behind him. */
export function SunsetCorner() {
  const wood = "#8a5a3c", dark = "#5a3830";
  return <>
    <hemisphereLight args={["#ffd2b4", "#80607a", 1.6]} /><directionalLight position={[2.4, 2.6, -4]} intensity={4.2} color="#ff9d4e" castShadow shadow-mapSize={[1024, 1024]} shadow-normalBias={0.03} shadow-camera-left={-4} shadow-camera-right={4} />
    <directionalLight position={[-0.8, 2.2, 5]} intensity={2.3} color="#ffe2cf" />
    <Sky at={[0, 3.4, -16]} size={[26, 9]} /><mesh position={[3.5, 3.3, -15.6]}><circleGeometry args={[0.95, 32]} /><meshBasicMaterial color="#fff6d0" /></mesh>
    {CLOUDS.map(([x, y, w, c], i) => <group key={i}><Box at={[x, y * 0.82, -15.4]} size={[w, 0.16, 0.02]} color={c} glow={0.9} /><Box at={[x + w * 0.12, y * 0.82 + 0.15, -15.4]} size={[w * 0.55, 0.16, 0.02]} color={c} glow={0.9} /></group>)}
    <Skyline z={-13} base={-0.6} color="#b5606c" tall={2.6} seed={3} /><Skyline z={-10.5} base={-1} color="#6d3f62" tall={2.5} seed={11} lit />
    {/* Wall with a wide window */}
    {([[-3.55, 1.7, 2.9, 4.6], [3.75, 1.7, 2.5, 4.6]] as const).map(([x, y, w, h]) => <Box key={x} at={[x, y, -1.7]} size={[w, h, 0.16]} color="#9a6a72" />)}<Box at={[0.2, 0.32, -1.7]} size={[4.7, 1.0, 0.16]} color="#9a6a72" /><Box at={[0.2, 3.62, -1.7]} size={[4.7, 0.9, 0.16]} color="#9a6a72" />
    {[-2.1, -0.55, 0.98, 2.5].map((x) => <Box key={x} at={[x, 2, -1.66]} size={[0.085, 2.4, 0.13]} color={dark} />)}<Box at={[0.2, 3.16, -1.66]} size={[4.7, 0.1, 0.14]} color={dark} /><Box at={[0.2, 2.5, -1.67]} size={[4.7, 0.05, 0.1]} color={dark} /><Box at={[0.2, 0.84, -1.5]} size={[4.9, 0.09, 0.45]} color={wood} />
    {/* Red curtain, tied to one side */}
    {range(7).map((i) => <Rod key={i} at={[-2.62 + i * 0.13, 1.95, -1.4 + (i % 2) * 0.07]} r={0.085} h={2.75} color={i % 2 ? "#a94b42" : "#84383a"} />)}<Rod at={[0.2, 3.34, -1.4]} r={0.03} h={5.6} turn={[0, 0, Math.PI / 2]} color={dark} />
    <Box at={[0, -0.05, 0]} size={[12, 0.1, 6]} color="#6e4438" />
    {/* Desk, chair, laptop */}
    <Box at={[0.1, 0.635, 0.5]} size={[3.3, 0.07, 0.95]} color="#a8693f" /><Box at={[0.1, 0.54, 0.93]} size={[3.2, 0.14, 0.05]} color={wood} />{[-1.45, 1.65].map((x) => <Box key={x} at={[x, 0.3, 0.55]} size={[0.1, 0.6, 0.75]} color={wood} />)}
    <Box at={[0, 0.95, -0.62]} size={[0.86, 0.9, 0.1]} color="#4b6a5e" /><Box at={[0, 0.45, -0.3]} size={[0.8, 0.12, 0.6]} color="#4b6a5e" />
    <Model name="laptop" open at={[0, 0.6935, 0.42]} />
    {/* Mug, letters, book, radio: the things that become contact links */}
    <Rod at={[-0.72, 0.76, 0.66]} r={0.075} h={0.17} color="#fbe3c4" /><Box at={[-1.15, 0.685, 0.68]} size={[0.38, 0.025, 0.25]} turn={[0, 0.3, 0]} color="#fff6dc" /><Box at={[-1.12, 0.705, 0.68]} size={[0.05, 0.02, 0.05]} turn={[0, 0.3, 0]} color="#cf4a42" />
    <Box at={[0.86, 0.71, 0.62]} size={[0.44, 0.08, 0.32]} turn={[0, -0.2, 0]} color="#84383a" /><Box at={[0.84, 0.785, 0.62]} size={[0.38, 0.07, 0.29]} turn={[0, 0.12, 0]} color="#4b6a5e" />
    <Box at={[1.42, 0.83, 0.45]} size={[0.46, 0.32, 0.18]} color="#5e4231" /><Rod at={[1.32, 0.83, 0.55]} r={0.1} h={0.03} turn={[Math.PI / 2, 0, 0]} color="#b58553" /><Box at={[1.54, 0.88, 0.55]} size={[0.13, 0.08, 0.02]} color="#ffc86e" glow={0.8} /><Rod at={[1.6, 1.16, 0.42]} r={0.01} h={0.5} turn={[0, 0, -0.35]} color="#c9cfe0" />
    {/* Sill plants and notice board */}
    {[[-1.45, 5], [1.95, 6]].map(([x, n]) => <group key={x} position={[x, 0.89, -1.42]}><Rod at={[0, 0.1, 0]} r={0.1} r2={0.13} h={0.2} color="#cf6545" />{range(n).map((i) => <Cone key={i} at={[(i - (n - 1) / 2) * 0.06, 0.34, 0]} r={0.045} h={0.38} sides={4} turn={[0, 0, -(i - (n - 1) / 2) * 0.32]} color={i % 2 ? "#4b6a5e" : "#7f9468"} />)}</group>)}
    <Box at={[3.3, 2.1, -1.58]} size={[1.15, 0.85, 0.05]} color="#b58553" />{([[-0.3, 0.14, "#fff6dc"], [0.08, 0.2, "#76c4f2"], [0.32, -0.12, "#f2c6a8"], [-0.18, -0.2, "#fbe3c4"]] as const).map(([x, y, c]) => <Box key={c} at={[3.3 + x, 2.1 + y, -1.54]} size={[0.24, 0.2, 0.02]} turn={[0, 0, x * 0.3]} color={c} />)}
  </>;
}
