/** The artist, seated at his easel: long strokes, a dip in the palette, a lean back to judge it, a glance at the featured frame. */
import { ConeGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Quaternion, Shape, ExtrudeGeometry, Vector3 } from "three";
import { blinkAt, hand, HANDS, mixHand, namedPose } from "@/components/avatar/poses";
import { REST_HAND, type Pose, type Rig, type Triple } from "@/components/avatar/rig";

export const PAINTS = ["#1f7fe0", "#f2b63c", "#e2543a", "#f7ead0"];
const LOOP = 13, DIPS = [5.2, 11.2], STUDY = 7.6;
const ease = (v: number) => { const x = Math.max(0, Math.min(1, v)); return x * x * (3 - 2 * x); };
/** Rises from 0 to 1 at `from`, holds, and is back at 0 by `from + long`. */
const beat = (t: number, from: number, long: number, edge = 0.45) => ease((t - from) / edge) * ease((from + long - t) / edge);
const mix = (a: Triple, b: Triple, k: number) => a.map((v, i) => v + (b[i] - v) * k) as unknown as Triple;

/** How he sits: which way he faces, and the stool under him in metres. */
export const SEAT = { turn: -1.3, top: 0.5, back: 0.2 };
/** `glance` 0..1 turns him towards the featured frame. Also returns where the brush points and which paint is on it. */
export function painting(t: number, glance: number): { pose: Pose; aim: Triple; paint: number } {
  const p = namedPose("idle", t), at = t % LOOP, round = Math.floor(t / LOOP);
  const dip = Math.max(...DIPS.map((d) => beat(at, d, 1.5))), study = beat(at, STUDY, 2.6, 0.6) * (1 - glance), away = Math.max(dip, study, glance * 0.8);
  // Strokes: a quick pull down the canvas and a slower lift back, each at a slightly new height.
  const n = t / 1.15, k = n % 1, pull = k < 0.62 ? ease(k / 0.62) : 1 - ease((k - 0.62) / 0.38), high = Math.sin(Math.floor(n) * 2.4) * 0.05;
  const stroke = hand("R", [-0.1 + pull * 0.04, 1.19 + high - pull * 0.17, 0.47 - (k > 0.62 ? 0.03 : 0)], [0.05, 0.46 - pull * 0.3, 1], [0.95, -0.1, 0], HANDS.pinch, [-0.8, -0.6, -0.2]);
  const wetting = hand("R", [-0.02 + Math.sin(t * 7) * 0.02 * dip, 1.02, 0.3], [0.45, -0.45, 0.75], [0.7, -0.5, -0.5], HANDS.pinch, [-0.9, -0.5, -0.3]);
  const resting = hand("R", [-0.14, 1.0, 0.36], [0.1, 0.6, 0.8], [0.95, 0, -0.1], HANDS.pinch, [-0.8, -0.6, -0.2]);
  const right = mixHand(mixHand(stroke, resting, Math.max(study, glance * 0.8)), wetting, dip);
  const pose: Pose = {
    ...p, hips: [0, -0.15, -0.2], feet: { out: 0.05, down: 0, forward: 0.16 }, pelvis: [3, 0, 0], spine: [8 - study * 9 - glance * 5, 0, 0], chest: [4 - study * 3, -6, 0], shoulderR: [0, 14 * (1 - away * 0.6), 0],
    neck: [0, 9 - glance * 7, 0], head: mix(mix(mix([1, 11, 2], [13, 12, 2], dip), [-4, 14, -9], study), [-9, 2, 2], glance),
    handR: right, handL: hand("L", [0.2, 0.8 + Math.sin(t * 1.9) * 0.004, 0.3], [-0.5, 0.05, 0.85], [0, 1, 0.1], HANDS.tray, [0.8, -0.8, -0.3]),
    face: { ...p.face, smirk: 0.35 + study * 0.5 + glance * 0.3, squint: study * 0.35, brow: -0.2 + study * 0.35, yaw: -3, pitch: dip * 5, blink: blinkAt(t) || (dip > 0.5 ? 0.12 : -0.18) },
  };
  return { pose, aim: mix(mix([-0.02, 0.22, 1], [0, 0.8, 0.7], Math.max(study, glance * 0.8)), [0.45, -0.75, 0.55], dip), paint: (round * 2 + DIPS.filter((d) => at > d + 0.8).length) % PAINTS.length };
}

const matte = (color: string, kind = "white", roughness = 0.65) => { const m = new MeshStandardMaterial({ color, roughness }); m.userData.kind = kind; return m; };
const UP = new Vector3(0, 1, 0);
/** The brush in his right hand and the palette on his left. Add `group` to the avatar. */
export class Tools {
  readonly group = new Group();
  private brush = new Group(); private palette = new Group(); private tip = matte(PAINTS[0], "accent", 0.35); private spin = new Quaternion(); private to = new Vector3();
  constructor() {
    const add = (g: Group, m: Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    add(this.brush, new Mesh(new CylinderGeometry(0.011, 0.018, 0.4, 10), matte("#d9a565")), 0, 0.02, 0); add(this.brush, new Mesh(new CylinderGeometry(0.02, 0.014, 0.06, 10), matte("#d8c48c", "metal", 0.35)), 0, 0.24, 0); add(this.brush, new Mesh(new ConeGeometry(0.028, 0.13, 10), this.tip), 0, 0.33, 0);
    const s = new Shape(); s.absellipse(0, 0, 0.21, 0.155, 0, Math.PI * 2); const hole = new Shape(); hole.absellipse(-0.1, -0.075, 0.03, 0.022, 0, Math.PI * 2); s.holes.push(hole);
    const board = add(this.palette, new Mesh(new ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 28 }), matte("#a9662f")), 0, 0, 0); board.rotation.x = -Math.PI / 2;
    [...PAINTS, "#3f9a72", "#23356e"].forEach((c, i) => { const a = 0.35 + i * 0.62, m = add(this.palette, new Mesh(new CylinderGeometry(0.022, 0.032, 0.018, 12), matte(c, "white", 0.3)), Math.cos(a) * 0.145, 0.026, -Math.sin(a) * 0.1); m.scale.x = 1.2; });
    this.group.add(this.brush, this.palette);
  }
  update(rig: Rig, aim: Triple, paint: number) {
    const grip = (side: "R" | "L", f: number, n: number, out: Vector3) => { const q = rig.rotation(`hand${side}`), h = REST_HAND[side]; return out.copy(rig.position(`hand${side}`)).addScaledVector(h.F.clone().applyQuaternion(q), f).addScaledVector(h.P.clone().applyQuaternion(q), n); };
    grip("R", 0.13, 0.045, this.brush.position); this.brush.quaternion.copy(this.spin.setFromUnitVectors(UP, this.to.set(...(aim as [number, number, number])).normalize()));
    grip("L", 0.13, 0.05, this.palette.position); this.palette.rotation.set(0.2, -0.3, 0.05); this.tip.color.set(PAINTS[paint]);
  }
}
