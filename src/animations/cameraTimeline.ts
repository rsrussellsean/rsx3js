import { Matrix4, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { DIVE, SHOTS } from "@/config/cameraConfig";
import { LAPTOP } from "@/config/introConfig";
import { BEAT } from "@/config/storyboard";
import { clamp01, lerp, smoother, track, track3, type V3 } from "@/lib/curves";
import { ring } from "@/lib/springs";
import { laptopAt, screenFrame } from "./laptopTimeline";

const world = SHOTS.map((s) => {
  if (!s.follow) return s; const p = laptopAt(s.t).position, add = (v: V3): V3 => [v[0] + p.x, v[1] + p.y, v[2] + p.z];
  return { ...s, pos: add(s.pos), look: add(s.look) };
});
const pos = track3(world.map((s) => [s.t, s.pos] as const)), look = track3(world.map((s) => [s.t, s.look] as const)), fov = track(world.map((s) => [s.t, s.fov] as const));
const UP = new Vector3(0, 1, 0), M = new Matrix4();
const lookQ = (p: Vector3, at: Vector3) => new Quaternion().setFromRotationMatrix(M.lookAt(p, at, UP));

export interface CameraState { position: Vector3; rotation: Quaternion; fov: number; target: Vector3 }

const FINAL = screenFrame(laptopAt(BEAT.end));
/** Distance at which the viewport sits fully inside the display. */
export function fillDistance(aspect: number, fovDeg: number) {
  const h = Math.min(LAPTOP.screen.h, LAPTOP.screen.w / aspect); return h / 2 / Math.tan((fovDeg * Math.PI) / 360);
}

export function cameraAt(t: number, aspect = 16 / 9): CameraState {
  const position = new Vector3(...pos(t)), target = new Vector3(...look(t)); let f = fov(t);
  // One firm push from the catch, not a shake.
  const kick = ring(t - BEAT.contact, 7, 13); position.x += 0.035 * kick; position.y -= 0.02 * kick;
  let rotation = lookQ(position, target);

  // Narrow screens: step back so the action still fits across.
  const narrow = clamp01((1.6 - aspect) / 1.15);
  if (narrow > 0 && t < DIVE.to) {
    const back = 1 + narrow * 0.85 * (1 - smoother(DIVE.from, DIVE.mid, t)); position.sub(target).multiplyScalar(back).add(target);
    if (t < 0.3) { const k = narrow * (1 - smoother(0, 0.3, t)); position.x = lerp(position.x, -0.35, k); target.x = lerp(target.x, -0.35, k); rotation = lookQ(position, target); }
  }
  if (t > DIVE.from) {
    const n = FINAL.normal, at = (d: number) => FINAL.center.clone().addScaledVector(n, d), end = fillDistance(aspect, DIVE.fov);
    const start = position.clone(), k1 = smoother(DIVE.from, DIVE.mid + 0.12, t), u = clamp01((t - DIVE.from) / (DIVE.to - DIVE.from)) ** 0.8;
    // Distance eases in and out; the sideways offset is gone well before the glass.
    const d = lerp(FINAL.center.distanceTo(start), end, u * u * (3 - 2 * u) * 0.55 + smoother(0, 1, u) * 0.45);
    const dir = start.sub(FINAL.center).normalize().lerp(n, k1).normalize(); position.copy(FINAL.center).addScaledVector(dir, d);
    const face = new Quaternion().setFromRotationMatrix(M.makeBasis(FINAL.right, FINAL.up, n));
    rotation = rotation.slerp(face, k1); target.lerp(FINAL.center, k1); f = lerp(f, DIVE.fov, k1);
    if (t >= DIVE.to) { position.copy(at(end)); rotation.copy(face); f = DIVE.fov; }
  }
  return { position, rotation, fov: f, target };
}

export function applyCamera(cam: PerspectiveCamera, s: CameraState, aspect: number) {
  cam.position.copy(s.position); cam.quaternion.copy(s.rotation); cam.fov = s.fov; cam.aspect = aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
