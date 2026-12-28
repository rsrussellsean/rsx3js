/** A hilltop shrine at dusk. Everything is modelled in code; the painting happens in the anime style. */
import { BoxGeometry, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, Euler, Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, ShapeGeometry, TubeGeometry, Vector3, type BufferGeometry as Geo } from "three";
import { fabric, mix } from "@/components/avatar/cloth";
import type { Kind } from "@/styles3d/gbuffer";

const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const paint = (color: string, kind: Kind = "white") => { const m = fabric(color); m.userData.kind = kind; return m; };
const solid = (to: Group, g: Geo, m: MeshStandardMaterial, at: number[], turn: number[] = [0, 0, 0]) => { const o = new Mesh(g, m); o.position.fromArray(at); o.rotation.set(turn[0], turn[1], turn[2]); to.add(o); return o; };

/** A five-fingered maple leaf, slightly cupped. */
function mapleLeaf() {
  const s = new Shape(), lobes = [[-128, 0.62], [-66, 0.9], [0, 1.08], [66, 0.9], [128, 0.62]]; s.moveTo(0, -0.34);
  lobes.forEach(([deg, r], i) => { const a = (deg * Math.PI) / 180, at = (d: number, q: number) => [Math.sin(a + d) * q, Math.cos(a + d) * q] as const; s.lineTo(...at(-0.24, r * 0.52)); s.lineTo(...at(-0.17, r * 0.66)); s.lineTo(...at(0, r)); s.lineTo(...at(0.17, r * 0.66)); s.lineTo(...at(0.24, r * 0.52)); if (i < 4) { const b = ((deg + lobes[i + 1][0]) / 2) * (Math.PI / 180); s.lineTo(Math.sin(b) * 0.24, Math.cos(b) * 0.24); } });
  const g = new ShapeGeometry(s), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) p.setZ(i, -0.16 * (p.getX(i) ** 2 + p.getY(i) ** 2)); g.computeVertexNormals(); return g;
}
/** A flat spray of pine needles: a spiky fan. */
function pineTuft() {
  const pos: number[] = []; for (let i = 0; i < 11; i++) { const a = mix(-1.5, 1.5, i / 10), r = 0.8 + 0.2 * Math.sin(i * 7.3), w = 0.2, d = 0.16 * Math.sin(i * 2.4); pos.push(Math.sin(a - w) * 0.3, Math.cos(a - w) * 0.26, 0, Math.sin(a + w) * 0.3, Math.cos(a + w) * 0.26, 0, Math.sin(a) * r, Math.cos(a) * r * 0.72, d); }
  const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.computeVertexNormals(); return g;
}
function scatter(g: Geo, m: MeshStandardMaterial, places: { p: Vector3; turn: Quaternion; s: number; c?: string }[]) {
  const o = new InstancedMesh(g, m, places.length), M = new Matrix4(), c = new Color(), size = new Vector3(); places.forEach((q, i) => { o.setMatrixAt(i, M.compose(q.p, q.turn, size.setScalar(q.s))); o.setColorAt(i, c.set(q.c ?? "#fff")); }); o.frustumCulled = false; return o;
}
/** A limb that thins towards its end. */
function limb(points: number[][], r0: number, r1: number) {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...(p as [number, number, number])))), n = 36, g = new TubeGeometry(curve, n, 1, 9), p = g.getAttribute("position"), c = new Vector3(), v = new Vector3();
  for (let j = 0; j <= n; j++) { curve.getPointAt(j / n, c); for (let i = 0; i <= 9; i++) { const k = j * 10 + i, r = mix(r0, r1, j / n) * (1 + 0.16 * Math.sin(i * 2.1 + j * 0.9)); v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); return { g, curve };
}

function pine(to: Group, at: number[], size: number, seed: number, lean: number, m: { bark: MeshStandardMaterial; needles: MeshStandardMaterial; tuft: Geo }) {
  const r = random(seed), tree = new Group(), places: Parameters<typeof scatter>[2] = [], trunk = limb([[0, -0.2, 0], [lean * 0.25, 0.8, 0.05], [lean * 0.15, 1.6, 0], [lean * 0.8, 2.4, 0.05], [lean * 1.1, 3.1, 0]], 0.17, 0.05); tree.add(new Mesh(trunk.g, m.bark));
  for (let b = 0; b < 8; b++) {
    const k = 0.34 + b * 0.09, from = trunk.curve.getPointAt(Math.min(k, 1)), a = b * 2.35 + r(), len = mix(1.5, 0.5, b / 7) * (0.8 + r() * 0.4), end = from.clone().add(new Vector3(Math.cos(a) * len, 0.18 + r() * 0.2, Math.sin(a) * len * 0.8)); tree.add(new Mesh(limb([from.toArray(), from.clone().lerp(end, 0.5).add(new Vector3(0, -0.08, 0)).toArray(), end.toArray()], 0.05, 0.016).g, m.bark));
    for (let i = 0; i < 84; i++) { const q = Math.pow(r(), 0.6), c = from.clone().lerp(end, mix(0.45, 1.08, q)); c.add(new Vector3((r() - 0.5) * 0.75, (r() - 0.2) * 0.2, (r() - 0.5) * 0.6)); places.push({ p: c, turn: new Quaternion().setFromEuler(new Euler((r() - 0.5) * 0.9, r() * 6.28, (r() - 0.5) * 0.7)), s: 0.2 + r() * 0.15, c: ["#1f4b46", "#286051", "#346f55", "#17393f"][Math.floor(r() * 4)] }); }
  }
  tree.add(scatter(m.tuft, m.needles, places)); tree.position.fromArray(at); tree.scale.setScalar(size); to.add(tree);
}

function lantern(to: Group, at: number[], s: number, m: Record<string, MeshStandardMaterial>) {
  const g = new Group(); solid(g, new BoxGeometry(0.62, 0.16, 0.62), m.stone, [0, 0.08, 0]); solid(g, new CylinderGeometry(0.13, 0.17, 0.9, 8), m.stone, [0, 0.6, 0]); solid(g, new BoxGeometry(0.56, 0.12, 0.56), m.stone, [0, 1.1, 0]); solid(g, new BoxGeometry(0.34, 0.36, 0.34), m.fire, [0, 1.34, 0]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) solid(g, new BoxGeometry(0.07, 0.36, 0.07), m.stone, [x * 0.18, 1.34, z * 0.18]); solid(g, new BoxGeometry(0.42, 0.04, 0.025), m.stone, [0, 1.34, 0.18]); solid(g, new CylinderGeometry(0.16, 0.6, 0.26, 4), m.roof, [0, 1.65, 0], [0, Math.PI / 4, 0]); solid(g, new CylinderGeometry(0.02, 0.09, 0.2, 8), m.stone, [0, 1.87, 0]);
  g.position.fromArray(at); g.scale.setScalar(s); to.add(g);
}

function torii(to: Group, at: number[], s: number, turn: number, m: Record<string, MeshStandardMaterial>) {
  const g = new Group(); for (const x of [-1.7, 1.7]) { solid(g, new CylinderGeometry(0.17, 0.21, 4.1, 16), m.red, [x * 0.985, 2.05, 0], [0, 0, x > 0 ? 0.035 : -0.035]); solid(g, new CylinderGeometry(0.25, 0.27, 0.42, 16), m.black, [x * 1.02, 0.2, 0]); }
  solid(g, new BoxGeometry(4.5, 0.26, 0.2), m.red, [0, 3.2, 0]); solid(g, new BoxGeometry(0.4, 0.62, 0.12), m.black, [0, 3.62, 0.06]); solid(g, new BoxGeometry(0.3, 0.5, 0.02), m.gold, [0, 3.62, 0.13]);
  const beam = (w: number, h: number, d: number, y: number, up: number, mat: MeshStandardMaterial) => { const b = new BoxGeometry(w, h, d, 24, 1, 1), p = b.getAttribute("position"); for (let i = 0; i < p.count; i++) { const k = Math.abs(p.getX(i)) / (w / 2); p.setY(i, p.getY(i) + up * k * k * k); if (p.getY(i) > 0) p.setX(i, p.getX(i) * 1.02); } b.computeVertexNormals(); solid(g, b, mat, [0, y, 0]); };
  beam(5.2, 0.24, 0.3, 4.05, 0.2, m.red); beam(5.6, 0.16, 0.44, 4.26, 0.24, m.black);
  const rope = limb([[-1.6, 3.02, 0.14], [-0.8, 2.82, 0.2], [0, 2.76, 0.22], [0.8, 2.82, 0.2], [1.6, 3.02, 0.14]], 0.075, 0.075); g.add(new Mesh(rope.g, m.straw)); // sacred rope with paper streamers
  for (const x of [-1, -0.34, 0.34, 1]) for (let i = 0; i < 3; i++) solid(g, new BoxGeometry(0.15, 0.17, 0.01), m.paper, [x + (i % 2 ? 0.055 : -0.03), 2.66 - i * 0.14, 0.24]);
  g.position.fromArray(at); g.rotation.y = turn; g.scale.setScalar(s); to.add(g);
}

function house(to: Group, at: number[], s: number, turn: number, m: Record<string, MeshStandardMaterial>) {
  const g = new Group(); solid(g, new BoxGeometry(2.4, 1.1, 1.7), m.wood, [0, 0.55, 0]); for (const x of [-0.7, 0, 0.7]) { solid(g, new BoxGeometry(0.5, 0.56, 0.04), m.fire, [x, 0.52, 0.86]); solid(g, new BoxGeometry(0.03, 0.56, 0.05), m.wood, [x, 0.52, 0.875]); solid(g, new BoxGeometry(0.5, 0.03, 0.05), m.wood, [x, 0.56, 0.875]); }
  const r = new BufferGeometry(), w = 1.65, d = 1.3, v = [[-w, 0.98, d], [w, 0.98, d], [-w * 0.72, 1.95, 0], [w * 0.72, 1.95, 0], [-w, 0.98, -d], [w, 0.98, -d]], f = [0, 1, 3, 0, 3, 2, 4, 2, 3, 4, 3, 5, 0, 2, 4, 1, 5, 3]; r.setAttribute("position", new BufferAttribute(new Float32Array(f.flatMap((i) => v[i])), 3)); r.setAttribute("uv", new BufferAttribute(new Float32Array(36), 2)); r.computeVertexNormals(); g.add(new Mesh(r, m.roof)); solid(g, new BoxGeometry(w * 1.6, 0.12, 0.2), m.black, [0, 1.96, 0]);
  g.position.fromArray(at); g.rotation.y = turn; g.scale.setScalar(s); to.add(g);
}

/** One range of peaks. Nearer ranges are darker and rougher. */
function range(to: Group, z: number, width: number, height: number, base: number, seed: number, color: string) {
  const n = 180, r = random(seed), o = Array.from({ length: 6 }, () => r() * 40), top = (x: number) => { let y = 0, a = 1, f = 0.055 * (34 / Math.abs(z)) ** 0.6; for (let i = 0; i < 6; i++) { y += a * (1 - Math.abs(Math.sin(x * f + o[i]))); a *= 0.48; f *= 2.07; } return y * 0.52; };
  const g = new PlaneGeometry(width, 1, n, 10), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), v = p.getY(i) + 0.5, h = top(x + seed); p.setXYZ(i, x, base + v * h * height, (1 - v) * 7 + Math.sin(x * 1.7 + v * 9) * 0.5 * (1 - v)); } g.computeVertexNormals(); solid(to, g, paint(color), [0, 0, z]);
}

export function buildVillage() {
  const world = new Group(), near = new Group(), r = random(77);
  const m = { stone: paint("#8b86a6"), roof: paint("#3b3558"), red: paint("#d8402f"), black: paint("#241f36"), gold: paint("#e6ad45", "metal"), fire: paint("#ffb347", "accent"), straw: paint("#d9b678"), paper: paint("#fbf7ef"), wood: paint("#54364a"), bark: paint("#4a3038"), needles: paint("#ffffff", "grey"), leaf: paint("#ffffff"), ground: paint("#4b5a4c"), path: paint("#8d84a0"), rock: paint("#5f5a7c") };
  // The hill he stands on falls away behind him into a misty valley.
  const hill = new PlaneGeometry(60, 34, 90, 60); hill.rotateX(-Math.PI / 2); const hp = hill.getAttribute("position"), height = (x: number, z: number) => 0.1 * Math.sin(x * 0.9 + z) + 0.07 * Math.sin(z * 1.7 - x * 0.6) - 0.1 - Math.max(0, -z - 9) ** 1.6 * 0.09 - Math.max(0, -x - 2.6 - Math.max(0, z + 4) * 0.2) ** 1.7 * 0.12 + Math.max(0, x - 4.5) ** 1.2 * 0.16;
  for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i) - 12; hp.setXYZ(i, x, height(x, z), z); } hill.computeVertexNormals(); solid(world, hill, m.ground, [0, 0, 0]);
  for (let i = 0; i < 17; i++) { const k = i / 16, x = mix(0.4, 3.9, k * k), z = mix(-0.9, -8.4, k); solid(world, new BoxGeometry(1.35 + r() * 0.25, 0.1, 0.42), m.path, [x, height(x, z) + 0.02, z], [0, -0.25 - k * 0.3 + (r() - 0.5) * 0.1, 0]); }
  range(world, -19, 90, 10.4, -6.2, 3, "#34406e"); range(world, -28, 120, 16.5, -7, 17, "#43498a"); range(world, -40, 170, 23.5, -8, 29, "#57549c"); range(world, -54, 220, 32, -9, 58, "#6d60ac");
  torii(world, [4.35, height(4.35, -8.6), -8.6], 0.98, -0.34, m);
  for (const [x, z, s] of [[2.55, -5.6, 0.62], [5.35, -5.2, 0.66], [2.9, -9.6, 0.6], [6.6, -9.4, 0.7]] as const) lantern(world, [x, height(x, z), z], s, m);
  house(world, [-7.4, -2.7, -13.5], 1.0, 0.5, m); house(world, [-10.6, -3.5, -16], 1.1, 0.25, m); house(world, [-4.7, -3.1, -15.5], 0.85, -0.2, m); house(world, [8.8, height(8.8, -13) + 0.2, -13], 1.15, -0.5, m);
  const wood = { bark: m.bark, needles: m.needles, tuft: pineTuft() };
  pine(world, [-3.55, -0.5, -2.4], 1.02, 5, 0.75, wood); pine(world, [7.4, height(7.4, -7.5), -7.5], 0.9, 9, -0.6, wood); pine(world, [1.35, height(1.4, -11.5), -11.5], 0.72, 13, 0.4, wood); pine(world, [-8.8, -3, -11], 0.95, 21, 0.5, wood); pine(world, [10.5, 0.4, -10.5], 1.1, 33, -0.5, wood);
  for (let i = 0; i < 26; i++) { const x = (r() - 0.35) * 15, z = -2.6 - r() * 8; if (Math.abs(x - 2) < 1.2 && z > -7) continue; const g = new BoxGeometry(1, 0.7, 0.9, 2, 2, 2), p = g.getAttribute("position"); for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) * (0.8 + 0.3 * Math.sin(k * 1.3 + i)), p.getY(k) * (0.8 + 0.3 * Math.sin(k * 2.1)), p.getZ(k)); g.computeVertexNormals(); solid(world, g, m.rock, [x, height(x, z), z], [0, r() * 6, 0]).scale.setScalar(0.3 + r() * 0.5); }

  // Pampas grass catching the last light.
  const blades = pineTuft(), plume = fabric("#ffffff"), stalks: Parameters<typeof scatter>[2] = [], heads: Parameters<typeof scatter>[2] = []; plume.userData.kind = "grey";
  const tuft = (x: number, z: number, s: number) => { const y = height(x, z) - 0.02, lean = 0.12 + r() * 0.25; stalks.push({ p: new Vector3(x, y, z), turn: new Quaternion().setFromEuler(new Euler(0, (r() - 0.5) * 1.4, -lean * 0.4)), s: s * (0.9 + r() * 0.5), c: ["#6d6a3f", "#8a7a45", "#4f5a45"][Math.floor(r() * 3)] }); if (r() < 0.62) for (let i = 0; i < 3; i++) heads.push({ p: new Vector3(x + lean * s * (0.5 + i * 0.16), y + s * (0.86 + i * 0.13 + r() * 0.1), z), turn: new Quaternion().setFromEuler(new Euler(0, 0, -0.55 - i * 0.2)), s: s * (0.26 - i * 0.05), c: ["#f3cf94", "#ffdca6", "#e6b27c"][i] }); };
  for (let i = 0; i < 420; i++) { const z = 0.4 - r() * 9, x = (r() - 0.45) * (7 - z * 1.1), k = Math.sqrt(Math.max(0, (1.6 - z) / 10)); if (Math.abs(x - mix(0.4, 3.9, k * k)) < 0.85 || (Math.abs(x) < 0.7 && z > -1.5)) continue; tuft(x, z, 0.24 + r() * 0.3); }
  for (let i = 0; i < 34; i++) { const left = i % 2 === 0; tuft((left ? -1.62 : 1.45) + (r() - 0.5) * 0.9, 0.9 + r() * 0.7, 0.5 + r() * 0.35); }
  world.add(scatter(blades, m.needles, stalks), scatter(blades, plume, heads));

  // A maple bough reaching in over the camera's shoulder.
  const leaf = mapleLeaf(), reds = ["#e23b2e", "#f2542d", "#c9252f", "#ff7a33", "#a81f35"], places: Parameters<typeof scatter>[2] = [], twig = new Vector3();
  for (const [pts, r0] of [[[[2.6, 2.75, 1.0], [1.95, 2.42, 0.9], [1.45, 2.3, 0.8], [0.98, 2.27, 0.75]], 0.04], [[[2.0, 2.42, 0.9], [1.75, 2.18, 1.1], [1.5, 1.98, 1.15]], 0.02], [[[1.8, 2.42, 0.85], [1.3, 2.46, 0.5], [0.8, 2.5, 0.4]], 0.02]] as [number[][], number][]) {
    const b = limb(pts, r0, 0.008); near.add(new Mesh(b.g, m.bark)); for (let i = 0; i < 44; i++) { b.curve.getPointAt(0.1 + r() * 0.9, twig); twig.add(new Vector3((r() - 0.5) * 0.5, (r() - 0.62) * 0.44, (r() - 0.5) * 0.5)); places.push({ p: twig.clone(), turn: new Quaternion().setFromEuler(new Euler((r() - 0.5) * 1.3, (r() - 0.5) * 1.3, Math.PI + (r() - 0.5) * 2)), s: 0.075 + r() * 0.055, c: reds[Math.floor(r() * 5)] }); }
  }
  near.add(scatter(leaf, m.leaf, places)); world.add(near);

  // Leaves on the wind, each with its own tumble.
  const N = 70, seeds = Array.from({ length: N }, () => ({ x: r(), y: r(), z: r(), s: 0.05 + r() * 0.055, v: 0.6 + r() * 0.7, w: 1 + r() * 2.4, a: r() * 6.28 })), fall = scatter(leaf, m.leaf, seeds.map((q) => ({ p: new Vector3(), turn: new Quaternion(), s: q.s, c: reds[Math.floor(q.a * 0.79) % 5] }))); world.add(fall);
  const M = new Matrix4(), q = new Quaternion(), e = new Euler(), p = new Vector3(), s = new Vector3();
  return { world, near, height, update(t: number, gust: number) {
    seeds.forEach((k, i) => { const u = (k.x + (t * 0.055 + gust * 0.12) * k.v) % 1, v = (k.y + t * 0.042 * k.v) % 1; p.set(mix(-5.5, 5.5, u), mix(3.6, -0.3, v) + Math.sin(t * k.w + k.a) * 0.16, mix(-6.5, 2.9, k.z) + Math.cos(t * k.w * 0.7 + k.a) * 0.2); fall.setMatrixAt(i, M.compose(p, q.setFromEuler(e.set(t * k.w + k.a, t * k.w * 0.8, k.a + t * 0.9)), s.setScalar(k.s))); }); fall.instanceMatrix.needsUpdate = true;
    near.rotation.z = Math.sin(t * 0.9) * 0.008 + gust * 0.014; near.position.y = Math.sin(t * 1.3) * 0.01;
  } };
}
