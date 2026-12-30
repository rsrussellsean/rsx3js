"use client";
/** The oil-painted museum: cobalt wall, warm lamps, six gold frames and the canvas he is painting. */
import { useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { memo, useEffect, useMemo, useRef } from "react";
import { BufferGeometry, Color, Float32BufferAttribute, type Group, MeshBasicMaterial, MeshStandardMaterial, type DirectionalLight, type Object3D, SRGBColorSpace, Vector3, type SpotLight, type Texture } from "three";
import { swirlWall } from "@/components/dev/look/paintings";
import { Box, Rod, type V3 } from "@/components/dev/look/props";
import { Beam, range, Sunflowers } from "@/components/dev/look/Corners";
import { PROJECTS } from "@/content/projects";
import { PAINTS, SEAT } from "./painter";

export const RATIO = 9 / 16;
export interface Place { at: V3; turn: number; w: number }
export interface Hang { tall: boolean; from: V3; to: V3; fov: number; stand: V3; easel: V3; hero: Place; wall: Place[]; lamps: V3[]; bench: V3; table: V3; floor: number }
const WALL = -1.93, SAFE = 0.89;
/** Hangs the room by where things sit on screen (0 to 1 across and down), so the composition holds at any window shape. Widths are in picture heights. */
export function hangFor(aspect: number): Hang {
  const tall = aspect < 0.95, z = 7, fov = tall ? 50.4 : 37.9, lens = 2 * Math.tan((fov * Math.PI) / 360), high = (d: number) => (z - d) * lens, y0 = (tall ? 0.349 : 0.3266) * high(WALL);
  // The painting fills the window; a little room is kept above the lamps and below his feet.
  const at = (x: number, y: number, d: number): V3 => [(x - 0.5) * aspect * high(d), y0 + (0.47 - y * SAFE) * high(d), d], on = (x: number, d: number): V3 => [at(x, 0, d)[0], 0, d];
  const hung = (x: number, y: number, w: number, d = WALL, turn = 0): Place => ({ at: at(x, y, d), turn, w: w * high(d) }), small = Math.min(0.145 * aspect, 0.265 * SAFE);
  const room = { tall, from: [0, y0, z] as V3, to: [0, y0, 0] as V3, fov, floor: 0 };
  return tall
    ? { ...room, hero: hung(0.5, 0.345, 0.8 * aspect, -0.9), wall: [hung(0.76, 0.625, 0.27 * aspect), hung(0.24, 0.625, 0.27 * aspect), hung(0.82, 0.135, 0.25 * aspect), hung(0.5, 0.135, 0.25 * aspect), hung(0.18, 0.135, 0.25 * aspect)], lamps: [], stand: on(0.77, -0.5), easel: on(0.46, -0.6), bench: on(-0.3, -1.4), table: on(0.12, -0.3) }
    : { ...room, hero: hung(0.48, 0.42, Math.min(0.42 * aspect, 0.83 * SAFE), -0.7), wall: [hung(0.83, 0.27, small, WALL, -0.1), hung(0.638, 0.762, small * 0.86), hung(0.265, 0.762, small * 0.92), hung(0.115, 0.56, small, WALL, 0.1), hung(0.165, 0.235, small, WALL, 0.1)], lamps: [at(0.17, 0.065, WALL), at(0.5, 0.045, WALL), at(0.83, 0.065, WALL)], stand: on(0.9, 0.1), easel: on(0.8, 0.02), bench: on(0.105, -1.2), table: on(0.744, 0.15) };
}
/** Where a frame hangs while frame `now` is in the middle: each new one trades places with the one before. */
export const placeOf = (h: Hang, i: number, now: number) => (i === now ? h.hero : h.wall[i < now ? i : i - 1]);
/** Shared with the page: which frame is in the middle, how settled it is, how much of the canvas is painted, which paint is wet. */
export interface Show { now: number; settled: number; leap: boolean; done: number; paint: number; frames: (Group | null)[] }
export const newShow = (): Show => ({ now: 0, settled: 1, leap: true, done: 0.3, paint: 0, frames: [] });

/** Crops a picture to 16:9 from the top, as a web page is read. */
export function crop(t: Texture) { const i = t.image as { width: number; height: number }, a = (i.width / i.height) * RATIO; t.colorSpace = SRGBColorSpace; t.anisotropy = 8; if (a < 1) { t.repeat.set(1, a); t.offset.set(0, 1 - a); } else { t.repeat.set(1 / a, 1); t.offset.set((1 - 1 / a) / 2, 0); } }

/** A gold moulding round a picture one unit wide, in one piece with mitred corners, so the brush outlines its edge and nothing inside it. */
function moulding() {
  // Across the profile from the picture outwards: distance, height, and the colour of the strip that starts there.
  const line: [number, number, string][] = [[-0.004, 0.012, "#7a4a20"], [0.014, 0.024, "#8f5a26"], [0.02, 0.03, "#c98a2c"], [0.034, 0.046, "#e0a53c"], [0.052, 0.04, "#d0932f"], [0.062, 0.052, "#f0c863"], [0.076, 0.046, "#c08428"], [0.08, -0.03, ""]];
  const at: number[] = [], ink: number[] = [], c = new Color(), x = 0.5, y = RATIO / 2;
  const corner = (o: number, k: number) => [(x + o) * [-1, 1, 1, -1][k % 4], (y + o) * [-1, -1, 1, 1][k % 4]];
  for (let k = 0; k < 4; k++) for (let i = 0; i < line.length - 1; i++) { const [o, z, tone] = line[i], [p, w] = line[i + 1], a = [...corner(o, k), z], b = [...corner(o, k + 1), z], d = [...corner(p, k), w], e = [...corner(p, k + 1), w]; at.push(...a, ...d, ...e, ...a, ...e, ...b); c.set(tone); for (let n = 0; n < 6; n++) ink.push(c.r, c.g, c.b); }
  const g = new BufferGeometry(); g.setAttribute("position", new Float32BufferAttribute(at, 3)); g.setAttribute("color", new Float32BufferAttribute(ink, 3)); g.computeVertexNormals(); return g;
}

/** Drawn once per layout: rebuilding it when the featured frame changes would remake its geometry each time. */
export default memo(function Museum({ hang, show }: { hang: Hang; show: React.RefObject<Show> }) {
  const shots = useTexture(PROJECTS.map((p) => p.shots[0]), (t) => (Array.isArray(t) ? t : [t]).forEach(crop)), cafe = useTexture("/worlds/cafe.webp", (t) => { t.colorSpace = SRGBColorSpace; t.anisotropy = 8; });
  const wall = useMemo(() => new MeshStandardMaterial({ map: swirlWall(), color: "#dfe1e8", roughness: 0.9 }), []);
  const pictures = useMemo(() => shots.map((map) => { const m = new MeshStandardMaterial({ map, roughness: 0.8 }); m.userData.kind = "white"; return m; }), [shots]);
  const canvas = useMemo(() => {
    const m = new MeshStandardMaterial({ map: cafe, roughness: 0.8 }), u = { uDone: { value: 0.3 }, uWet: { value: new Color(PAINTS[0]) } }; m.userData = { kind: "white", u };
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uDone; uniform vec3 uWet;\nfloat hq(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float sq(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hq(i), hq(i+vec2(1,0)), f.x), mix(hq(i+vec2(0,1)), hq(i+1.), f.x), f.y); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          { vec2 q = vMapUv; float lane = floor((q.y + q.x * .18) * 11.), a = 1. - q.x + (hq(vec2(lane, 3.)) - .5) * .30 + (sq(q * vec2(9., 90.)) - .5) * .12, edge = mix(-.25, 1.25, uDone);
            float paint = smoothstep(edge + .015, edge - .015, a), wet = paint * smoothstep(edge - .10, edge - .01, a);
            // A pencil-thin underdrawing waits on the bare canvas.
            vec3 bare = vec3(.86, .83, .76) * mix(.86, 1., smoothstep(.0, .35, dot(diffuseColor.rgb, vec3(.34))));
            diffuseColor.rgb = mix(mix(bare, diffuseColor.rgb, paint), uWet, wet * .8); }`);
    };
    return m;
  }, [cafe]);
  const gilt = useMemo(() => { const paint = new MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.3 }); paint.userData.kind = "white"; return { shape: moulding(), paint }; }, []);
  const heart = useMemo(() => new Vector3(), []);
  useFrame((_, dt) => {
    const s = show.current; canvas.userData.u.uDone.value = s.done; canvas.userData.u.uWet.value.set(PAINTS[s.paint]);
    const ease = s.leap ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 6.5);
    s.frames.forEach((g, i) => {
      if (!g) return; const p = placeOf(hang, i, s.now); g.position.lerp(heart.set(...p.at), ease); g.rotation.y += (p.turn - g.rotation.y) * ease; g.scale.setScalar(g.scale.x + (p.w - g.scale.x) * ease);
      if (i === s.now) s.settled = Math.max(0, 1 - g.position.distanceTo(heart) / 0.4);
    });
  });
  const [hx, hy] = hang.hero.at, [ex, , ez] = hang.easel, [sx, , sz] = hang.stand;
  return <>
    <color attach="background" args={["#33405c"]} />
    <hemisphereLight args={["#b9c8e4", "#8a6248", 0.62]} />
    <Daylight tall={hang.tall} />
    <Lamp from={[sx - 1.6, 4.9, sz + 3.2]} to={[(ex + sx) / 2 - 0.25, 0.9, ez]} angle={0.5} power={15} />
    <Lamp from={[hx, hy + 2, 2.6]} to={[hx, hy - 0.2, -1]} angle={0.55} power={12} />
    {hang.lamps.map((l, i) => <group key={i} position={l}><Lamp from={[0, 0.05, 0.75]} to={[0, -1.3, -0.1]} angle={0.75} power={10} /><Rod at={[0, 0, 0.42]} r={0.075} h={0.95} turn={[0, 0, Math.PI / 2]} color="#e0a63f" rough={0.35} metal={0.35} /><Box at={[0, -0.06, 0.43]} size={[0.86, 0.03, 0.07]} color="#fff0b8" glow={0.9} /><Rod at={[0, 0.13, 0.2]} r={0.022} h={0.5} turn={[1.15, 0, 0]} color="#c98f32" /><Rod at={[0, 0.22, 0.0]} r={0.09} h={0.05} turn={[Math.PI / 2, 0, 0]} color="#c98f32" /></group>)}
    <directionalLight position={[4, 3, 2]} intensity={0.25} color="#9db8ee" />
    <mesh position={[1.1, hang.tall ? 4 : 3.1, -2.04]} material={wall} receiveShadow><planeGeometry args={hang.tall ? [18.5, 9] : [17.5, 8]} /></mesh>
    <Box at={[0, 0.13, -1.98]} size={[20, 0.26, 0.12]} color="#24509c" rough={0.6} /><Box at={[0, 0.28, -1.96]} size={[20, 0.05, 0.16]} color="#d3a24a" rough={0.5} />
    <Box at={[0, -0.05, 1]} size={[20, 0.1, 14]} color="#a8602f" rough={0.35} />
    {range(27).map((i) => <Box key={i} at={[(i - 13) * 0.72, 0.003, 1]} size={[0.018, 0.006, 14]} color="#6b371f" />)}
    {PROJECTS.map((p, i) => <group key={p.slug} ref={(g) => { show.current.frames[i] = g; }}><mesh geometry={gilt.shape} material={gilt.paint} castShadow receiveShadow /><mesh material={pictures[i]} position={[0, 0, 0.012]} receiveShadow><planeGeometry args={[1, RATIO]} /></mesh></group>)}
    {/* The easel, with the next world on it, turned between him and us */}
    <group position={hang.easel} rotation={[0, 0.5, 0]}>
      <group position={[0, 1.2, 0]} rotation={[-0.08, 0, 0]}><Box at={[0, 0, -0.03]} size={[1.27, 1.25 * RATIO + 0.02, 0.05]} color="#d9cdb2" /><mesh material={canvas} position={[0, 0, 0.002]} receiveShadow><planeGeometry args={[1.25, 1.25 * RATIO]} /></mesh></group>
      <Rod at={[-0.36, 0.8, -0.09]} r={0.028} h={1.65} turn={[-0.06, 0, -0.1]} color="#a8652f" /><Rod at={[0.36, 0.8, -0.09]} r={0.028} h={1.65} turn={[-0.06, 0, 0.1]} color="#a8652f" /><Rod at={[0, 0.85, -0.35]} r={0.028} h={1.8} turn={[0.3, 0, 0]} color="#8a4f26" />
      <Box at={[0, 0.8, 0.03]} size={[1.15, 0.055, 0.13]} color="#a8652f" /><Box at={[0, 1.6, -0.03]} size={[0.18, 0.09, 0.11]} color="#a8652f" />
    </group>
    <Stool at={hang.stand} />
    <Bench at={hang.bench} />
    <group position={hang.table}><Rod at={[0, 0.4, 0]} r={0.3} h={0.05} sides={28} color="#a8652f" />{range(3).map((i) => <Rod key={i} at={[Math.cos(i * 2.1 + 0.5) * 0.18, 0.19, Math.sin(i * 2.1 + 0.5) * 0.18]} r={0.026} h={0.4} color="#7a4526" />)}
      <group position={[-0.08, 0.42, 0]} scale={0.5}><Sunflowers at={[0, 0, 0]} /></group>
      <Rod at={[0.17, 0.52, 0.05]} r={0.065} r2={0.075} h={0.2} color="#e8e2d2" />{range(5).map((i) => <group key={i} position={[0.17 + (i - 2) * 0.024, 0.7, 0.05 + (i % 2) * 0.03]} rotation={[0, 0, (2 - i) * 0.14]}><Rod at={[0, 0, 0]} r={0.008} h={0.28} color="#c98a4a" /><Rod at={[0, 0.17, 0]} r={0.018} r2={0.008} h={0.08} color={PAINTS[i % 4]} /></group>)}
    </group>
    {hang.tall ? null : <Beam at={[hx, 3.4, -1.3]} />}
  </>;
});
/** Late-morning sun through a tall window behind us on the left: it falls across the wall and floor with the window's bars in it. */
function Daylight({ tall }: { tall: boolean }) {
  const sun = useRef<DirectionalLight>(null), aim = useRef<Object3D>(null), pane = useRef<Group>(null), x = tall ? 0.2 : 0.5;
  useEffect(() => { if (sun.current && aim.current) sun.current.target = aim.current; pane.current?.lookAt(x, 1.75, -1.9); }, [x]);
  const w = tall ? 1.7 : 3.1, h = 1.75, wall = useMemo(() => new MeshBasicMaterial({ colorWrite: false, depthWrite: false }), []);
  const slab = (at: V3, size: V3) => <mesh key={at.join()} position={at} material={wall} castShadow userData={{ unlined: true }}><boxGeometry args={size} /></mesh>;
  return <><object3D ref={aim} position={[x, 1.75, -1.9]} />
    <directionalLight ref={sun} position={[x - 6, 7.6, 8]} intensity={2.1} color="#ffe9c8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-camera-far={26} shadow-normalBias={0.03} shadow-radius={9} />
    <group ref={pane} position={[x - 5.1, 6.72, 6.5]}>
      {slab([0, h + 3, 0], [16, 6, 0.05])}{slab([0, -h - 3, 0], [16, 6, 0.05])}{slab([-w - 4, 0, 0], [8, 2 * h, 0.05])}{slab([w + 4, 0, 0], [8, 2 * h, 0.05])}
      {(tall ? [0] : [-w / 3, w / 3]).map((k) => slab([k, 0, 0], [0.13, 2 * h, 0.05]))}{slab([0, 0.35, 0], [2 * w, 0.13, 0.05])}
    </group></>;
}
/** A spotlight that carries its own aim. */
function Lamp({ from, to, angle, power, shadow = false }: { from: V3; to: V3; angle: number; power: number; shadow?: boolean }) {
  const light = useRef<SpotLight>(null), aim = useRef<Object3D>(null);
  useEffect(() => { if (light.current && aim.current) light.current.target = aim.current; }, []);
  return <><object3D ref={aim} position={to} /><spotLight ref={light} position={from} angle={angle} penumbra={0.8} intensity={power} color="#ffd9a0" castShadow={shadow} shadow-mapSize={[2048, 2048]} shadow-normalBias={0.03} shadow-radius={6} /></>;
}
/** His stool: the top meets him where he sits. */
function Stool({ at }: { at: V3 }) {
  return <group position={[at[0] + SEAT.back, 0, at[2]]}><Rod at={[0, SEAT.top - 0.03, 0]} r={0.25} h={0.06} sides={28} color="#b06c34" />{range(4).map((i) => { const a = i * Math.PI / 2 + 0.5; return <Rod key={i} at={[Math.cos(a) * 0.19, SEAT.top / 2 - 0.03, Math.sin(a) * 0.19]} r={0.026} h={SEAT.top - 0.04} color="#7a4526" />; })}<Rod at={[0, SEAT.top * 0.4, 0]} r={0.2} h={0.025} sides={24} color="#8a4f26" /></group>;
}
/** A gallery bench: buttoned burgundy leather on gilded legs. */
function Bench({ at }: { at: V3 }) {
  return <group position={at}>{range(5).map((i) => <Box key={i} at={[(i - 2) * 0.37, 0.47, 0]} size={[0.36, 0.13, 0.56]} color="#8d2636" rough={0.4} />)}<Box at={[0, 0.37, 0]} size={[1.88, 0.08, 0.58]} color="#d99a35" rough={0.4} metal={0.3} />{[-0.86, 0.86].map((x) => [-0.2, 0.22].map((z) => <Rod key={`${x}${z}`} at={[x, 0.17, z]} r={0.025} r2={0.05} h={0.34} color="#d99a35" />))}</group>;
}
