/** Teenage Russell: loads head and body, joins them, and poses him. Poses are written in the space of the model, so nothing depends on how a bone was rolled in Blender. */
import { Bone, Group, Matrix4, Mesh, Quaternion, SkinnedMesh, Vector3, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { TeenLook } from "@/styles3d/teen";

export type V = [number, number, number];
/** Where a hand is, which way its fingers point and which way its thumb points. */
export interface HandPose { at: V; fingers: V; thumb: V; elbow: V; curl?: number; thumbCurl?: number }
export interface FootPose { at: V; toes: number; lift?: number; knee?: V }
export interface Pose {
  hips?: V; turn?: V; spine?: V; chest?: V; neck?: V; head?: V;
  left: HandPose; right: HandPose; feet: { left: FootPose; right: FootPose };
  /** The sword is in his right hand, or home in the scabbard. */
  drawn: boolean;
  /** Where the scabbard's mouth sits from his hips, where its tip points, and where the blade's edge faces. `free` measures in the world instead of turning with him. */
  sheath?: { at: V; along: V; edge: V; free?: boolean };
  /** Hands that hold the sword at his hip: the right on the hilt, the left this far down the scabbard. */
  hilt?: boolean; mouth?: number;
}

const D = Math.PI / 180, vec = (v: V) => new Vector3(...v), turnOf = (v: V = [0, 0, 0]) => { const q = new Quaternion(); return q.setFromAxisAngle(new Vector3(0, 1, 0), v[1] * D).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), v[0] * D)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), v[2] * D)); };
const FINGERS = ["index", "middle", "ring", "little", "thumb"] as const;
/** How far the fist sits below the guard. */
const GRIP = 0.42;

interface Joint { bone: Bone; rest: Vector3; turn: Quaternion; parent: string | null; q: Quaternion; at: Vector3 }

/** Where the cords leave the scabbard. */
const TIE = new Vector3(-0.15, 0.74, 0.1);

export class Teen {
  readonly group = new Group(); readonly look = new TeenLook(); readonly sword = new Group(); readonly sheath = new Group(); readonly faces: Mesh[] = [];
  private joints = new Map<string, Joint>(); private order: string[] = []; private lag = new Map<string, Vector3>();

  static async load(base = "/models", fresh = "") {
    const get = (n: string) => new GLTFLoader().loadAsync(`${base}/${n}.glb${fresh}`), [head, body] = await Promise.all([get("teen-head"), get("teen-body")]), t = new Teen(); t.join(head.scene, body.scene); return t;
  }

  private join(head: Object3D, body: Object3D) {
    this.group.add(body); body.updateMatrixWorld(true); const isBone = (o: Object3D | null): o is Bone => !!(o as Bone)?.isBone;
    body.traverse((o) => { if (isBone(o)) { const p = new Vector3(), q = new Quaternion(); o.matrixWorld.decompose(p, q, new Vector3()); this.joints.set(o.name, { bone: o, rest: p, turn: q, parent: isBone(o.parent) ? o.parent.name : null, q: new Quaternion(), at: p.clone() }); this.order.push(o.name); } });
    const loose: Object3D[] = []; body.traverse((o) => { if ((o as Mesh).isMesh && !(o as SkinnedMesh).isSkinnedMesh) loose.push(o); }); for (const o of loose) (o.name.startsWith("Sheath") ? this.sheath : this.sword).add(o); this.group.add(this.sword, this.sheath);
    const j = this.joints.get("head")!, hold = new Group(); hold.matrix.copy(new Matrix4().compose(j.rest, j.turn, new Vector3(1, 1, 1)).invert()); hold.matrix.multiply(new Matrix4().makeTranslation(0, -0.13, 0.02)); hold.matrixAutoUpdate = false; hold.add(head); j.bone.add(hold); head.traverse((o) => { if ((o as Mesh).morphTargetInfluences) this.faces.push(o as Mesh); }); this.look.dress(this.group);
  }

  private j(n: string) { const j = this.joints.get(n); if (!j) throw new Error(`No bone called ${n}`); return j; }
  /** Place a bone after its parent, turned by `q` in model space. */
  private set(n: string, q: Quaternion, at?: Vector3) {
    const j = this.j(n), p = j.parent ? this.j(j.parent) : null; j.q.copy(q); j.at.copy(at ?? (p ? j.rest.clone().sub(p.rest).applyQuaternion(p.q).add(p.at) : j.rest));
    const world = q.clone().multiply(j.turn), pw = p ? p.q.clone().multiply(p.turn) : new Quaternion(), back = pw.clone().invert(); j.bone.quaternion.copy(back.clone().multiply(world)); j.bone.position.copy(p ? j.at.clone().sub(p.at).applyQuaternion(back) : j.at);
  }
  private aim(n: string, child: string, way: Vector3, hint?: Quaternion) { const j = this.j(n), q0 = hint ?? (j.parent ? this.j(j.parent).q : new Quaternion()), d = this.j(child).rest.clone().sub(j.rest).applyQuaternion(q0).normalize(); this.set(n, new Quaternion().setFromUnitVectors(d, way.clone().normalize()).multiply(q0)); }
  /** Two bones reaching for a point, bending towards `pole`. */
  private reach(a: string, b: string, c: string, to: Vector3, pole: Vector3) {
    const A = this.j(a), B = this.j(b), C = this.j(c), p = A.parent ? this.j(A.parent) : null, from = p ? A.rest.clone().sub(p.rest).applyQuaternion(p.q).add(p.at) : A.rest.clone(), l1 = A.rest.distanceTo(B.rest), l2 = B.rest.distanceTo(C.rest), line = to.clone().sub(from), d = Math.min(line.length(), (l1 + l2) * 0.999); line.normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), side = pole.clone().sub(line.clone().multiplyScalar(pole.dot(line))).normalize(), knee = from.clone().addScaledVector(line, l1 * cos).addScaledVector(side, l1 * Math.sqrt(Math.max(0, 1 - cos * cos))), end = from.clone().addScaledVector(line, d); this.aim(a, b, knee.clone().sub(from)); this.aim(b, c, end.sub(knee));
  }

  private frame(x: Vector3, y: Vector3) { const a = x.clone().normalize(), b = y.clone().addScaledVector(a, -y.dot(a)).normalize(); return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(a, b, a.clone().cross(b))); }
  private hand(s: "L" | "R", h: HandPose) {
    this.reach(`upperarm${s}`, `forearm${s}`, `hand${s}`, vec(h.at), vec(h.elbow)); const w = this.j(`hand${s}`).rest, mid = this.j(`middle1${s}`).rest.clone().sub(w), wide = this.j(`index1${s}`).rest.clone().sub(this.j(`little1${s}`).rest), q = this.frame(vec(h.fingers), vec(h.thumb)).multiply(this.frame(mid, wide).invert());
    // The forearm takes half of the hand's twist, so the wrist doesn't wring.
    const f = this.j(`forearm${s}`), dir = w.clone().sub(f.rest).applyQuaternion(f.q).normalize(), rel = q.clone().multiply(f.q.clone().invert()), tw = new Quaternion(dir.x * new Vector3(rel.x, rel.y, rel.z).dot(dir), dir.y * new Vector3(rel.x, rel.y, rel.z).dot(dir), dir.z * new Vector3(rel.x, rel.y, rel.z).dot(dir), rel.w).normalize(); this.set(`forearm${s}`, new Quaternion().slerp(tw, 0.45).multiply(f.q)); this.set(`hand${s}`, q);
    const curl = h.curl ?? 0.25, across = vec(h.thumb).addScaledVector(vec(h.fingers).normalize(), -vec(h.thumb).dot(vec(h.fingers).normalize())).normalize(), sign = s === "L" ? -1 : 1;
    FINGERS.forEach((n, i) => { let bend = 0; const thumb = n === "thumb"; for (let k = 1; k <= 3; k++) { const c = thumb ? (h.thumbCurl ?? curl) * [18, 38, 44][k - 1] : curl * [84, 100, 62][k - 1] * (1 + i * 0.03) + (curl < 0.5 ? i * 3 : 0); bend += c; const ax = thumb ? vec(h.fingers).normalize().multiplyScalar(-1).addScaledVector(across, 0.35).normalize() : across; this.set(`${n}${k}${s}`, new Quaternion().setFromAxisAngle(ax, sign * bend * D).multiply(q)); } });
  }
  private foot(s: "L" | "R", f: FootPose) { this.reach(`thigh${s}`, `shin${s}`, `foot${s}`, vec(f.at), vec(f.knee ?? [s === "L" ? 0.25 : -0.25, 0, 1])); const rest = s === "L" ? 11 : -11, q = turnOf([f.lift ?? 0, f.toes - rest, 0]); this.set(`foot${s}`, q); this.set(`toe${s}`, turnOf([0, f.toes - rest, 0])); }

  /** Cloth: each hanging bone leans between the way it was sewn and straight down, and follows late. */
  private hang(n: string, child: string | null, stiff: number, wind: Vector3, dt: number) {
    const j = this.j(n), p = this.j(j.parent!), rest = child ? this.j(child).rest.clone().sub(j.rest) : j.rest.clone().sub(p.rest), sewn = rest.normalize().applyQuaternion(p.q), want = sewn.clone().lerp(new Vector3(0, -1, 0), 1 - stiff).add(wind).normalize(), now = this.lag.get(n) ?? want.clone(); now.lerp(want, dt <= 0 ? 1 : 1 - Math.exp(-dt * 9)).normalize(); this.lag.set(n, now); this.set(n, new Quaternion().setFromUnitVectors(sewn, now).multiply(p.q));
  }

  /** A hand closed round the sword at his hip, `along` its length from the guard. The handle crosses the palm. */
  private onto(h: HandPose, thumb: Vector3, along: number, side: 1 | -1): HandPose { const f = vec(h.fingers), y = new Vector3(0, 1, 0).applyQuaternion(this.sheath.quaternion); f.addScaledVector(thumb, -f.dot(thumb)).normalize(); const palm = f.clone().cross(thumb).multiplyScalar(side).normalize(), at = this.sheath.position.clone().addScaledVector(y, along).addScaledVector(f, -0.50).addScaledVector(palm, -0.155); return { ...h, at: at.toArray(), fingers: f.toArray(), thumb: thumb.toArray(), curl: h.curl ?? 0.93, thumbCurl: h.thumbCurl ?? 0.9 }; }

  /** `dt` 0 settles the cloth at once, for stills. */
  pose(p: Pose, time = 0, dt = 0) {
    const breath = Math.sin(time * 1.7) * 0.5 + 0.5, hips = turnOf(p.turn); this.set("root", new Quaternion()); this.set("hips", hips, this.j("hips").rest.clone().add(vec(p.hips ?? [0, 0, 0])));
    const spine = hips.clone().multiply(turnOf(p.spine)), chest = spine.clone().multiply(turnOf(p.chest)).multiply(turnOf([-breath * 1.1, 0, 0])), neck = chest.clone().multiply(turnOf(p.neck)); this.set("spine", spine); this.set("chest", chest); this.set("neck", neck); this.set("head", neck.clone().multiply(turnOf(p.head)));
    const sh = p.sheath ?? { at: [0.86, 1.15, 0.49], along: [0.34, -0.86, -0.38], edge: [0.2, 0.4, 1] }, y = vec(sh.along).normalize(), x = y.clone().cross(vec(sh.edge)).normalize(), carry = sh.free ? new Quaternion() : hips; this.sheath.quaternion.copy(carry).multiply(new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, x.clone().cross(y)))); this.sheath.position.copy(vec(sh.at).applyQuaternion(carry).add(this.j("hips").at));
    const tip = new Vector3(0, 1, 0).applyQuaternion(this.sheath.quaternion), right = p.hilt ? this.onto(p.right, tip, -GRIP, 1) : p.right, left = p.mouth !== undefined ? this.onto(p.left, tip.clone().negate(), p.mouth, -1) : p.left;
    for (const s of ["L", "R"] as const) { this.set(`clavicle${s}`, chest.clone().multiply(turnOf([0, 0, (s === "L" ? 1 : -1) * breath * 1.2]))); this.hand(s, s === "L" ? left : right); this.foot(s, s === "L" ? p.feet.left : p.feet.right); }
    const gust = (k: number) => new Vector3(Math.sin(time * 1.3 + k) * 0.05 + Math.sin(time * 2.9 + k * 2) * 0.02 + 0.02, 0, Math.cos(time * 1.1 + k * 1.7) * 0.05);
    for (const s of ["L", "R"] as const) {
      this.hang(`hem${s}`, null, 0.45, gust(s === "L" ? 0 : 2).multiplyScalar(0.5), dt); for (const i of [1, 2]) { this.hang(`sleeve${i}a${s}`, `sleeve${i}b${s}`, 0.62, gust(i + (s === "L" ? 0 : 3)), dt); this.hang(`sleeve${i}b${s}`, null, 0.7, gust(i + 0.6 + (s === "L" ? 0 : 3)).multiplyScalar(1.6), dt); }
      for (let c = 0; c < 4; c++) for (const k of ["a", "b", "c"]) this.hang(`coat${c}${k}${s}`, k === "a" ? `coat${c}b${s}` : k === "b" ? `coat${c}c${s}` : null, 0.7, gust(c * 0.8 + (s === "L" ? 0 : 4) + (k === "c" ? 0.7 : 0)).multiplyScalar(k === "a" ? 0.4 : 1), dt);
    }
    // The scabbard's cords hang straight down however it is held.
    const hang = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(0, -1, 0).applyQuaternion(this.sheath.quaternion.clone().invert())); for (const o of this.sheath.children) if (o.name.startsWith("SheathTassel")) { o.quaternion.copy(hang); o.position.copy(TIE).sub(TIE.clone().applyQuaternion(hang)); }
    if (!p.drawn) { this.sword.quaternion.copy(this.sheath.quaternion); this.sword.position.copy(this.sheath.position); }
    else {
      // The blade leaves the fist on the thumb's side; the handle lies across the palm.
      const h = this.j("handR"), f = vec(p.right.fingers).normalize(), up = vec(p.right.thumb).addScaledVector(f, -vec(p.right.thumb).dot(f)).normalize(), blade = up.clone().addScaledVector(f, 0.16).normalize(), palm = f.clone().cross(up).normalize(), xs = f.clone().addScaledVector(blade, -f.dot(blade)).normalize().multiplyScalar(-1); this.sword.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(xs, blade, xs.clone().cross(blade))); this.sword.position.copy(h.at).addScaledVector(f, 0.50).addScaledVector(palm, 0.155).addScaledVector(blade, GRIP);
    }
    this.group.updateMatrixWorld(true);
  }
  express(name: string, amount: number) { for (const m of this.faces) { const i = m.morphTargetDictionary?.[name]; if (i !== undefined && m.morphTargetInfluences) m.morphTargetInfluences[i] = amount; } }
  dispose() { this.look.dispose(); this.group.traverse((o) => { (o as Mesh).geometry?.dispose(); }); }
}
