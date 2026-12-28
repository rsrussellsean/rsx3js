"use client";

/** Development only: one avatar, one canvas, four art styles. Click a panel to enlarge it. */
import { Canvas, createPortal, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ACESFilmicToneMapping, Mesh, MeshStandardMaterial, CylinderGeometry, ConeGeometry, Group, PerspectiveCamera, PMREMGenerator, Quaternion, Scene, Vector3 } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import RsxAvatar, { type AvatarHandle } from "@/components/avatar/RsxAvatar";
import { REST_HAND, type Pose } from "@/components/avatar/rig";
import { Dreamer, Painter } from "@/components/avatar/casual";
import { undress } from "@/components/avatar/outfits";
import { CafeCorner } from "@/components/dev/look/CafeCorner";
import { HomeCorner, MuseumCorner } from "@/components/dev/look/Corners";
import { paintPose, sunsetPose, typingPose } from "@/components/dev/look/poses";
import { PaintStyle } from "@/styles3d/paint";
import { PixelStyle, WINTER } from "@/styles3d/pixel";
import { AboutWorld } from "@/worlds/about/AboutWorld";
import { aimAt, newPose, type Style } from "@/styles3d/screen";

type V3 = [number, number, number];
interface World { id: string; name: string; from: V3; to: V3; fov: number; stand: V3; turn: number; pose: (t: number) => Pose; fps: number; rim: number; env: number; tool?: V3 }
const WORLDS: World[] = [
  { id: "home", name: "01 Home / 3D", from: [-0.12, 1.72, 4.4], to: [0, 1.28, 0], fov: 30, stand: [0, 0, 0], turn: 0, pose: typingPose, fps: 60, rim: 0.9, env: 0.12 },
  { id: "about", name: "02 About / anime", from: [0.15, 1.5, 4.5], to: [-0.05, 1.32, 0], fov: 30, stand: [0, 0, 0.1], turn: 0, pose: typingPose, fps: 12, rim: 0, env: 0 },
  { id: "projects", name: "03 Projects / paint", from: [-0.7, 1.75, 5.6], to: [0.1, 1.45, -0.3], fov: 34, stand: [-0.72, 0, 0.1], turn: 1.05, pose: paintPose, fps: 12, rim: 0.15, env: 0.25, tool: [0.1, 0.3, 1] },
  { id: "contact", name: "04 Contact / pixel", from: [0.15, 1.95, 5.3], to: [0.15, 1.42, -0.4], fov: 35, stand: [0, 0, 0], turn: 0, pose: sunsetPose, fps: 10, rim: 0.12, env: 0.05 },
];

/** Brush or pencil, held at the fingertips. */
function makeTool() {
  const g = new Group(), wood = new MeshStandardMaterial({ color: "#e9c48b", roughness: 0.6 }), tip = new MeshStandardMaterial({ color: "#0088ff", roughness: 0.4 }); wood.userData.kind = "white"; tip.userData.kind = "accent";
  const rod = new Mesh(new CylinderGeometry(0.014, 0.018, 0.42, 8), wood), head = new Mesh(new ConeGeometry(0.032, 0.13, 8), tip); rod.position.y = 0.04; head.position.y = 0.3; rod.castShadow = head.castShadow = true; g.add(rod, head); return g;
}

function Renderer({ scenes, avatar, focus }: { scenes: Scene[]; avatar: React.RefObject<AvatarHandle | null>; focus: number }) {
  const gl = useThree((s) => s.gl), size = useThree((s) => s.size), tool = useMemo(() => makeTool(), []);
  const kit = useMemo(() => ({ styles: [null, null, new PaintStyle(), new PixelStyle(WINTER)] as (Style | null)[], about: new AboutWorld(), painter: new Painter(), dreamer: new Dreamer(), cameras: WORLDS.map((w) => new PerspectiveCamera(w.fov, 1, 0.1, 60)) }), []);
  useEffect(() => { const p = new PMREMGenerator(gl), env = p.fromScene(new RoomEnvironment(), 0.04).texture; scenes.forEach((s, i) => { s.environment = env; s.environmentIntensity = WORLDS[i].env; }); p.dispose(); }, [gl, scenes]);
  useEffect(() => () => { kit.styles.forEach((s) => s?.dispose()); kit.about.dispose(); }, [kit]);
  const up = useMemo(() => new Vector3(0, 1, 0), []), q = useMemo(() => new Quaternion(), []);

  useFrame(({ clock }) => {
    const a = avatar.current; if (!a) return;
    const r = gl.getPixelRatio(), W = Math.floor(size.width * r), H = Math.floor(size.height * r), t = clock.elapsedTime, gap = Math.round(6 * r);
    gl.setRenderTarget(null); gl.setScissorTest(false); gl.setViewport(0, 0, size.width, size.height); gl.setClearColor(0x15161a, 1); gl.clear();
    WORLDS.forEach((w, i) => {
      if (focus >= 0 && focus !== i) return;
      const cw = focus >= 0 ? W : Math.floor((W - gap) / 2), ch = focus >= 0 ? H : Math.floor((H - gap) / 2);
      const out = { target: null, x: focus >= 0 ? 0 : (i % 2) * (cw + gap), y: focus >= 0 ? 0 : i < 2 ? ch + gap : 0, w: cw, h: ch };
      if (w.id === "about") { kit.about.enter(a); kit.about.draw(gl, a, t % 14, out); kit.about.leave(a); return; }
      const camera = kit.cameras[i], held = Math.floor(t * w.fps) / w.fps; camera.aspect = cw / ch; camera.fov = camera.aspect < 1 ? w.fov * 1.5 : w.fov; camera.position.set(...w.from); camera.lookAt(...w.to); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      const pose = w.pose(held); a.uniforms.uRimPower.value = w.rim; a.show(pose); newPose(gl); scenes[i].add(a.group); a.group.position.set(...w.stand); a.group.rotation.set(0, w.turn, 0);
      const wear = w.id === "projects" ? kit.painter : w.id === "contact" ? kit.dreamer : null; undress(a.group, w.id === "projects" ? Painter.hides : w.id === "contact" ? Dreamer.hides : null); a.group.remove(kit.painter.group, kit.dreamer.group);
      if (wear) { a.group.add(wear.group); if (wear instanceof Painter) wear.update(a.rig, Math.sin(held * 1.3) * 0.014); else wear.update(a.rig); }
      tool.visible = !!w.tool;
      if (w.tool) { const wrist = a.rig.position("handR"), turn = a.rig.rotation("handR"), F = REST_HAND.R.F.clone().applyQuaternion(turn), P = REST_HAND.R.P.clone().applyQuaternion(turn); a.group.add(tool); tool.position.copy(wrist).addScaledVector(F, 0.13).addScaledVector(P, 0.045); tool.quaternion.copy(q.setFromUnitVectors(up, new Vector3(...w.tool).normalize())); }
      const style = kit.styles[i];
      if (style instanceof PaintStyle) { const g = new Vector3(0, 0, 1).applyQuaternion(a.rig.rotation("eyeR")).applyQuaternion(a.group.quaternion).applyQuaternion(camera.quaternion.clone().invert()); style.gaze.set(g.x / g.z, g.y / g.z); }
      if (style) style.render({ gl, scene: scenes[i], camera, time: t, out });
      else { gl.toneMapping = ACESFilmicToneMapping; aimAt(gl, out); gl.render(scenes[i], camera); }
    });
    gl.setRenderTarget(null); gl.setScissorTest(false);
    document.documentElement.dataset.look = "ready";
  }, 1);
  return null;
}

const CORNERS = [HomeCorner, null, MuseumCorner, CafeCorner];
export default function LookTest() {
  const [focus, setFocus] = useState(-1), avatar = useRef<AvatarHandle | null>(null), [scenes] = useState(() => WORLDS.map(() => new Scene()));
  useEffect(() => { const n = WORLDS.findIndex((w) => w.id === location.hash.slice(1)); if (n >= 0) requestAnimationFrame(() => setFocus(n)); }, []);
  return (
    <main style={{ position: "fixed", inset: 0, background: "#15161a" }}>
      <Canvas shadows dpr={[1, 1.5]} gl={{ antialias: true }}>
        <Suspense fallback={null}>
          <RsxAvatar driver={() => null} onReady={(h) => { avatar.current = h; }} />
          {CORNERS.map((C, i) => <group key={WORLDS[i].id}>{C && createPortal(<C />, scenes[i])}</group>)}
          <Renderer scenes={scenes} avatar={avatar} focus={focus} />
        </Suspense>
      </Canvas>
      <div style={{ position: "fixed", inset: 0, display: "grid", gridTemplateColumns: focus < 0 ? "1fr 1fr" : "1fr" }}>
        {WORLDS.map((w, i) => (focus < 0 || focus === i) && <button key={w.id} id={`look-${w.id}`} onClick={() => setFocus(focus < 0 ? i : -1)} style={{ background: "none", border: 0, cursor: "pointer", display: "flex", alignItems: "flex-start", padding: 14 }}><span style={{ background: "#08090dcc", color: "#fff", padding: "5px 10px", font: "13px ui-monospace, monospace" }}>{w.name}{focus >= 0 ? "  (click to go back)" : ""}</span></button>)}
      </div>
    </main>
  );
}
