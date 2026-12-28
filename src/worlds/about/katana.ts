/** The sword and its scabbard. Origin at the middle of the grip; +Y runs to the point, +X is the cutting edge. */
import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, Mesh, TorusGeometry, Vector3 } from "three";
import { band, fabric, print, Sheet } from "@/components/avatar/cloth";

export const BLADE = { from: 0.158, length: 1.12, bend: 0.085 };
const bend = (y: number) => { const k = Math.max(0, (y - BLADE.from) / BLADE.length); return -BLADE.bend * k * k; };

function blade() {
  const N = 44, pos: number[] = [], uv: number[] = [], ring = (j: number) => {
    const k = j / N, y = BLADE.from + BLADE.length * k, tip = Math.max(0, (k - 0.92) / 0.08), w = 1 - 0.16 * k, x = bend(y);
    const edge = 0.037 * w * (1 - tip * tip * 1.55), back = -0.026 * w, ridge = -0.006 * w - 0.01 * tip, t = 0.0095 * w * (1 - tip * 0.9);
    return [[x + edge, y, 0, 0], [x + ridge, y, t, 0.6], [x + back, y, t * 0.45, 1], [x + back, y, -t * 0.45, 1], [x + ridge, y, -t, 0.6], [x + edge, y, 0, 0]];
  };
  for (let j = 0; j < N; j++) { const a = ring(j), b = ring(j + 1); for (let i = 0; i < 5; i++) for (const [q, k] of [[a[i], j], [a[i + 1], j], [b[i], j + 1], [a[i + 1], j], [b[i + 1], j + 1], [b[i], j + 1]] as [number[], number][]) { pos.push(q[0], q[1], q[2]); uv.push(q[3], k / N); } }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2)); g.computeVertexNormals(); return g;
}

export class Katana {
  readonly sword = new Group(); readonly scabbard = new Group(); readonly trail: Sheet; private past: [Vector3, Vector3][] = [];
  constructor() {
    const steel = fabric("#ffffff", print(128, 1024, (g, w, h) => { g.fillStyle = "#aab6d6"; g.fillRect(0, 0, w, h); g.fillStyle = "#d3dcf0"; g.fillRect(w * 0.6, 0, w * 0.4, h); g.fillStyle = "#f6f9ff"; g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= h; y += 4) g.lineTo(w * (0.3 + 0.07 * Math.sin(y / 17) + 0.05 * Math.sin(y / 7.3 + 2)), y); g.lineTo(0, h); g.fill(); })), gold = fabric("#e6ad45"), dark = fabric("#5a4322");
    steel.userData.kind = gold.userData.kind = "metal"; const wrap = fabric("#ffffff", print(256, 512, (g, w, h) => { g.fillStyle = "#efe2c4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1d2c78"; g.lineWidth = 40; for (let y = -128; y < h + 128; y += 64) { g.beginPath(); g.moveTo(-20, y); g.lineTo(w / 2, y + 64); g.lineTo(w + 20, y); g.moveTo(-20, y + 64); g.lineTo(w / 2, y); g.lineTo(w + 20, y + 64); g.stroke(); } g.strokeStyle = "#3a55bd"; g.lineWidth = 4; for (let y = -128; y < h + 128; y += 64) { g.beginPath(); g.moveTo(-20, y - 12); g.lineTo(w / 2, y + 52); g.lineTo(w + 20, y - 12); g.stroke(); } }));
    const put = (m: Mesh, to: Group, y: number, sx = 1, sz = 1) => { m.position.y = y; m.scale.set(sx, 1, sz); m.frustumCulled = false; to.add(m); return m; };
    put(new Mesh(blade(), steel), this.sword, 0); put(new Mesh(new CylinderGeometry(0.026, 0.027, 0.032, 14), gold), this.sword, 0.165, 1, 0.55);
    put(new Mesh(new CylinderGeometry(0.0265, 0.0285, 0.3, 18, 1), wrap), this.sword, -0.012, 1, 0.78); put(new Mesh(new CylinderGeometry(0.031, 0.029, 0.026, 18), gold), this.sword, -0.172, 1, 0.8); put(new Mesh(new CylinderGeometry(0.031, 0.031, 0.018, 18), gold), this.sword, 0.13, 1, 0.8);
    put(new Mesh(new CylinderGeometry(0.074, 0.074, 0.011, 28), dark), this.sword, 0.146); const rim = put(new Mesh(new TorusGeometry(0.074, 0.009, 8, 32), gold), this.sword, 0.146); rim.rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + Math.PI / 4, m = put(new Mesh(new TorusGeometry(0.019, 0.0055, 6, 16), gold), this.sword, 0.152); m.position.x = Math.cos(a) * 0.045; m.position.z = Math.sin(a) * 0.045; m.rotation.x = Math.PI / 2; }

    const lacquer = fabric("#1b1526"), cord = fabric("#c8313c"), tube = new Sheet(17, 30, lacquer, true), v = new Vector3();
    for (let j = 0; j < 30; j++) { const k = j / 29, y = BLADE.from + 0.02 + (BLADE.length + 0.03) * k, r = j === 29 ? 0 : 1; for (let i = 0; i < 17; i++) { const a = (i / 16) * Math.PI * 2; tube.set(i, j, v.set(bend(y) - 0.0 + Math.cos(a) * 0.037 * r, y, Math.sin(a) * 0.024 * r)); } } tube.done(); this.scabbard.add(tube.mesh);
    for (const y of [0.186, BLADE.from + BLADE.length + 0.03]) { const m = put(new Mesh(new CylinderGeometry(0.04, 0.04, 0.024, 18), gold), this.scabbard, y, 1, 0.68); m.position.x = bend(y); }
    for (let i = 0; i < 5; i++) { const m = put(new Mesh(new TorusGeometry(0.036, 0.006, 6, 18), cord), this.scabbard, 0.27 + i * 0.0125); m.rotation.x = Math.PI / 2; m.scale.set(1.05, 0.72, 1); }
    const light = fabric("#e8f3ff"); light.userData.kind = "accent"; this.trail = new Sheet(2, 9, light); this.trail.mesh.visible = false;
  }
  /** The bright shape a fast blade leaves behind: the last few drawings joined up, thinning towards the oldest. */
  sweep(marks: [Vector3, Vector3][]) {
    this.past = marks; const on = marks.length > 1; this.trail.mesh.visible = on; if (!on) return;
    for (let j = 0; j < 9; j++) { const f = (j / 8) * (marks.length - 1), i = Math.min(Math.floor(f), marks.length - 2), k = f - i, root = marks[i][0].clone().lerp(marks[i + 1][0], k), tip = marks[i][1].clone().lerp(marks[i + 1][1], k), thin = j / 8; this.trail.set(0, j, tip.clone().lerp(root, 0.75 * (1 - Math.pow(thin, 0.8)) * 0 + (1 - thin) * 0.02)); this.trail.set(1, j, tip.clone().lerp(root, 0.02 + 0.62 * thin)); }
    this.trail.done();
  }
}
export { band };
