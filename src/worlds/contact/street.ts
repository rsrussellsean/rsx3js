/**
 * The snowy street outside: shops with awnings, a wet road that bends away, lamps mirrored in it, loaded pines.
 * The camera never moves, so each piece is placed by where it should appear in the picture (metres at the window
 * bar) and how far off it stands; `stage` does the sum and keeps everything on one flat ground.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3 } from "three";
import { art, flecks, Kit, range, rnd, tone } from "./kit";

const EYE = 1.95, NEAR = 9, GROUND = -0.55, SNOW = "#d3e4fa", SHADE = "#8db0e6", GOLD = "#ffd06a", AMBER = "#ffab45", FRAME = "#3a2030";

function gable(w: number, h: number, d: number) {
  const a = -w / 2, b = w / 2, f = d / 2, k = -d / 2, g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([a, 0, f, b, 0, f, 0, h, f, a, 0, k, 0, h, k, b, 0, k, a, 0, f, 0, h, f, 0, h, k, a, 0, f, 0, h, k, a, 0, k, b, 0, f, b, 0, k, 0, h, k, b, 0, f, 0, h, k, 0, h, f]), 3)); g.computeVertexNormals(); return g;
}
let round: ReturnType<typeof art> | null = null;
/** A disc that fades in steps, for halos. */
export const disc = () => (round ??= art(48, 48, (dot) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const r = Math.hypot(x - 23.5, y - 23.5); dot(x, y, 1, 1, r < 10 ? "#ffffff" : r < 16 ? "#999999" : r < 23 ? "#444444" : "#000000"); } }));

export function buildStreet() {
  const kit = new Kit(true), world = new Group();
  /** A group standing on the ground at picture position `fx`, `far` metres away, whose units are picture metres. */
  const stage = (fx: number, far: number, turn = 0) => { const g = new Group(), k = far / NEAR; g.position.set(fx * k, GROUND, -far); g.scale.setScalar(k); g.rotation.y = turn; kit.group.add(g); return g; };
  const halo = (g: Group, y: number, r: number, o: number, z = 0.05) => { const m = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({ color: "#ff9a35", alphaMap: disc(), transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false })); m.position.set(0, y, z); m.userData.unlined = true; g.add(m); };

  // Sky in flat bands that meet in a checker, with stars
  const bands = ["#0c1546", "#121d55", "#182763", "#203378", "#2c4594"], sky = new Mesh(new PlaneGeometry(190, 80), new MeshBasicMaterial({ map: art(640, 270, (dot) => { bands.forEach((c, i) => dot(0, i * 40, 640, i === 4 ? 120 : 40, c)); for (let i = 1; i < 5; i++) for (let x = 0; x < 640; x++) for (let y = -3; y < 3; y++) if ((x + y) % 2 === 0 && (y + 3) * 0.18 > rnd(x, y + 9) * 0.6 - 0.1) dot(x, i * 40 + y, 1, 1, bands[y < 0 ? i : i - 1]); for (let i = 0; i < 70; i++) dot(rnd(i, 1) * 640, rnd(i, 2) * 120, 1, 1, i % 4 ? "#4568b8" : "#d3e4fa"); }) }));
  sky.position.set(16, 36, -200); sky.userData.unlined = true; kit.group.add(sky);

  // Hills with a treeline, then a far town and its church
  range(9).forEach((i) => { const g = stage(-0.6 + i * 0.62, 150 + (i % 2) * 14); const m = kit.ball([0, 0.02, 0], 0.55, i % 2 ? "#223a86" : "#2c4594"); g.add(m); m.scale.set(1.1, 0.42 + rnd(i, 3) * 0.3, 0.3); });
  range(13).forEach((i) => { const g = stage(0.35 + i * 0.26 + rnd(i, 1) * 0.08, 118 + rnd(i, 2) * 10), w = 0.17, h = 0.13 + rnd(i, 3) * 0.12; kit.box([0, h / 2, 0], [w, h, 0.1], i % 2 ? "#1d2f74" : "#22367f", {}, undefined, g); kit.mesh(gable(w + 0.03, 0.1, 0.12), SHADE, [0, h, 0], {}, undefined, g); if (i % 3) kit.box([rnd(i, 4) * 0.08 - 0.04, h * 0.5, 0.06], [0.03, 0.04, 0.01], GOLD, { glow: 1 }, undefined, g); });
  { const g = stage(1.12, 108); kit.box([0, 0.26, 0], [0.15, 0.52, 0.12], "#2c4594", {}, undefined, g); kit.mesh(gable(0.17, 0.3, 0.13), SHADE, [0, 0.52, 0], {}, undefined, g); kit.box([0, 0.4, 0.07], [0.045, 0.08, 0.01], GOLD, { glow: 1 }, undefined, g); }

  // Snowy ground, and a dark wet road that bends out of sight
  kit.box([20, GROUND - 0.1, -110], [260, 0.2, 200], "#5f86cc", { glow: 0.01 });
  const path = [[17, 1.3], [24, 1.12], [32, 1.1], [42, 1.2], [54, 1.36], [70, 1.5], [90, 1.55], [116, 1.42]] as const, strip = (half: number, y: number, color: string) => {
    const v: number[] = [], idx: number[] = []; path.forEach(([d, fx], i) => { const x = (fx * d) / NEAR; v.push(x - half, y, -d, x + half, y, -d); if (i) { const a = i * 2 - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(v), 3)); g.setAttribute("uv", new BufferAttribute(new Float32Array(path.length * 4), 2)); g.setIndex(idx); g.computeVertexNormals(); kit.mesh(g, color, [0, 0, 0]);
  };
  strip(3.9, GROUND + 0.03, SHADE); strip(3.2, GROUND + 0.06, "#1d2f74"); strip(1.4, GROUND + 0.08, "#24398a");
  range(30).forEach((i) => { const s = i % 2 ? 1 : -1, d = 21 + i * 2.4, k = path.findIndex(([q]) => q > d), a = path[k - 1], b = path[k], fx = a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); const m = kit.ball([(fx * d) / NEAR + s * (3.75 + rnd(i, 1) * 0.5), GROUND, -d], 0.75 + rnd(i, 2) * 0.5, i % 3 ? SNOW : "#a3c1ee"); m.scale.set(1.5, 0.5, 1); });
  /** A light seen in the wet road: broken bars falling toward us, wider and dimmer. */
  const mirror = (fx: number, far: number, w: number, color: string, length = 0.42) => range(9).forEach((i) => { if (i === 5) return; const fy = EYE + ((GROUND - EYE) * NEAR) / far - 0.02 - (i / 9) * length, d = ((GROUND + 0.1 - EYE) * NEAR) / (fy - EYE), k = d / NEAR, m = new Mesh(new PlaneGeometry(w * (0.5 + rnd(i, far) * 0.7) * k, 0.028 * k), new MeshBasicMaterial({ color: i > 5 ? tone(color, 0.72) : color })); m.position.set((fx + (rnd(i, far + 1) - 0.5) * 0.035) * k, EYE + (fy - EYE) * k, -d); kit.group.add(m); });

  /** A timbered shop: snowy roof, glowing windows, striped awning, a lit doorway. Sizes are picture metres. */
  const shop = (fx: number, far: number, turn: number, w: number, h: number, wall: string, awning: string, seed: number) => {
    const g = stage(fx, far, turn), d = w * 0.8, f = d / 2, on = { glow: 1 }, box = (x: number, y: number, z: number, a: number, b: number, c: number, color: string, look = {}, t?: [number, number, number]) => kit.box([x, y, z], [a, b, c], color, look, t, g);
    box(0, h / 2, 0, w, h, d, wall); kit.mesh(gable(w, w * 0.62, d - 0.02), wall, [0, h, 0], {}, undefined, g);
    // Roof: two thick slabs of snow over a dark edge
    const pitch = Math.atan(1.24), len = (w / 2) / Math.cos(pitch) + 0.09; for (const s of [-1, 1]) { const at = (o: number) => [s * (w / 4 + 0.025) + s * Math.sin(pitch) * o, h + w * 0.31 - 0.02 + Math.cos(pitch) * o] as const, [ax, ay] = at(0.012), [bx, by] = at(0.05); box(ax, ay, 0, len, 0.035, d + 0.1, "#2b2140", {}, [0, 0, -s * pitch]); box(bx, by, 0, len * 0.98, 0.055, d + 0.09, SNOW, {}, [0, 0, -s * pitch]); }
    for (const s of [-1, 1]) box(s * (w / 2 - 0.02), h / 2, f + 0.005, 0.03, h, 0.02, FRAME); box(0, h * 0.62, f + 0.005, w, 0.028, 0.02, FRAME); box(0, h, f + 0.005, w, 0.028, 0.02, FRAME);
    // Shop window and door below, two windows above, one under the ridge
    box(-w * 0.15, h * 0.27, f + 0.01, w * 0.52, h * 0.36, 0.02, GOLD, on); for (const k of [-0.32, -0.15, 0.02]) box(w * k, h * 0.27, f + 0.024, 0.014, h * 0.36, 0.01, FRAME); box(-w * 0.15, h * 0.14, f + 0.024, w * 0.52, h * 0.08, 0.01, "#b86f3f", on); box(w * 0.3, h * 0.22, f + 0.01, w * 0.2, h * 0.44, 0.02, "#6e2a2e"); box(w * 0.3, h * 0.3, f + 0.024, w * 0.11, h * 0.18, 0.01, AMBER, on);
    for (const s of [-1, 1]) { box(s * w * 0.23, h * 0.81, f + 0.01, w * 0.22, h * 0.2, 0.02, (seed + s) % 2 ? AMBER : GOLD, on); box(s * w * 0.23, h * 0.81, f + 0.024, 0.012, h * 0.2, 0.01, FRAME); box(s * w * 0.23, h * 0.7, f + 0.03, w * 0.28, 0.026, 0.05, SNOW); } box(0, h + w * 0.2, f + 0.01, w * 0.16, w * 0.16, 0.02, GOLD, on); box(0, h + w * 0.2, f + 0.024, 0.012, w * 0.16, 0.01, FRAME);
    range(8).forEach((i) => box((i / 7 - 0.5) * (w - 0.06), h * 0.53, f + 0.07, (w - 0.02) / 8, 0.02, 0.17, i % 2 ? "#f0dcb4" : awning, { glow: 0.01 }, [0.55, 0, 0])); range(8).forEach((i) => box((i / 7 - 0.5) * (w - 0.06), h * 0.455, f + 0.145, (w - 0.02) / 8, 0.05, 0.012, i % 2 ? "#cdb088" : tone(awning, 0.85), { glow: 0.01 })); box(0, h * 0.585, f + 0.04, w, 0.03, 0.1, SNOW, {}, [0.4, 0, 0]);
    // The side wall: more lit windows
    for (const q of [-0.24, 0.24]) { for (const s of [-1, 1]) { box(s * (w / 2 + 0.008), h * 0.3, d * q, 0.02, h * 0.28, d * 0.28, AMBER, on); box(s * (w / 2 + 0.008), h * 0.8, d * q, 0.02, h * 0.2, d * 0.22, GOLD, on); } }
    box(w * 0.22, h + w * 0.55, -d * 0.2, 0.09, 0.26, 0.09, "#5a3344"); box(w * 0.22, h + w * 0.55 + 0.14, -d * 0.2, 0.12, 0.04, 0.12, SNOW);
  };
  shop(0.5, 36, 0.42, 0.62, 0.62, "#6b3b4e", "#c23a3f", 1); shop(-0.32, 31, 0.3, 0.62, 0.66, "#41508e", "#2f6644", 2); shop(1.0, 60, 0.5, 0.36, 0.38, "#4c5c9c", "#2f6644", 3); shop(1.3, 86, 0.45, 0.24, 0.25, "#6b3b4e", "#d0342f", 4);
  shop(2.72, 52, -0.4, 0.46, 0.46, "#5c4468", "#4568b8", 5); shop(2.3, 78, -0.4, 0.28, 0.28, "#41508e", "#c23a3f", 6); shop(3.75, 40, -0.3, 0.6, 0.6, "#6b3b4e", "#2f6644", 7);

  // Street lamps, each with its halo and reflection
  for (const [fx, far, s] of [[0.98, 32, 1], [1.27, 52, 0.62], [2.42, 34, 0.95], [2.1, 60, 0.55], [1.48, 84, 0.4], [3.35, 27, 1.15]] as const) {
    const g = stage(fx, far), dark = "#15183a", box = (y: number, w: number, h: number, c: string, look = {}) => kit.box([0, y * s, 0], [w * s, h * s, w * s], c, look, undefined, g); box(0.32, 0.028, 0.64, dark); box(0.04, 0.075, 0.08, dark); box(0.58, 0.075, 0.02, dark); box(0.71, 0.1, 0.13, "#ffe9a0", { glow: 1 }); box(0.71, 0.03, 0.13, "#fffaea", { glow: 1 }); box(0.785, 0.14, 0.025, dark); box(0.81, 0.1, 0.03, SNOW); box(0.63, 0.12, 0.022, dark); halo(g, 0.71 * s, 0.34 * s, 0.38, 0.1); halo(g, 0.71 * s, 0.17 * s, 0.35, 0.12); mirror(fx, far, 0.09 * s, "#efb468", 0.4 * s);
  }
  mirror(0.72, 36, 0.24, "#e2843a", 0.2); mirror(2.55, 50, 0.16, "#e2843a", 0.2);

  // Pines, each tier a dark skirt under a cap of snow
  const pine = (fx: number, far: number, h: number, seed: number) => { const g = stage(fx, far); kit.box([0, 0.05, 0], [0.05, 0.12, 0.05], "#2b2140", {}, undefined, g); range(5).forEach((i) => { const y = h * (0.16 + i * 0.17), r = h * (0.3 - i * 0.048), tall = h * 0.27, x = (rnd(i, seed) - 0.5) * 0.02; const a = kit.cone([x, y + tall / 2, 0], r, tall, i % 2 ? "#1d3a6e" : "#18305f", {}, 9), b = kit.cone([x - r * 0.1, y + tall * 0.66, r * 0.2], r * 0.76, tall * 0.74, i % 2 ? "#a3c1ee" : SNOW, {}, 8), c = kit.cone([x + r * 0.3, y + tall * 0.6, r * 0.3], r * 0.46, tall * 0.6, "#6f94d8", {}, 7); g.add(a, b, c); }); };
  pine(2.62, 29, 1.05, 1); pine(3.02, 33, 1.3, 2); pine(3.3, 45, 1.0, 3); pine(0.12, 48, 0.95, 4); pine(0.86, 74, 0.42, 5); pine(2.45, 66, 0.5, 6); pine(1.75, 62, 0.62, 7); pine(1.95, 48, 0.86, 8); pine(1.62, 90, 0.36, 9); pine(4.1, 27, 1.5, 10);

  // Bare branches close to the glass, snow lying along the top of each
  const twig = new Group(), twigs = new Kit(true); twig.add(twigs.group); kit.group.add(twig);
  const grow = (a: Vector3, angle: number, len: number, r: number, deep: number, seed: number) => {
    const b = a.clone().add(new Vector3(Math.cos(angle) * len, Math.sin(angle) * len, 0)); twigs.bar(a, b, r, "#1a1838", {}, r * 0.72); const up = new Vector3(0, r * 0.95, 0.03); twigs.bar(a.clone().add(up), b.clone().add(up), r * 0.72, deep % 2 ? SNOW : "#ffffff", {}, r * 0.5);
    if (deep) for (const s of [-1, 1]) grow(a.clone().lerp(b, s > 0 ? 1 : 0.6), angle + s * (0.28 + rnd(seed, deep) * 0.42), len * (0.6 + rnd(seed, deep + 3) * 0.2), r * 0.66, deep - 1, seed * 2 + (s > 0 ? 1 : 0));
  };
  grow(new Vector3(0.1, 3.35, -11), -0.12, 0.62, 0.04, 4, 1); grow(new Vector3(0.05, 2.75, -11), 0.32, 0.4, 0.032, 3, 3); grow(new Vector3(4.6, 3.3, -11), 3.3, 0.75, 0.045, 4, 5);

  world.add(kit.finish()); world.traverse((o) => { o.castShadow = o.receiveShadow = false; });

  // Falling snow: far dust, middle flakes, and a few large ones just outside the glass
  const layers = [{ n: 220, s: 0.066, z: -46, d: 20, w: 36, v: 1.5, h: 22 }, { n: 130, s: 0.036, z: -20, d: 5, w: 17, v: 0.8, h: 9 }, { n: 44, s: 0.04, z: -10.8, d: 0.5, w: 9, v: 0.55, h: 5 }].map((l, i) => ({ ...l, i, m: flecks(l.n, l.s * (i ? 1 : 2), i ? "#ffffff" : "#a3c1ee") })), M = new Matrix4(); for (const l of layers) world.add(l.m);
  return { world, update(t: number) { for (const { n, z, d, w, v, h, m, i } of layers) { for (let k = 0; k < n; k++) { M.makeTranslation(w * 0.16 + (rnd(k, i + 1) - 0.5) * w + Math.sin(t * 0.6 + k) * 0.03 * h, EYE + h * 0.55 - ((rnd(k, i + 2) * h + t * v * (0.7 + rnd(k, i + 3) * 0.6)) % h), z - rnd(k, i + 4) * d); m.setMatrixAt(k, M); } m.instanceMatrix.needsUpdate = true; } } };
}
