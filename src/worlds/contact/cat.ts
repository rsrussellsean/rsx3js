/** The café's tuxedo cat: its body, bent into whatever pose `roam.ts` has it in. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial, SphereGeometry, Vector3, type Material } from "three";
import { ease, mix } from "@/components/avatar/cloth";
import { HEAD, NECK, PLUMP } from "./catPoses";
import type { At } from "./kit";
import { Roamer } from "./roam";

const TAU = Math.PI * 2, RAD = Math.PI / 180;
/** Height of the scruff above the feet when it hangs, in metres. */
export const GRIP = 0.72;
// ---- The model
const FUR = new Color("#403d3c"), MILK = new Color("#f3e8d6"), PINK = "#e59a92";
/** Marked as a sprite, so the pixel style keeps these exact colours. */
const flat = (m: MeshStandardMaterial) => { m.userData.kind = "sprite"; return m; };
const coat = () => flat(new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: DoubleSide }));
/** A soft tube along a curve, painted once and bent anew for every drawing. `white(v, down)` says where the fur is white; `down` runs from -1 on top to 1 underneath. */
class Limb {
  readonly mesh: Mesh; private spots: BufferAttribute;
  constructor(private rows: number, private cols: number, private wide: (v: number) => number, white: (v: number, down: number) => boolean) {
    const g = new BufferGeometry(), n = rows * cols, tint = new Float32Array(n * 3), index: number[] = []; this.spots = new BufferAttribute(new Float32Array(n * 3), 3);
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { (white(j / (rows - 1), -Math.sin((i / cols) * TAU)) ? MILK : FUR).toArray(tint, (j * cols + i) * 3); if (j < rows - 1) { const a = j * cols + i, b = j * cols + ((i + 1) % cols); index.push(a, b, a + cols, b, b + cols, a + cols); } }
    g.setAttribute("position", this.spots); g.setAttribute("color", new BufferAttribute(tint, 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(index);
    this.mesh = new Mesh(g, coat()); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
  }
  bend(points: Vector3[]) {
    const line = new CatmullRomCurve3(points, false, "centripetal"), side = new Vector3(1, 0, 0), up = new Vector3(), p = new Vector3(), d = new Vector3(), q = new Vector3();
    for (let j = 0; j < this.rows; j++) {
      const v = j / (this.rows - 1), r = this.wide(v); line.getPoint(v, p); line.getTangent(v, d); q.set(d.z, 0, -d.x); if (q.length() > 0.15) side.copy(q); side.addScaledVector(d, -side.dot(d)).normalize(); up.crossVectors(d, side);
      for (let i = 0; i < this.cols; i++) { const a = (i / this.cols) * TAU; q.copy(p).addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r); this.spots.setXYZ(j * this.cols + i, q.x, q.y, q.z); }
    }
    this.spots.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
const between = (stops: number[]) => (v: number) => { const f = v * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), k = f - i; return mix(stops[i], stops[i + 1], k * k * (3 - 2 * k)); };

export class Cat {
  readonly group = new Group(); readonly brain = new Roamer(); private at = 0;
  private inner = new Group(); private head = new Group(); private open = new Group(); private shut = new Group(); private ears: Group[] = []; private paws: Mesh[];
  private body = new Limb(34, 28, between([0.004, 0.1, 0.13, 0.132, 0.126, 0.118, 0.108, 0.09, 0.06]), (v, down) => v > 0.12 && down > mix(0.62, 0.15, ease(v, 0.5, 0.9)));
  private tail = new Limb(20, 10, between([0.042, 0.04, 0.041, 0.043, 0.012]), () => false);
  private legs = [0, 1, 2, 3].map((i) => new Limb(14, 12, between(i < 2 ? [0.054, 0.05, 0.044, 0.042] : [0.085, 0.076, 0.048, 0.042]), (v) => v > (i < 2 ? 0.74 : 0.8)));
  constructor() {
    const plain = (color: string) => flat(new MeshStandardMaterial({ color, roughness: 1 })), put = (to: Group, g: BufferGeometry, m: Material, at: At, size: At = [1, 1, 1], turn: At = [0, 0, 0]) => { const o = new Mesh(g, m); o.position.set(...at); o.scale.set(...size); o.rotation.set(...turn); o.castShadow = true; to.add(o); return o; };
    // The head: a wide, soft block. White from the cheeks down, with a blaze running up between the eyes
    const skull = new SphereGeometry(1, 72, 56), pos = skull.attributes.position, tint = new Float32Array(pos.count * 3), q = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      q.fromBufferAttribute(pos, i); const k = (Math.abs(q.x) ** 3.6 + Math.abs(q.y) ** 3.6 + Math.abs(q.z) ** 3.6) ** (-1 / 3.6); q.multiplyScalar(k).multiply(new Vector3(0.158, 0.12, 0.112)); pos.setXYZ(i, q.x, q.y, q.z);
      (q.z > 0 && (q.y < -0.038 || Math.abs(q.x) < mix(0.036, 0.008, ease(q.y, -0.03, 0.095))) && q.y < 0.1 ? MILK : FUR).toArray(tint, i * 3);
    }
    skull.setAttribute("color", new BufferAttribute(tint, 3)); skull.computeVertexNormals(); put(this.head, skull, coat(), [0, 0, 0]);
    const fur = plain("#403d3c"), pink = plain(PINK), ink = plain("#0b0a0e"), shine = plain("#fffaf0"), block = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
    for (const s of [-1, 1]) {
      const ear = new Group(); ear.position.set(s * 0.104, 0.085, 0); this.head.add(ear); this.ears.push(ear);
      put(ear, new ConeGeometry(0.062, 0.13, 18), fur, [0, 0.065, 0], [1, 1, 0.55], [0, 0, -s * 0.16]); put(ear, new ConeGeometry(0.036, 0.082, 14), pink, [-s * 0.001, 0.057, 0.022], [1, 1, 0.4], [0, 0, -s * 0.16]);
      // Plain dark eyes with one glint each
      put(this.open, block(0.043, 0.054, 0.014), ink, [s * 0.075, 0.002, 0.112]); put(this.open, block(0.017, 0.018, 0.006), shine, [s * 0.066, 0.018, 0.121]);
      put(this.shut, block(0.05, 0.013, 0.012), ink, [s * 0.075, -0.012, 0.113]);
      for (const y of [-0.018, -0.056]) put(this.head, block(0.045, 0.012, 0.012), ink, [s * 0.172, y, 0.03]).userData.unlined = true;
    }
    put(this.head, block(0.036, 0.018, 0.012), pink, [0, -0.034, 0.114]); put(this.head, block(0.012, 0.02, 0.01), ink, [0, -0.056, 0.113]);
    this.head.add(this.open, this.shut); this.head.scale.setScalar(HEAD);
    this.paws = [0, 1, 2, 3].map(() => put(this.inner, new SphereGeometry(0.054, 14, 10), plain("#f3e8d6"), [0, 0, 0], [0.95, 0.72, 1.25]));
    this.inner.add(this.body.mesh, this.tail.mesh, ...this.legs.map((l) => l.mesh), this.head); this.group.add(this.inner);
  }
  /** Let it live until world time `t`. After a stall or a hidden tab it carries on where it was, so nobody misses its waking up; `leap` lives through the gap instead, two minutes at most, for pictures of a set moment. */
  live(t: number, leap = false) { this.at = Math.max(this.at, t - (leap ? 120 : 0.5)); while (t - this.at > 1e-4) { const dt = Math.min(0.1, t - this.at); this.brain.step(dt); this.at += dt; } }
  /** Let time pass without it noticing, for visitors who want no movement. */
  rest(t: number) { this.at = t; }
  /** The top of its fur in the café, from the crown of its head (0) to its back (1). */
  top(along: number) {
    this.group.updateWorldMatrix(true, true); const at = (m: Vector3, up: number) => { const p = this.inner.localToWorld(m.clone()); p.y += up; return p; };
    return at(this.head.position, 0.16).lerp(at(this.back, 0.12), along);
  }
  private back = new Vector3();
  update(t: number) {
    const { x, y, z, turn, lean, pose: p } = this.brain, v = (a: At, add: At = [0, 0, 0]) => new Vector3((a[0] + add[0]) * PLUMP[0], (a[1] + add[1]) * PLUMP[1], (a[2] + add[2]) * PLUMP[2]), hip = v(p.hip), mid = v(p.mid), chest = v(p.chest), head = v(p.head); head.y = Math.max(head.y + NECK, 0.18); head.z += 0.015;
    this.back.copy(mid).lerp(hip, 0.35); this.group.position.set(x, y, z); this.group.rotation.y = turn;
    // Carried, it swings from the scruff of its neck.
    this.inner.rotation.z = p.more[1] * RAD + lean; this.inner.position.set(Math.sin(lean) * GRIP, p.more[2] + (1 - Math.cos(lean)) * GRIP, 0);
    const back = hip.clone().sub(mid).setLength(0.09).add(hip); this.body.bend([back, hip, mid, chest, chest.clone().lerp(head, 0.62)]);
    this.tail.bend([hip.clone().lerp(back, 0.7).add(new Vector3(0, 0.03, 0)), v(p.tail1, p.hip), v(p.tail2, p.hip), v(p.tail3, p.hip)]);
    ([["fl", 1], ["fr", -1], ["bl", 1], ["br", -1]] as const).forEach(([n, s], i) => {
      const front = i < 2, hangs = front ? Math.max(0, Math.min(1, (p.chest[1] - p.hip[1] - 0.25) / 0.19)) : 0, top = front ? chest.clone().add(new Vector3(s * (0.055 + 0.03 * hangs), -0.03 - 0.02 * hangs, 0.01 + 0.075 * hangs)) : hip.clone().add(new Vector3(s * 0.06, -0.03, 0.01)), foot = v(p[n], [0, 0.05, 0]), knee = top.clone().lerp(foot, 0.5).add(new Vector3(s * 0.008, 0, front ? -0.018 : 0.035));
      this.legs[i].bend([top, knee, foot]); this.paws[i].position.copy(foot).add(new Vector3(0, 0, 0.018));
    });
    this.head.position.copy(head); this.head.rotation.set(p.look[0] * RAD, p.look[1] * RAD, p.look[2] * RAD, "YXZ");
    const closed = p.more[0] > 0.5 || t % 3.9 > 3.75; this.open.visible = !closed; this.shut.visible = closed; this.open.scale.y = p.more[0] > 0.2 ? 0.5 : 1; // heavy eyes
    this.ears.forEach((e, i) => { const c = (t + i * 3.1) % 7.3, flick = c < 0.4 ? Math.sin((c / 0.4) * Math.PI * 2) : 0; e.rotation.z = (i ? -1 : 1) * 0.35 * flick; });
  }
}
