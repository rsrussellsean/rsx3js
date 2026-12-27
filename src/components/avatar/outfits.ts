/** What he wears in each world. Each outfit hides the bomber jacket and lays its own cloth over the same joints. */
import { CatmullRomCurve3, Group, Matrix4, Vector3, type Object3D } from "three";
import { along, band, ease, fabric, mix, print, Sheet } from "./cloth";
import type { Rig } from "./rig";

export const EVERYTHING = /^(Jacket|Shirt|TeeNeck|Collar|Cuff[LR]|Hem|Zip|Pants|Laces|Shoes|Soles)$/;
/** Hide the parts of his own clothes that a costume replaces, and show the rest. */
export function undress(avatar: Object3D, hide: RegExp | null = EVERYTHING) { avatar.traverse((o) => { if (EVERYTHING.test(o.name)) o.visible = !hide?.test(o.name); }); }
export interface Air { /** Cloth lag and wind, metres. */ x: number; z: number; t: number }

const NAVY = "#23307e", DEEP = "#1a2362", GOLD = "#e9b44c", BLUE = "#4c86ee", CREAM = "#f4ecdf";
/** One curling wave: thick blue strokes edged in gold. */
function wave(g: CanvasRenderingContext2D, x: number, y: number, r: number, flip: number) {
  g.save(); g.translate(x, y); g.scale(flip, 1); g.lineCap = "round";
  for (const [k, w, c] of [[1, 0.30, GOLD], [1, 0.245, "#17205a"], [0.99, 0.17, BLUE], [0.70, 0.085, CREAM], [0.52, 0.12, BLUE]] as const) {
    g.strokeStyle = c; g.lineWidth = r * w; g.beginPath();
    for (let i = 0; i <= 46; i++) { const a = -2.75 + i * 0.112, q = r * k * (i < 20 ? 1 : 1 - (i - 20) * 0.026); g[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } g.stroke();
  }
  g.restore();
}
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number) { g.fillStyle = GOLD; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.24 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); }
/** Midnight cloth; the embroidery gathers towards the hem (bottom of the picture). */
const embroidery = (rich: number, scale = 1, ground = NAVY, line = "#2f3f98", low = DEEP) => print(1024, 1024, (g, w, h) => {
  g.fillStyle = ground; g.fillRect(0, 0, w, h); const r = 30 * scale; g.lineWidth = 2.4; g.strokeStyle = line;
  for (let y = 0, n = 0; y < h + r; y += r * 0.5, n++) for (let x = n % 2 ? r : 0; x < w + r; x += r * 2) for (const k of [1, 0.66, 0.32]) { g.beginPath(); g.arc(x, y, r * k, Math.PI, 0); g.stroke(); }
  const top = h * (1 - rich); g.fillStyle = low; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 8) g.lineTo(x, top + 60 + Math.sin((x / w) * Math.PI * 6) * 26 * scale); g.lineTo(w, h); g.fill();
  const R = 74 * scale; for (let y = h + R * 0.2, n = 0; y > top + R; y -= R * 0.92, n++) for (let x = (n % 2) * R; x <= w; x += R * 2) wave(g, x, y, R * (n % 3 === 2 ? 0.84 : 1), n % 2 ? -1 : 1);
  for (let i = 0; i < 16; i++) star(g, ((i * 397) % 1024), top - 30 - ((i * 211) % 170) * scale, (7 + (i % 3) * 5) * scale);
});

const TAU = Math.PI * 2;
/** Body shape by height: half width, half depth. */
const BODY = [[0.78, 0.222, 0.168], [0.9, 0.232, 0.178], [1.0, 0.25, 0.188], [1.1, 0.262, 0.184], [1.18, 0.252, 0.164], [1.24, 0.19, 0.142], [1.3, 0.128, 0.118]];

/** His body's surface at a height and an angle, following the bones. */
export function trunk(rig: Rig) {
  const a = new Vector3(), b = new Vector3();
  /** A rest-pose point carried by the bones of the trunk, blended by height. */
  const bone = (name: string) => { const p = rig.point(name, new Vector3()); return new Matrix4().compose(p, rig.rotation(name), new Vector3(1, 1, 1)); }, hips = bone("hips"), spine = bone("spine"), chest = bone("chest");
  const carry = (r: Vector3) => { const y = r.y; if (y < 0.98) { a.copy(r).applyMatrix4(hips); b.copy(r).applyMatrix4(spine); return a.lerp(b, ease(y, 0.74, 0.94)).clone(); } a.copy(r).applyMatrix4(spine); b.copy(r).applyMatrix4(chest); return a.lerp(b, ease(y, 0.95, 1.1)).clone(); };
  const rest = (y: number, th: number, grow: number) => { const [hw, hd] = along(BODY, y), f = 1 + 0.02 * Math.sin(th * 7 + y * 26) * ease(y, 1.2, 0.95); return new Vector3((hw + grow) * f * Math.sin(th), y, -0.02 + (hd + grow) * f * Math.cos(th)); };
  const surface = (y: number, th: number, grow: number) => carry(rest(y, th, grow));
  const facing = (y: number, th: number) => { const o = surface(y, th, 0.02).sub(surface(y, th, 0)); return o.normalize(); };
  return { carry, surface, facing };
}

export class Kimono {
  readonly group = new Group();
  private robe: Sheet; private chest: Sheet; private white: Sheet[]; private collar: Sheet[]; private belt: Sheet; private beltEdge: Sheet[]; private knot: Sheet[]; private skirt: Sheet; private coat: Sheet; private coatEdge: Sheet; private coatLining: Sheet; private sleeves: { R: Sheet; L: Sheet }; private linings: { R: Sheet; L: Sheet };
  constructor() {
    const cloth = fabric("#ffffff", embroidery(0.0)), sleeve = fabric("#ffffff", embroidery(0.44)), lining = fabric("#c8313c"), white = fabric("#f7f3ee"), band_ = fabric("#ffffff", print(64, 512, (g, w, h) => { g.fillStyle = "#141a4a"; g.fillRect(0, 0, w, h); g.fillStyle = GOLD; g.fillRect(3, 0, 4, h); g.fillRect(w - 7, 0, 4, h); }));
    const sash = fabric("#ffffff", print(1024, 256, (g, w, h) => { g.fillStyle = "#16121f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3a2c33"; g.lineWidth = 5; for (let x = -h; x < w; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke(); } })), gold = fabric(GOLD); gold.userData.kind = "metal";
    const pleats = fabric("#ffffff", print(1024, 512, (g, w, h) => { g.fillStyle = "#2a2740"; g.fillRect(0, 0, w, h); g.fillStyle = "#322f4c"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 4, h); }));
    const skin = fabric("#eab18f", undefined, "Skin");
    const add = <T extends Sheet>(s: T) => { this.group.add(s.mesh); return s; };
    this.robe = add(new Sheet(56, 20, cloth)); this.chest = add(new Sheet(16, 12, skin)); this.white = [0, 1].map(() => add(new Sheet(5, 26, white))); this.collar = [0, 1].map(() => add(new Sheet(7, 26, band_)));
    this.belt = add(new Sheet(48, 7, sash, true)); this.beltEdge = [0, 1].map(() => add(new Sheet(48, 5, gold, true))); this.knot = [0, 1, 2].map(() => add(new Sheet(7, 12, sash))); this.skirt = add(new Sheet(97, 18, pleats, true));
    this.coat = add(new Sheet(61, 26, fabric("#ffffff", embroidery(0.5, 0.9, "#1d1730", "#2a2142", "#171129")))); this.coatLining = add(new Sheet(61, 26, fabric("#7d2338"))); this.coatEdge = add(new Sheet(5, 60, gold));
    this.sleeves = { R: add(new Sheet(41, 30, sleeve, true)), L: add(new Sheet(41, 30, sleeve, true)) }; this.linings = { R: add(new Sheet(41, 8, lining, true)), L: add(new Sheet(41, 8, lining, true)) };
  }

  update(rig: Rig, air: Air) {
    const p = new Vector3(), { carry, surface, facing } = trunk(rig);
    const V = 0.945, open = (y: number) => 0.74 * Math.pow(ease(y, V - 0.05, 1.36), 0.85) + 0.01;

    for (let j = 0; j < 20; j++) { const y = mix(0.78, 1.295, j / 19), o = y < V ? -0.12 : open(y); for (let i = 0; i < 56; i++) this.robe.set(i, j, surface(y, mix(o, TAU - o, i / 55), 0.004)); } this.robe.done();
    for (let j = 0; j < 12; j++) { const y = mix(0.92, 1.31, j / 11); for (let i = 0; i < 16; i++) this.chest.set(i, j, surface(y, mix(-0.95, 0.95, i / 15), -0.016)); } this.chest.done();
    // Collars run from the nape, over the shoulder and down across the chest, his left side on top.
    const collar = (side: number, inset: number, lift: number) => Array.from({ length: 26 }, (_, j) => {
      const k = j / 25; let y: number, th: number;
      if (k < 0.3) { const q = k / 0.3; th = mix(Math.PI, 1.15, ease(q)); y = mix(1.318, 1.31, q); } else { const q = (k - 0.3) / 0.7; y = mix(1.31, side > 0 ? 0.865 : 0.905, q); th = q < 0.12 ? mix(1.15, open(y), ease(q, 0, 0.12)) : y > V ? open(y) : -(V - y) * 3.6; }
      th = side * (th - inset * (k > 0.3 ? 1 : 0)); return { p: surface(y, th, lift), n: facing(Math.min(y, 1.28), th) };
    });
    [1, -1].forEach((s, i) => { band(this.white[i], collar(s, 0.135, s > 0 ? 0.0 : -0.004), 0.034, 0.008); band(this.collar[i], collar(s, 0.02, s > 0 ? 0.016 : 0.006), 0.062, 0.013); });

    const ring = (s: Sheet, y0: number, y1: number, grow: number, round: number) => { for (let j = 0; j < s.rows; j++) { const v = j / (s.rows - 1), y = mix(y0, y1, v), g = grow + round * Math.sqrt(Math.max(0, 1 - Math.pow(v * 2 - 1, 4))); for (let i = 0; i < s.cols; i++) { const th = (i / (s.cols - 1)) * TAU, [hw, hd] = along(BODY, 0.86); s.set(i, j, carry(p.set((hw + g) * Math.sin(th), y - 0.012 * Math.cos(th), -0.02 + (hd + g) * Math.cos(th)))); } } s.done(); };
    ring(this.belt, 0.775, 0.905, 0.014, 0.016); ring(this.beltEdge[0], 0.832, 0.85, 0.028, 0.012); ring(this.beltEdge[1], 0.9, 0.908, 0.012, 0.012);
    const tie = carry(new Vector3(-0.03, 0.842, 0.2)), out = facing(0.86, -0.1); // the knot and its two tails
    const tail = (dx: number, len: number, lag: number) => Array.from({ length: 12 }, (_, j) => { const k = j / 11; return { p: tie.clone().add(new Vector3(dx * k + air.x * k * k * lag, -len * k, 0.028 + 0.03 * Math.sin(k * 3) + air.z * k * k * lag)), n: out }; });
    band(this.knot[0], tail(-0.05, 0.3, 1.2), 0.062, 0.006); band(this.knot[1], tail(0.045, 0.25, 0.9), 0.062, 0.006);
    band(this.knot[2], Array.from({ length: 12 }, (_, j) => { const k = j / 11 - 0.5; return { p: tie.clone().add(new Vector3(k * 0.1, 0.004, 0.036 + 0.018 * Math.cos(k * 3))), n: out }; }), 0.07, 0.02);

    for (let j = 0; j < 18; j++) { const v = j / 17, y = mix(0.8, 0.07, v), hw = mix(0.232, 0.37, Math.pow(v, 0.75)), hd = mix(0.176, 0.29, Math.pow(v, 0.8)); for (let i = 0; i < 97; i++) { const th = (i / 96) * TAU, pleat = 1 + (0.012 + 0.05 * v) * Math.abs(Math.sin(th * 9 + 0.4)) + 0.02 * v * Math.sin(th * 2 + air.t * 1.7); const r = p.set(hw * pleat * Math.sin(th), y, -0.02 + hd * pleat * Math.cos(th)); const q = rig.point("hips", r); q.x = mix(q.x, r.x, v * 0.8) + air.x * v * v * 0.9; q.y = mix(q.y, r.y, v); q.z = mix(q.z, r.z, v * 0.8) + air.z * v * v * 0.6; this.skirt.set(i, j, q); } } this.skirt.done();
    // A black haori thrown over the shoulders, open to the wind.
    const drape = (u: number, v: number, inside: number) => {
      const th = mix(1.28, TAU - 1.28, u), sx = Math.sin(th), cz = Math.cos(th), o = surface(1.262 - 0.03 * Math.abs(sx), th, 0.035 - inside), k = Math.pow(v, 1.25), flap = Math.sin(v * 5.6 - air.t * 4.2 + th * 1.7) * 0.055 + Math.sin(v * 9 - air.t * 6 + th * 3.1) * 0.022;
      const over = Math.sin(Math.min(1, v * 5) * Math.PI * 0.5); o.x += sx * (0.10 * over + 0.42 * v) + (0.52 + air.x * 5) * k + flap * v * 1.2; o.z += cz * (0.05 * over + 0.12 * v) - 0.10 * over * (1 - Math.abs(sx)) - 0.26 * k + flap * v; o.y += 0.012 * over - 1.12 * v * (1 - 0.26 * v) + (0.12 + 0.44 * Math.max(0, sx)) * k + flap * v * 0.7 + 0.03 * Math.sin(th * 8 + v * 3) * v; return o;
    };
    for (let j = 0; j < 26; j++) for (let i = 0; i < 61; i++) { this.coat.set(i, j, drape(i / 60, j / 25, 0)); this.coatLining.set(i, j, drape(i / 60, j / 25, 0.012)); } this.coat.done(); this.coatLining.done();
    const hem = (k: number) => (k < 0.3 ? [0, k / 0.3] : k < 0.7 ? [(k - 0.3) / 0.4, 1] : [1, Math.max(0, 1 - (k - 0.7) / 0.3)]); band(this.coatEdge, Array.from({ length: 60 }, (_, j) => { const [u, v] = hem(j / 59), q = drape(u, v, 0); return { p: q, n: drape(u, v, -0.05).sub(q).normalize() }; }), 0.016, 0.006);
    this.sleeve(rig, air, "R", carry); this.sleeve(rig, air, "L", carry);
  }

  private sleeve(rig: Rig, air: Air, side: "R" | "L", carry: (r: Vector3) => Vector3) {
    const s = side === "R" ? -1 : 1, start = carry(new Vector3(s * 0.12, 1.165, -0.02)), S = rig.position("upperArm" + side).clone(), E = rig.position("foreArm" + side).clone(), W = rig.position("hand" + side).clone(); W.addScaledVector(W.clone().sub(E).normalize(), 0.035);
    const line = new CatmullRomCurve3([start, S, S.clone().lerp(E, 0.55), E, E.clone().lerp(W, 0.55), W], false, "centripetal"), c = new Vector3(), dir = new Vector3(); line.arcLengthDivisions = 48; let last = -1, lag = 0, hang = 0;
    const sheet = this.sleeves[side], lining = this.linings[side], N = sheet.cols - 1, q = new Vector3(), across = new Vector3(), down = new Vector3(), side_ = new Vector3();
    const ringAt = (t: number, i: number, inset: number) => {
      if (t !== last) { last = t; line.getPointAt(Math.min(t, 1), c); line.getTangentAt(Math.min(t, 1), dir); lag = ease(t, 0.3, 1); // once per ring
      down.set(air.x * 2.6 * lag, -1, -0.16 + air.z * 2.6 * lag); down.addScaledVector(dir, -down.dot(dir)); hang = Math.min(1, down.length() * 1.15); down.normalize(); side_.crossVectors(dir, down).normalize(); }
      const phi = (i / N) * TAU, cs = Math.cos(phi), sn = Math.sin(phi), r = mix(0.128, 0.108, t) - inset, bag = (0.33 * ease(t, 0.34, 0.74) - inset * 0.5) * hang, low = Math.max(cs, 0);
      const fold = 1 + 0.045 * Math.sin(phi * 4 + t * 7 + s) * ease(t, 0.1, 0.5) + 0.05 * Math.sin(t * 34 + phi * 2) * ease(t, 0.25, 0.45) * ease(t, 0.72, 0.52);
      const width = Math.sign(sn) * Math.pow(Math.abs(sn), 0.8) * r * (1 - 0.5 * low * ease(t, 0.35, 0.75)) * fold, drop = cs > 0 ? Math.pow(cs, 0.72) * (r + bag) * (1 + 0.03 * Math.sin(phi * 9 + air.t * 2.2) * lag) : cs * r * fold;
      return q.copy(c).addScaledVector(side_, width).addScaledVector(down, drop).addScaledVector(across.copy(dir), (-0.02 - 0.05 * low) * ease(t, 0.9, 1));
    };
    for (let j = 0; j < sheet.rows; j++) for (let i = 0; i <= N; i++) sheet.set(i, j, ringAt(j / (sheet.rows - 1), i, 0)); sheet.done();
    for (let j = 0; j < lining.rows; j++) for (let i = 0; i <= N; i++) lining.set(i, j, ringAt(1 - (j / (lining.rows - 1)) * 0.42, i, j ? 0.007 : 0.0)); lining.done();
  }
  dispose() { this.group.traverse((o) => { const m = o as Sheet["mesh"]; if (m.isMesh) { m.geometry.dispose(); const k = m.material as ReturnType<typeof fabric>; k.map?.dispose(); k.dispose(); } }); }
}
