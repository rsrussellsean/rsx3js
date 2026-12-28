/**
 * Poses the RSX skeleton. Knows nothing about the intro: give it a Pose in the
 * avatar's own space (y up, facing +z, his right hand at -x) and it does the rest.
 */
import { Matrix4, Object3D, Quaternion, Vector3 } from "three";
import { aim, solveTwoBone, twistAbout } from "@/lib/ik";

export type Side = "R" | "L";
export const FINGERS = ["index", "middle", "ring", "pinky"] as const;
export type Triple = readonly [number, number, number];

export interface HandShape {
  /** Extra flexion per joint in degrees, for index, middle, ring, pinky. */
  flex: readonly [Triple, Triple, Triple, Triple];
  /** Degrees of fan between the fingers. */
  spread: number;
  /** Thumb segment directions in hand space: (along fingers, out of the palm, thumb side). */
  thumb: readonly [Triple, Triple, Triple];
}
export interface HandTarget { position: Vector3; rotation: Quaternion; shape: HandShape; pole: Vector3 }
export interface Face { yaw: number; pitch: number; blink: number; squint: number; brow: number; smirk: number }
export interface Pose {
  hips: Triple;
  /** Pitch, yaw, roll in degrees. Positive pitch leans forward. */
  pelvis: Triple; spine: Triple; chest: Triple; neck: Triple; head: Triple;
  shoulderR: Triple; shoulderL: Triple;
  handR: HandTarget; handL: HandTarget; face: Face;
  /** Secondary motion for hair and jacket hem, in metres. */
  sway: Triple;
  /** Where seated feet rest, moved from the standing spot, in metres. Out is away from the other foot. */
  feet?: { out: number; down: number; forward: number };
}

const RAD = Math.PI / 180, A35 = 35 * RAD;
/** Rest-pose hand axes: fingers, palm normal, thumb side. */
export const REST_HAND = {
  R: { F: new Vector3(-Math.cos(A35), -Math.sin(A35), 0), P: new Vector3(Math.sin(A35), -Math.cos(A35), 0), T: new Vector3(0, 0, 1) },
  L: { F: new Vector3(Math.cos(A35), -Math.sin(A35), 0), P: new Vector3(-Math.sin(A35), -Math.cos(A35), 0), T: new Vector3(0, 0, 1) },
} as const;

const basis = (F: Vector3, P: Vector3) => new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(F, P, new Vector3().crossVectors(F, P)));
const REST_Q = { R: basis(REST_HAND.R.F, REST_HAND.R.P).invert(), L: basis(REST_HAND.L.F, REST_HAND.L.P).invert() };

/** Rotation (from rest) that points the fingers along F with the palm facing P. */
export function handRotation(side: Side, F: Triple, P: Triple): Quaternion {
  const f = new Vector3(...F).normalize(), p = new Vector3(...P); p.addScaledVector(f, -p.dot(f)).normalize();
  return basis(f, p).multiply(REST_Q[side]);
}
export const euler = ([p, y, r]: Triple) => new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), y * RAD)
  .multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), p * RAD)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), r * RAD));

interface Joint { node: Object3D; parent: Joint | null; restP: Vector3; restQ: Quaternion; p: Vector3; d: Quaternion }

/** Furthest the eyes turn sideways, in degrees. */
const EYE_TURN = 5;

export class Rig {
  readonly joints = new Map<string, Joint>();
  private lengths: Record<string, number> = {};

  constructor(root: Object3D) {
    root.updateWorldMatrix(true, true);
    const inv = new Matrix4().copy(root.matrixWorld).invert(), m = new Matrix4(), s = new Vector3();
    root.traverse((node) => {
      if (!RIG_BONES.has(node.name)) return;
      const restP = new Vector3(), restQ = new Quaternion(); m.multiplyMatrices(inv, node.matrixWorld).decompose(restP, restQ, s);
      const parent = node.parent ? this.joints.get(node.parent.name) ?? null : null;
      this.joints.set(node.name, { node, parent, restP, restQ, p: restP.clone(), d: new Quaternion() });
    });
    for (const [a, b] of [["upperArm", "foreArm"], ["foreArm", "hand"], ["thigh", "shin"], ["shin", "foot"]]) for (const t of ["R", "L"]) this.lengths[a + t] = this.j(a + t).restP.distanceTo(this.j(b + t).restP);
  }
  j(name: string): Joint { const x = this.joints.get(name); if (!x) throw new Error(`Avatar bone missing: ${name}`); return x; }
  /** Current joint position in avatar space. */
  position(name: string) { return this.j(name).p; }
  rotation(name: string) { return this.j(name).d; }
  /** Where a rest-space point rigidly attached to a joint is now. */
  point(name: string, rest: Vector3) { const x = this.j(name); return rest.clone().sub(x.restP).applyQuaternion(x.d).add(x.p); }

  private place(name: string, d: Quaternion) {
    const x = this.j(name), q = x.parent;
    if (q) x.p.copy(x.restP).sub(q.restP).applyQuaternion(q.d).add(q.p);
    x.d.copy(d); this.write(x);
  }
  private write(x: Joint) {
    const q = x.parent, world = x.d.clone().multiply(x.restQ);
    if (q) x.node.quaternion.copy(q.d.clone().multiply(q.restQ).invert().multiply(world)); else x.node.quaternion.copy(world);
  }

  apply(pose: Pose) {
    const hips = this.j("hips"), root = this.j("root"); root.d.identity(); root.p.copy(root.restP);
    const pelvis = euler(pose.pelvis), spine = pelvis.clone().multiply(euler(pose.spine)), chest = spine.clone().multiply(euler(pose.chest));
    this.place("hips", pelvis); hips.p.add(new Vector3(...pose.hips));
    hips.node.position.copy(hips.p).sub(root.p).applyQuaternion(root.restQ.clone().invert());
    this.place("spine", spine); this.place("chest", chest);
    // The head stays level with the world, whatever the spine does.
    const neck = chest.clone().slerp(euler(pose.neck), 0.6); this.place("neck", neck);
    const head = euler([pose.head[0] + pose.neck[0], pose.head[1] + pose.neck[1], pose.head[2] + pose.neck[2]]); this.place("head", head);

    this.arm("R", pose.handR, chest, pose.shoulderR); this.arm("L", pose.handL, chest, pose.shoulderL);
    this.leg("R", pelvis, pose.feet); this.leg("L", pelvis, pose.feet); this.face(pose.face, head);
  }

  private limb(upper: string, lower: string, root: Vector3, mid: Vector3, end: Vector3, pole: Vector3, restPole: Vector3) {
    const u = this.j(upper), l = this.j(lower), e = lower.startsWith("foreArm") ? this.j("hand" + lower.slice(-1)) : this.j("foot" + lower.slice(-1));
    const du = aim(new Vector3().subVectors(mid, root), pole).multiply(aim(new Vector3().subVectors(l.restP, u.restP), restPole).invert());
    const dl = aim(new Vector3().subVectors(end, mid), pole).multiply(aim(new Vector3().subVectors(e.restP, l.restP), restPole).invert());
    return [du, dl] as const;
  }

  private arm(s: Side, h: HandTarget, chest: Quaternion, shoulder: Triple) {
    this.place("clavicle" + s, chest.clone().multiply(euler(shoulder)));
    const up = this.j("upperArm" + s), clav = this.j("clavicle" + s), start = up.restP.clone().sub(clav.restP).applyQuaternion(clav.d).add(clav.p);
    const wrist = h.position.clone(), elbow = solveTwoBone(start, wrist, h.pole, this.lengths["upperArm" + s], this.lengths["foreArm" + s]);
    const [du, dl] = this.limb("upperArm" + s, "foreArm" + s, start, elbow, wrist, h.pole, new Vector3(0, -0.35, -1));
    this.place("upperArm" + s, du);
    // Share the wrist twist with the forearm so the sleeve does not candy-wrap.
    const axis = new Vector3().subVectors(wrist, elbow).normalize(), rel = h.rotation.clone().multiply(dl.clone().invert());
    if (rel.w < 0) rel.set(-rel.x, -rel.y, -rel.z, -rel.w);
    this.place("foreArm" + s, new Quaternion().slerp(twistAbout(rel, axis), 0.6).multiply(dl));
    this.place("hand" + s, h.rotation); this.fingers(s, h);
  }

  private fingers(s: Side, h: HandTarget) {
    const { F, P, T } = REST_HAND[s], flip = s === "R" ? 1 : -1;
    // Bending the fingers towards the palm turns F into P: axis F x P.
    const bend = new Vector3().crossVectors(F, P), fan = new Vector3().crossVectors(F, T);
    FINGERS.forEach((name, i) => {
      const local = new Quaternion().setFromAxisAngle(fan, (1.5 - i) * h.shape.spread * RAD * 0.5);
      for (let k = 0; k < 3; k++) { local.multiply(new Quaternion().setFromAxisAngle(bend, h.shape.flex[i][k] * RAD)); this.place(`${name}${k + 1}${s}`, h.rotation.clone().multiply(local)); }
    });
    void flip;
    for (let k = 0; k < 3; k++) {
      const a = this.j(`thumb${k + 1}${s}`), next = k < 2 ? this.j(`thumb${k + 2}${s}`).restP : a.restP.clone().multiplyScalar(2).sub(this.j(`thumb${k}${s}`).restP);
      const from = new Vector3().subVectors(next, a.restP).normalize(), [f, p, t] = h.shape.thumb[k];
      const to = new Vector3().addScaledVector(F, f).addScaledVector(P, p).addScaledVector(T, t).normalize();
      this.place(`thumb${k + 1}${s}`, h.rotation.clone().multiply(new Quaternion().setFromUnitVectors(from, to)));
    }
  }

  /** Feet never leave the floor; the legs solve to them. */
  private leg(s: Side, pelvis: Quaternion, feet?: Pose["feet"]) {
    const th = this.j("thigh" + s), hips = this.j("hips"), foot = this.j("foot" + s);
    const start = th.restP.clone().sub(hips.restP).applyQuaternion(pelvis).add(hips.p), ankle = foot.restP.clone(), pole = new Vector3(s === "R" ? -0.12 : 0.12, 0.1, 1);
    if (feet) ankle.add(new Vector3(s === "R" ? -feet.out : feet.out, -feet.down, feet.forward));
    const knee = solveTwoBone(start, ankle, pole, this.lengths["thigh" + s], this.lengths["shin" + s]);
    const [du, dl] = this.limb("thigh" + s, "shin" + s, start, knee, ankle, pole, pole);
    this.place("thigh" + s, du); this.place("shin" + s, dl); this.place("foot" + s, new Quaternion());
  }

  private face(f: Face, head: Quaternion) {
    // The eyeballs are large, so a small turn moves the iris a long way: ease into a limit before one eye goes all white.
    const yaw = EYE_TURN * Math.tanh(f.yaw / EYE_TURN);
    for (const s of ["R", "L"] as const) {
      const flip = s === "R" ? -1 : 1;
      this.place("eye" + s, head.clone().multiply(euler([f.pitch, yaw, 0])));
      this.place("lid" + s, head.clone().multiply(euler([f.squint * 5 + f.blink * 23, 0, flip * f.squint * 2])));
      const b = this.j("brow" + s); this.place("brow" + s, head.clone().multiply(euler([0, 0, flip * f.brow * 9])));
      void b;
    }
  }
}

const RIG_BONES = new Set<string>(["root", "hips", "spine", "chest", "neck", "head"]);
for (const s of ["R", "L"]) {
  for (const b of ["eye", "lid", "brow", "clavicle", "upperArm", "foreArm", "hand", "thigh", "shin", "foot"]) RIG_BONES.add(b + s);
  for (const f of [...FINGERS, "thumb"]) for (let i = 1; i <= 3; i++) RIG_BONES.add(`${f}${i}${s}`);
}
