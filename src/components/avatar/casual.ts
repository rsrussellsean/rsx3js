/** ROUGH, for the look test: the painter's apron and shirt, and the café's hoodie, glasses and headphones. */
import { CatmullRomCurve3, CapsuleGeometry, CylinderGeometry, Group, Mesh, TorusGeometry, TubeGeometry, Vector3, type BufferGeometry, type MeshStandardMaterial } from "three";
import { band, ease, fabric, mix, print, Sheet } from "./cloth";
import { trunk } from "./outfits";
import type { Rig } from "./rig";

const TAU = Math.PI * 2;
/** A group whose children are placed in the rest pose and follow one joint. */
function follow(g: Group, rig: Rig, joint: string) { g.position.copy(rig.point(joint, new Vector3())); g.quaternion.copy(rig.rotation(joint)); }

export class Painter {
  static readonly hides = /^(Jacket|Shirt|TeeNeck|Collar|Cuff[LR]|Hem|Zip)$/;
  readonly group = new Group();
  private body: Sheet; private arms: Sheet[]; private rolls: Sheet[]; private neck: Sheet; private apron: Sheet; private straps: Sheet[]; private tie: Sheet; private pocket: Sheet;
  constructor() {
    const linen = fabric("#efe3cb"), fold = fabric("#d9c7a4"), leather = fabric("#7a4526"), cloth = fabric("#ffffff", print(512, 512, (g, w, h) => {
      g.fillStyle = "#2f5b9c"; g.fillRect(0, 0, w, h); const dabs = ["#f2b63c", "#e2543a", "#f7ead0", "#3f9a72", "#0088ff", "#f2b63c"];
      for (let i = 0; i < 46; i++) { const r = (k: number) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return x - Math.floor(x); }; g.fillStyle = dabs[i % 6]; g.save(); g.translate(r(1) * w, (0.35 + 0.65 * r(2)) * h); g.rotate(r(3) * 3); g.beginPath(); g.ellipse(0, 0, 5 + r(4) * 22, 4 + r(5) * 9, 0, 0, TAU); g.fill(); g.restore(); }
    }));
    this.body = new Sheet(49, 16, linen, true); this.arms = [0, 1].map(() => new Sheet(25, 14, linen, true)); this.rolls = [0, 1].map(() => new Sheet(25, 6, fold, true)); this.neck = new Sheet(5, 40, fold); this.apron = new Sheet(33, 26, cloth); this.straps = [0, 1].map(() => new Sheet(5, 18, leather)); this.tie = new Sheet(5, 49, leather); this.pocket = new Sheet(13, 8, fabric("#264a80"));
    for (const s of [this.body, ...this.arms, ...this.rolls, this.neck, this.apron, ...this.straps, this.tie, this.pocket]) { s.mesh.castShadow = s.mesh.receiveShadow = true; this.group.add(s.mesh); }
  }
  update(rig: Rig, sway: number) {
    const { surface, facing } = trunk(rig), q = new Vector3();
    for (let j = 0; j < 16; j++) for (let i = 0; i < 49; i++) this.body.set(i, j, surface(mix(0.74, 1.3, j / 15), (i / 48) * TAU, j ? 0.022 : 0.03)); this.body.done();
    band(this.neck, Array.from({ length: 40 }, (_, i) => { const th = (i / 39) * TAU; return { p: surface(1.285 - 0.05 * Math.max(0, Math.cos(th)), th, 0.03), n: facing(1.25, th) }; }), 0.055, 0.012);
    /** The apron: a bib that widens below the belt and hangs free of the legs. */
    const front = (u: number, y: number) => { const low = ease(y, 0.8, 0.36), half = y > 0.86 ? mix(0.62, 0.95, ease(y, 1.16, 0.86)) : mix(0.95, 1.25, low), p = surface(Math.max(y, 0.78), u * half, 0.036 + 0.05 * low); if (y < 0.78) { p.y -= 0.78 - y; p.z += 0.03 * low + 0.012 * Math.sin(u * 9) * low; p.x += (sway + 0.012 * Math.sin(u * 5)) * low + u * 0.03 * low; } return p; };
    for (let j = 0; j < 26; j++) for (let i = 0; i < 33; i++) this.apron.set(i, j, front((i / 32) * 2 - 1, mix(1.15, 0.36, j / 25))); this.apron.done();
    for (let j = 0; j < 8; j++) for (let i = 0; i < 13; i++) this.pocket.set(i, j, q.copy(front(((i / 12) * 2 - 1) * 0.42, mix(0.72, 0.56, j / 7))).add(new Vector3(0, 0, 0.01)).clone()); this.pocket.done();
    this.straps.forEach((s, k) => { const side = k ? 1 : -1; band(s, Array.from({ length: 18 }, (_, i) => { const v = i / 17, th = side * mix(0.56, 2.75, v), y = 1.14 + 0.13 * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.62); return { p: surface(y, th, 0.04), n: facing(y, th) }; }), 0.036, 0.008); });
    band(this.tie, Array.from({ length: 49 }, (_, i) => { const th = (i / 48) * TAU; return { p: surface(0.87, th, 0.044), n: facing(0.87, th) }; }), 0.034, 0.008);
    (["R", "L"] as const).forEach((side, k) => {
      const s = side === "R" ? -1 : 1, S = rig.position("upperArm" + side).clone(), E = rig.position("foreArm" + side).clone(), W = rig.position("hand" + side).clone(), line = new CatmullRomCurve3([surface(1.17, s * 1.45, -0.06), S, E, E.clone().lerp(W, 0.62)], false, "centripetal");
      const tube = (sheet: Sheet, from: number, to: number, r: (t: number) => number) => { for (let j = 0; j < sheet.rows; j++) { const t = mix(from, to, j / (sheet.rows - 1)), c = line.getPointAt(t), d = line.getTangentAt(t), x = new Vector3(0, 0, 1).cross(d).normalize(), y = d.clone().cross(x); for (let i = 0; i < sheet.cols; i++) { const f = (i / (sheet.cols - 1)) * TAU, w = r(j / (sheet.rows - 1)) * (1 + 0.035 * Math.sin(f * 3 + t * 19)); sheet.set(i, j, q.copy(c).addScaledVector(x, Math.cos(f) * w).addScaledVector(y, Math.sin(f) * w)); } } sheet.done(); };
      tube(this.arms[k], 0, 0.9, (t) => mix(0.118, 0.098, t)); tube(this.rolls[k], 0.82, 1, (t) => 0.108 + 0.012 * Math.sin(t * Math.PI));
    });
  }
}

export class Dreamer {
  static readonly hides = /^(Collar|Zip|TeeNeck)$/;
  readonly group = new Group(); private onHead = new Group(); private onChest = new Group();
  constructor() {
    const black = fabric("#1a1c28"), dark = fabric("#0c0d14"), white = fabric("#e6f2fb"), blue = fabric("#0088ff"), pad = fabric("#eceff7"); black.name = "Jacket"; black.userData.kind = "black"; dark.userData.kind = pad.userData.kind = white.userData.kind = "white"; blue.userData.kind = "accent";
    const put = (to: Group, g: BufferGeometry, m: MeshStandardMaterial, at: number[], turn = [0, 0, 0], size = [1, 1, 1]) => { const o = new Mesh(g, m); o.position.fromArray(at); o.rotation.set(turn[0], turn[1], turn[2]); o.scale.fromArray(size); o.castShadow = true; to.add(o); };
    // Hood, folded down behind the neck, and its two cords
    put(this.onChest, new TorusGeometry(0.2, 0.06, 12, 32), black, [0, 1.225, -0.06], [Math.PI / 2 - 0.22, 0, 0], [1.12, 1.05, 0.95]); put(this.onChest, new CapsuleGeometry(0.17, 0.12, 6, 16), black, [0, 1.17, -0.24], [0.2, 0, Math.PI / 2], [1, 1.1, 0.55]);
    for (const s of [-1, 1]) put(this.onChest, new CylinderGeometry(0.011, 0.011, 0.2, 6), white, [s * 0.075, 1.13, 0.215], [-0.14, 0, s * 0.05]);
    // Round glasses
    for (const s of [-1, 1]) { put(this.onHead, new TorusGeometry(0.15, 0.014, 8, 32), dark, [s * 0.172, 1.575, 0.375], [0, s * 0.2, 0], [1.03, 0.95, 1]); put(this.onHead, new CylinderGeometry(0.01, 0.01, 0.3, 6), dark, [s * 0.4, 1.61, 0.24], [Math.PI / 2, 0, s * 0.35]); } put(this.onHead, new CylinderGeometry(0.012, 0.012, 0.06, 6), dark, [0, 1.6, 0.4], [0, 0, Math.PI / 2]);
    // Headphones over the hair
    const arch = new CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return new Vector3(Math.cos(a) * 0.58, 1.66 + Math.sin(a) * 0.74, -0.06); }));
    put(this.onHead, new TubeGeometry(arch, 40, 0.042, 8), pad, [0, 0, 0]); for (const s of [-1, 1]) { put(this.onHead, new CylinderGeometry(0.17, 0.17, 0.13, 20), pad, [s * 0.56, 1.6, -0.02], [0, 0, Math.PI / 2]); put(this.onHead, new CylinderGeometry(0.1, 0.1, 0.02, 20), blue, [s * 0.635, 1.6, -0.02], [0, 0, Math.PI / 2]); }
    this.group.add(this.onHead, this.onChest);
  }
  update(rig: Rig) { follow(this.onHead, rig, "head"); follow(this.onChest, rig, "chest"); }
}
