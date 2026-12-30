"use client";
/** The Projects world for approval. Arrow keys, scroll or a click choose a frame. `?t=4` freezes a moment, `?at=2` opens on a frame. */
import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Mesh, NoToneMapping, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion, Scene, ShaderMaterial, Vector3 } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Painter } from "@/components/avatar/casual";
import { undress } from "@/components/avatar/outfits";
import { PROJECTS } from "@/content/projects";
import { PaintStyle } from "@/styles3d/paint";
import { aimAt, newPose } from "@/styles3d/screen";
import Museum, { crop, hangFor, newShow, placeOf, RATIO, type Hang, type Show } from "@/worlds/projects/Museum";
import { Plates } from "@/worlds/projects/plates";
import { painting, SEAT, Tools } from "@/worlds/projects/painter";
import "@/worlds/projects/projects.css";

const FPS = 12, near = (a: number, b: number, dt: number, rate: number) => { const v = b + (a - b) * Math.exp(-dt * rate); return Math.abs(v - b) < 0.0005 ? b : v; };
interface Rect { x: number; y: number; w: number; h: number }
/** The featured screenshot, laid crisp over its painted self with a brushed edge. */
const crisp = () => new ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: null }, uFit: { value: [1, 1, 0, 0] }, uShow: { value: 0 } },
  vertexShader: "varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `varying vec2 q; uniform sampler2D map; uniform vec4 uFit; uniform float uShow; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+1.), f.x), f.y); }
    void main(){ vec2 e = min(q, 1. - q) * vec2(1.78, 1.); float edge = smoothstep(.004, .02, min(e.x, e.y) - n(q * vec2(70., 40.)) * .012), wipe = smoothstep(0., .12, uShow * 1.4 - q.x - .25 * n(q * vec2(4., 34.)));
      gl_FragColor = vec4(texture2D(map, q * uFit.xy + uFit.zw).rgb * vec3(1., .985, .955), edge * wipe); 
      #include <colorspace_fragment>
    }` });

function Stage({ avatar, active, hang, place }: { avatar: React.RefObject<AvatarHandle | null>; active: React.RefObject<number>; hang: Hang; place: (r: Rect[]) => void }) {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size), show = useRef<Show>(newShow()), query = useMemo(() => new URLSearchParams(location.search), []);
  const shots = useTexture(PROJECTS.map((p) => p.shots[0]), (t) => (Array.isArray(t) ? t : [t]).forEach(crop));
  const kit = useMemo(() => ({ scene: new Scene(), over: new Scene(), glass: new Mesh(new PlaneGeometry(1, RATIO), crisp()), style: new PaintStyle(), painter: new Painter(), tools: new Tools(), plates: new Plates(), camera: new PerspectiveCamera(34, 1, 0.1, 60), glance: 0, seen: 0, since: -9, ready: 0 }), []);
  useEffect(() => { const p = new PMREMGenerator(gl); kit.scene.environment = p.fromScene(new RoomEnvironment(), 0.04).texture; kit.scene.environmentIntensity = 0.2; kit.style.key.set(-0.5, 0.6, 0.62).normalize(); p.dispose(); kit.over.add(kit.glass, kit.plates.over); return () => { kit.style.dispose(); kit.plates.dispose(); }; }, [gl, kit]);
  useEffect(() => {
    const c = kit.camera; c.aspect = size.width / size.height; c.fov = hang.fov; c.position.set(...hang.from); c.lookAt(...hang.to); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const v = new Vector3(), on = (p: { at: readonly number[]; w: number }): Rect => { const half = p.w * 0.57, tall = p.w * (RATIO / 2 + 0.07), a = v.set(p.at[0] - half, p.at[1] + tall, p.at[2]).project(c).toArray(), b = v.set(p.at[0] + half, p.at[1] - tall, p.at[2]).project(c).toArray(), X = (n: number) => ((n + 1) / 2) * size.width, Y = (n: number) => ((1 - n) / 2) * size.height; return { x: X(a[0]), y: Y(a[1]), w: X(b[0]) - X(a[0]), h: Y(b[1]) - Y(a[1]) }; };
    place([on(hang.hero), ...hang.wall.map(on)]);
  }, [hang, kit, place, size.width, size.height]);

  useFrame(({ clock }, raw) => {
    const a = avatar.current; if (!a) return;
    const frozen = query.get("t"), t = frozen != null ? Number(frozen) : clock.elapsedTime, dt = Math.min(raw, 0.05), s = show.current, now = active.current, held = Math.floor(t * FPS) / FPS, leap = frozen != null;
    if (kit.seen !== now) { kit.seen = now; kit.since = t; }
    s.now = now; s.leap = leap || kit.ready < 3;
    s.done = leap ? 0.3 + now * 0.14 : near(s.done, 0.3 + now * 0.14, dt, 1.1);
    const look = query.has("glance") || (t - kit.since > 0.15 && t - kit.since < 2.1) ? 1 : 0; kit.glance = leap ? look : near(kit.glance, look, dt, 7);
    const act = painting(held, kit.glance); s.paint = act.paint;
    a.uniforms.uRimPower.value = 0.15; a.show(act.pose); newPose(gl); kit.scene.add(a.group); a.group.position.set(...hang.stand); a.group.rotation.set(0, SEAT.turn, 0);
    undress(a.group, Painter.hides); a.group.add(kit.painter.group, kit.tools.group); kit.painter.update(a.rig, Math.sin(held * 1.3) * 0.014); kit.tools.update(a.rig, act.aim, act.paint);
    const g = new Vector3(0, 0, 1).applyQuaternion(a.rig.rotation("eyeR")).applyQuaternion(a.group.quaternion).applyQuaternion(new Quaternion().copy(kit.camera.quaternion).invert()); kit.style.gaze.set(g.x / g.z, g.y / g.z);
    const r = gl.getPixelRatio(), out = { target: null, x: 0, y: 0, w: Math.floor(size.width * r), h: Math.floor(size.height * r) };
    kit.plates.hang(s.frames, hang, kit.scene); kit.style.render({ gl, scene: kit.scene, camera: kit.camera, time: t, out });
    const f = s.frames[now], m = kit.glass.material; m.uniforms.uShow.value = leap ? 1 : Math.max(0, (s.settled - 0.75) / 0.25);
    kit.glass.visible = !!f && m.uniforms.uShow.value > 0;
    if (f && kit.glass.visible) { const map = shots[now]; m.uniforms.map.value = map; m.uniforms.uFit.value = [map.repeat.x, map.repeat.y, map.offset.x, map.offset.y]; kit.glass.position.copy(f.position); kit.glass.quaternion.copy(f.quaternion); kit.glass.scale.copy(f.scale); kit.glass.translateZ(0.015 * f.scale.x); }
    // Crisp things go on top of the finished painting: the featured screenshot and the lettering.
    kit.plates.letter(); const clear = gl.autoClear; gl.autoClear = false; gl.toneMapping = NoToneMapping; aimAt(gl, out); gl.clearDepth(); gl.render(kit.over, kit.camera); gl.autoClear = clear;
    gl.setRenderTarget(null); gl.setScissorTest(false); if (++kit.ready > 2) document.documentElement.dataset.look = "ready";
  }, 1);
  return createPortal(<Museum hang={hang} show={show} />, kit.scene);
}

export default function ProjectsShot() {
  const avatar = useRef<AvatarHandle | null>(null), active = useRef(0), [now, set] = useState(0), [hang, setHang] = useState<Hang | null>(null), [rects, place] = useState<Rect[]>([]), turned = useRef(0);
  const go = useCallback((n: number) => { active.current = (n + PROJECTS.length) % PROJECTS.length; set(active.current); }, []);
  const stage = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = stage.current!, fit = new ResizeObserver(() => setHang(hangFor(el.clientWidth / el.clientHeight))), f = requestAnimationFrame(() => { go(Number(new URLSearchParams(location.search).get("at") ?? 0)); fit.observe(el); }); return () => { cancelAnimationFrame(f); fit.disconnect(); }; }, [go]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight" || e.key === "ArrowDown") go(active.current + 1); if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(active.current - 1); };
    const wheel = (e: WheelEvent) => { const t = performance.now(); if (Math.abs(e.deltaY) < 8 || t - turned.current < 650) return; turned.current = t; go(Math.max(0, Math.min(PROJECTS.length - 1, active.current + Math.sign(e.deltaY)))); };
    addEventListener("keydown", key); addEventListener("wheel", wheel, { passive: true }); return () => { removeEventListener("keydown", key); removeEventListener("wheel", wheel); };
  }, [go]);
  const p = PROJECTS[now], hero = rects[0], box = (r: Rect) => ({ left: r.x, top: r.y, width: r.w, height: r.h });
  return <main className="gallery-test"><div className={hang?.tall ? "stage tall" : "stage"} ref={stage}>
    {hang && <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: false }}><Suspense fallback={null}><RsxAvatar driver={() => null} onReady={(h) => { avatar.current = h; }} /><Stage avatar={avatar} active={active} hang={hang} place={place} /></Suspense></Canvas>}
    {hang && hero && PROJECTS.map((x, i) => i !== now && <button key={x.slug} className="onWall" style={box(rects[1 + hang.wall.indexOf(placeOf(hang, i, now))])} onClick={() => go(i)} aria-label={`Bring ${x.name} forward`}></button>)}
    {hero && hang && [-1, 1].map((d) => <button key={d} className="turn" style={{ left: hero.x + hero.w / 2 + (d * hero.w * (hang.tall ? 0.555 : 0.46)) / 1.14, top: hero.y + hero.h * (hang.tall ? 1.02 : 1) }} onClick={() => go(now + d)} aria-label={d < 0 ? "Previous project" : "Next project"} />)}
    <h2 className="spoken" aria-live="polite">{p.name}, {now + 1} of {PROJECTS.length}, {p.kind}</h2>
  </div></main>;
}
