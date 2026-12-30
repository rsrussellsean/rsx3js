/**
 * Outside the window. `near` is the real garden standing on the base of the box: pines, lamps, bushes, a branch.
 * `far` is the village behind it, which only lines up from the close-up: each piece is placed by where it appears
 * in that picture (metres on the back wall) and how far off it stands.
 */
import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, ExtrudeGeometry, Shape, Vector2, Vector3 } from "three";
import { EYE, ROOM } from "./camera";
import { art, flecks, Kit, range, rnd, tone, type Work } from "./kit";

export interface Garden { near: Group; far: Group; base: Group; halos: Mesh[]; update(t: number): void }

const SNOW = "#d3e4fa", SHADE = "#8db0e6", GOLD = "#ffd06a", AMBER = "#ffab45", FRAME = "#3a2030";
/** The snowy strip outside the window wall. */
export const BASE = { x0: -3.4, x1: ROOM.w + 1.3, z0: -3.3, z1: ROOM.d + 1.6 } as const;
/** How much of each front corner is cut away. */
const CUT = 1.95;
export const GARDEN = { x0: -3.2, x1: -0.18, z0: -3.1, z1: ROOM.d + 0.2 } as const;

function gable(w: number, h: number, d: number) {
  const a = -w / 2, b = w / 2, f = d / 2, k = -d / 2, g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array([a, 0, f, b, 0, f, 0, h, f, a, 0, k, 0, h, k, b, 0, k, a, 0, f, 0, h, f, 0, h, k, a, 0, f, 0, h, k, a, 0, k, b, 0, f, b, 0, k, 0, h, k, b, 0, f, 0, h, k, 0, h, f]), 3)); g.computeVertexNormals(); return g;
}
let round: ReturnType<typeof art> | null = null;
/** A disc that fades in steps, for halos. */
export const disc = () => (round ??= art(48, 48, (dot) => { for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const r = Math.hypot(x - 23.5, y - 23.5); dot(x, y, 1, 1, r < 10 ? "#ffffff" : r < 16 ? "#999999" : r < 23 ? "#444444" : "#000000"); } }));

/** Over a thousand small pieces, so it can be grown in steps. */
export function* growGarden(): Work<Garden> {
  const near = new Group(), far = new Group(), kit = new Kit(true), yard = new Kit(true);
  const halos: Mesh[] = [], halo = (x: number, y: number, z: number, r: number, o: number, front: number, home = near) => { const m = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({ color: "#ff9a35", alphaMap: disc(), transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.userData = { unlined: true, at: m.position.clone(), front }; halos.push(m); home.add(m); };
  /** Stand something at picture position `fx`, `away` metres from the eye; its units are picture metres. */
  const stage = (fx: number, away: number, turn = 0) => { const g = new Group(), k = away / EYE.z; g.position.set(EYE.x + (fx - EYE.x) * k, 0, EYE.z - away); g.scale.setScalar(k); g.rotation.y = turn; kit.group.add(g); return g; };

  // ---- Far: sky, hills, village
  const bands = ["#081454", "#0b1a66", "#0f2278", "#152c8a", "#1d3a9c"], sky = new Mesh(new PlaneGeometry(130, 74), new MeshBasicMaterial({ map: art(520, 296, (dot) => { bands.forEach((c, i) => dot(0, i * 40, 520, i === 4 ? 140 : 40, c)); for (let i = 1; i < 5; i++) for (let x = 0; x < 520; x++) for (let y = -3; y < 3; y++) if ((x + y) % 2 === 0) dot(x, i * 40 + y, 1, 1, bands[y < 0 ? i : i - 1]); }) }));
  sky.position.set(EYE.x + (-1.4 - EYE.x) * 13, 30, EYE.z - 260); sky.userData.unlined = true; kit.group.add(sky);
  kit.box([-203, -0.35, -120], [400, 0.1, 236], "#6f94d8", { glow: 0.01 });
  range(9).forEach((i) => { const g = stage(-3.4 + i * 0.5, 170 + (i % 2) * 14), m = kit.ball([0, 0.02, 0], 0.55, i % 2 ? "#2c4594" : "#4568b8"); g.add(m); m.scale.set(1.1, 0.5 + rnd(i, 3) * 0.3, 0.3); });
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
  shop(-1.02, 62, 0.5, 0.52, 0.46, "#6b4a44", "#2f6644", 1); yield; shop(-0.36, 74, 0.35, 0.46, 0.4, "#5d4a58", "#c23a3f", 2); yield; shop(-1.75, 92, 0.5, 0.34, 0.3, "#41508e", "#2f6644", 3); yield; shop(-2.35, 84, 0.5, 0.36, 0.3, "#6b4a44", "#d0342f", 4); yield;
  { const g = stage(-1.02, 110), box = (x: number, y: number, z: number, a: number, b: number, c: number, color: string, look = {}) => kit.box([x, y, z], [a, b, c], color, look, undefined, g); box(0, 0.45, 0, 0.17, 0.9, 0.14, "#4a4470"); g.add(kit.cone([0, 1.16, 0], 0.13, 0.52, SHADE, {}, 4)); box(0, 0.76, 0.08, 0.05, 0.14, 0.01, GOLD, { glow: 1 }); box(0, 0.9, 0, 0.22, 0.03, 0.18, SNOW); }
  range(16).forEach((i) => { const g = stage(-3.1 + i * 0.22, 52 + rnd(i, 1) * 8), m = kit.ball([0, 0.02, 0], 0.17 + rnd(i, 2) * 0.09, i % 3 ? SHADE : "#4568b8"); g.add(m); m.scale.y = 0.6; });

  // ---- Near: the garden on the base
  const wide = GARDEN.x1 - GARDEN.x0, deep = GARDEN.z1 - GARDEN.z0; yard.box([(GARDEN.x0 + GARDEN.x1) / 2, -0.05, (GARDEN.z0 + GARDEN.z1) / 2], [wide, 0.1, deep], SNOW, { glow: 0.01 });
  /** Boughs droop in tiers; every tuft is a dark needle clump under a lit cap of snow. */
  const pine = (x: number, z: number, h: number, seed: number) => {
    yard.rod([x, 0.12, z], 0.06, 0.26, "#2b2140"); const tiers = 8;
    range(tiers).forEach((i) => { const v = i / (tiers - 1), y = h * (0.1 + v * 0.78), r = h * 0.29 * (1 - v * 0.86), n = Math.max(5, Math.round(17 * (1 - v * 0.65))); yard.cone([x, y + h * 0.06, z], r * 0.95, h * 0.17, i % 2 ? "#1d2f74" : "#15225c", {}, 10);
      // Two rings of tufts: a drooping outer one and a higher inner one, each cap sitting on its own shadow
      for (const ring of [0, 1]) range(n - ring * 3).forEach((k) => { const a = ((k + (i + ring) * 0.37) / (n - ring * 3)) * Math.PI * 2, j = rnd(i * 40 + k + ring * 20, seed), q = r * (ring ? 0.58 : 0.95), py = y + (ring ? h * 0.045 : -r * 0.12) + (j - 0.5) * h * 0.022, s = h * 0.03 * (1.2 - v * 0.5) * (0.8 + j * 0.5), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; const low = yard.ball([px, py - s * 0.75, pz], s, j > 0.5 ? "#2c4594" : "#4568b8"), cap = yard.ball([px, py, pz], s, j > 0.55 ? "#ffffff" : j > 0.25 ? SNOW : "#a3c1ee"); low.scale.set(1.35, 0.8, 1.35); cap.scale.set(1.35, 0.62, 1.35); }); });
    yard.cone([x, h * 0.95, z], h * 0.04, h * 0.14, "#ffffff", {}, 7);
  };
  pine(-1.75, -0.2, 3.1, 1); yield; pine(-2.5, 1.2, 2.7, 2); yield; pine(-0.95, -1.6, 2.2, 3); yield; pine(-2.3, 4.4, 2.5, 4); yield; pine(-1.5, 6.4, 1.9, 5); yield;
  range(18).forEach((i) => { const m = yard.ball([-0.6 - rnd(i, 1) * 2.4, 0.04, GARDEN.z0 + 0.3 + rnd(i, 2) * (deep - 0.6)], 0.2 + rnd(i, 3) * 0.2, i % 3 ? SNOW : "#a3c1ee"); m.scale.set(1.3, 0.65, 1.1); });
  const kit2 = (g: Group, s: number, to: Kit) => to.box([0, 1.385 * s, 0], [0.09 * s, 0.12 * s, 0.18 * s], "#fff1b8", { glow: 1 }, undefined, g);
  const lamp = (x: number, z: number, s: number, to = yard, home = near) => { const g = new Group(), dark = "#15183a", box = (y: number, w: number, h: number, c: string, look = {}) => to.box([0, y * s, 0], [w * s, h * s, w * s], c, look, undefined, g); g.position.set(x, 0, z); g.scale.set(0.58, 1, 0.58); to.group.add(g); box(0.65, 0.05, 1.3, dark); box(0.06, 0.15, 0.12, dark); box(1.26, 0.13, 0.03, dark); box(1.39, 0.16, 0.21, "#ffa63e", { glow: 1 }); kit2(g, s, to); for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) to.box([a * 0.085 * s, 1.39 * s, b * 0.085 * s], [0.022 * s, 0.22 * s, 0.022 * s], dark, {}, undefined, g); box(1.51, 0.23, 0.04, dark); box(1.56, 0.15, 0.05, SNOW); halo(x, 1.39 * s, z, 0.3 * s, 0.35, 0.16, home); halo(x, 1.39 * s, z, 0.17 * s, 0.35, 0.18, home); };
  lamp(-1.05, 1.0, 1.25); yield; lamp(-1.2, 2.5, 1.2); yield; lamp(-0.95, 5.4, 1.2); yield;
  // A bare branch reaching past the glass, snow lying along the top
  const twigs = yard;
  const grow = (a: Vector3, angle: number, len: number, r: number, deep: number, seed: number) => {
    const b = a.clone().add(new Vector3(Math.cos(angle) * len, Math.sin(angle) * len, 0)); twigs.bar(a, b, r, "#1a1838", {}, r * 0.72); const up = new Vector3(0, r * 0.95, 0.03); twigs.bar(a.clone().add(up), b.clone().add(up), r * 0.72, deep % 2 ? SNOW : "#ffffff", {}, r * 0.5);
    if (deep) for (const s of [-1, 1]) grow(a.clone().lerp(b, s > 0 ? 1 : 0.6), angle + s * (0.28 + rnd(seed, deep) * 0.42), len * (0.6 + rnd(seed, deep + 3) * 0.2), r * 0.66, deep - 1, seed * 2 + (s > 0 ? 1 : 0));
  };
  grow(new Vector3(-2.75, 2.25, 2.6), 0.62, 1.0, 0.075, 4, 1); twigs.bar(new Vector3(-2.95, 0, 2.6), new Vector3(-2.75, 2.25, 2.6), 0.13, "#241b3c", {}, 0.08); grow(new Vector3(-2.8, 1.9, 2.6), 0.15, 0.7, 0.05, 3, 3);
  // ---- The base of the box, seen only once the camera leaves the close-up
  const base = new Group(), slab = new Kit(true), { x0, x1, z0, z1 } = BASE, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  const brick = art(120, 40, (dot) => { dot(0, 0, 120, 40, "#7d8198"); for (let r = 0; r < 3; r++) for (let c = -1; c < 4; c++) { const x = c * 40 + (r % 2) * 20, y = r * 14; dot(x, y, 39, 13, ["#7d8198", "#6c7088", "#8c90a6"][(r * 2 + c + 3) % 3]); dot(x, y, 39, 1, "#a4a8ba"); dot(x + 39, y, 1, 14, "#4a4c62"); dot(x, y + 13, 40, 1, "#4a4c62"); } });
  // The base is a slab with its two front corners cut away
  const outline = (grow: number): [number, number][] => { const l = x0 - grow, r = x1 + grow, b = z0 - grow, f = z1 + grow, k = grow * 0.42; return [[l + 1, b], [r - 1, b], [r, b + 1], [r, f - CUT - k], [r - CUT - k, f], [l + CUT + k, f], [l, f - CUT - k], [l, b + 1]]; };
  const plate = (points: [number, number][], y: number, h: number, c: string, map?: ReturnType<typeof art>) => { const g = new ExtrudeGeometry(new Shape(points.map(([x, z]) => new Vector2(x, -z))), { depth: h, bevelEnabled: false }); if (map) { const uv = g.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 0.533); } slab.mesh(g, c, [0, y, 0], map ? { map } : {}, [-Math.PI / 2, 0, 0]); };
  plate(outline(0), -0.57, 0.46, "#ffffff", brick); plate(outline(0.06), -0.135, 0.09, "#9498ac"); plate(outline(-0.1), -0.64, 0.08, "#2b2c3c");
  plate([[x0 + 0.02, z0 + 1], [x0 + 1, z0 + 0.02], [GARDEN.x1, z0 + 0.02], [GARDEN.x1, z1 - 0.02], [x0 + CUT, z1 - 0.02], [x0 + 0.02, z1 - CUT]], -0.09, 0.09, SNOW); // snow over the whole window side
  for (const [x, z, w, d] of [[ROOM.w / 2 - 0.09, ROOM.d + 0.03, ROOM.w + 0.2, 0.06], [ROOM.w + 0.03, ROOM.d / 2 - 0.1, 0.06, ROOM.d + 0.3]]) slab.box([x, -0.03, z], [w, 0.09, d], "#5e3a2a");
  // Paving round the two open sides, with snow drifted along its outer edge
  range(15).forEach((i) => slab.box([0.35 + i * 0.7, -0.035, ROOM.d + 0.7], [0.66, 0.03, 1.2], i % 2 ? "#8c90a6" : "#7d8198")); range(11).forEach((i) => slab.box([ROOM.w + 0.4, -0.035, 0.05 + i * 0.78], [0.56, 0.03, 0.74], i % 2 ? "#7d8198" : "#8c90a6"));
  const drift = (x: number, z: number, i: number, r: number) => { const m = slab.ball([x, -0.03, z], r * (0.75 + rnd(i, 31) * 0.6), i % 4 ? SNOW : "#a3c1ee"); m.scale.set(1.35, 0.5, 1.35); };
  const rim = outline(-0.12); rim.forEach(([ax, az], e) => { const [bx, bz] = rim[(e + 1) % rim.length], n = Math.round(Math.hypot(bx - ax, bz - az) / 0.3); range(n).forEach((i) => drift(ax + ((bx - ax) * i) / n + (rnd(i, e + 32) - 0.5) * 0.08, az + ((bz - az) * i) / n + (rnd(i, e + 40) - 0.5) * 0.08, i + e, 0.19)); });
  // Clipped bushes in wooden planters, one each side of the way in
  const planter = (x: number, z: number, w: number) => { slab.box([x, 0.12, z], [w, 0.28, 0.34], "#7a4e34"); slab.box([x, 0.27, z], [w + 0.05, 0.05, 0.39], "#a5683e"); range(Math.round(w * 9)).forEach((i) => { const px = x - w / 2 + 0.08 + rnd(i, x + 9) * (w - 0.16), pz = z + (rnd(i, x + 10) - 0.5) * 0.22, py = 0.36 + rnd(i, x + 11) * 0.1; const b = slab.ball([px, py, pz], 0.11, i % 2 ? "#2f6644" : "#4b8f42"); b.scale.y = 0.85; if (i % 2) { const c = slab.ball([px, py + 0.08, pz], 0.085, SNOW); c.scale.y = 0.5; } else slab.berry(new Vector3(px + 0.05, py + 0.04, pz + 0.09), 0.026); }); };
  planter(2.16, ROOM.d + 0.72, 1.75); yield; planter(5.76, ROOM.d + 0.72, 1.75); yield;
  // Snowy shrubs, bare berry bushes and stones, thickest at the cut corners
  const shrub = (x: number, z: number, r: number, seed: number) => range(Math.round(r * 60)).forEach((i) => { const a = i * 2.4, v = i / (r * 60), q = r * Math.sqrt(1 - v * v) * 0.95, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, py = v * r * 1.25 + 0.05, s = r * 0.26 * (0.8 + rnd(i, seed) * 0.4); slab.ball([px, py, pz], s, i % 3 ? "#24553a" : "#2f6b3c"); if (rnd(i, seed + 1) > 0.34) { const c = slab.ball([px, py + s * 0.55, pz], s * 0.92, i % 4 ? "#ffffff" : SNOW); c.scale.y = 0.55; } else if (i % 2) slab.berry(new Vector3(px + Math.cos(a) * s, py, pz + Math.sin(a) * s), 0.03); });
  const twiggy = (x: number, z: number, h: number, seed: number) => range(7).forEach((i) => { const a = i * 0.9 + seed, lean = 0.18 + rnd(i, seed) * 0.3, foot = new Vector3(x, 0, z), tip = new Vector3(x + Math.cos(a) * h * lean, h * (0.7 + rnd(i, seed + 1) * 0.3), z + Math.sin(a) * h * lean); slab.bar(foot, tip, 0.022, "#5a3240", {}, 0.012); range(4).forEach((k) => { const at = foot.clone().lerp(tip, 0.45 + k * 0.18), out = at.clone().add(new Vector3(Math.cos(a + k * 2) * 0.13, 0.1, Math.sin(a + k * 2) * 0.13)); slab.bar(at, out, 0.012, "#7a4450", {}, 0.008); slab.ball([out.x, out.y, out.z], 0.032, k % 2 ? "#ffffff" : "#d0342f"); }); });
  const stone = (x: number, z: number, r: number) => { const m = slab.ball([x, r * 0.3, z], r, "#4a4c62"); m.scale.set(1.25, 0.8, 1); const c = slab.ball([x, r * 0.72, z], r * 0.92, SNOW); c.scale.set(1.2, 0.5, 0.95); };
  const F = ROOM.d; yield; shrub(-0.75, F + 0.25, 0.42, 21); yield; twiggy(-1.35, F - 0.25, 0.95, 3); yield; stone(0.95, F + 1.15, 0.26); yield; twiggy(-0.25, F + 0.95, 1.0, 5); yield; shrub(10.6, F + 0.75, 0.62, 25); yield; twiggy(9.55, F + 0.85, 1.1, 7); yield; twiggy(11.55, F + 0.1, 0.9, 9); yield; stone(9.95, F + 1.1, 0.24); yield;
  const glow = new Mesh(new PlaneGeometry(36, 32), new MeshBasicMaterial({ color: "#2c4594", alphaMap: disc(), transparent: true, opacity: 0.55, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.set(mx, -0.66, mz); glow.userData.unlined = true;
  lamp(-1.0, F - 0.9, 1.45); yield; lamp(0.35, F + 0.75, 1.3, slab, base); yield; lamp(9.15, F + 0.6, 1.3, slab, base); yield;
  // Trees rising behind the back wall
  pine(0.9, -2.0, 4.6, 11); yield; pine(3.7, -1.95, 4.9, 12); yield; pine(4.9, -2.2, 3.9, 13); yield; pine(8.4, -1.95, 4.9, 14); yield; pine(9.8, -2.1, 4.1, 15); yield; pine(11.7, -1.6, 3.2, 16); yield; pine(-2.75, -1.7, 3.5, 17); yield; pine(-2.7, 6.6, 2.3, 18); yield;
  const bare = (x: number, z: number, h: number, seed: number) => { twigs.bar(new Vector3(x, 0, z), new Vector3(x + 0.08, h, z), 0.13, "#241b3c", {}, 0.09); for (const s of [-1, 1]) grow(new Vector3(x + 0.08, h - 0.05, z), Math.PI / 2 + s * 0.42, 0.85, 0.08, 3, seed + s); };
  bare(6.7, -1.9, 3.6, 5); yield; bare(11.5, -2.3, 3.5, 9); yield; bare(2.2, -2.3, 3.7, 12); yield;
  slab.box([(GARDEN.x1 + x1) / 2, -0.045, (z0 - 0.2) / 2], [x1 - GARDEN.x1, 0.09, -z0 - 0.24], SNOW);
  base.add(yield* slab.finishing(), glow); near.add(base);
  near.add(yield* yard.finishing()); far.add(yield* kit.finishing()); for (const w of [near, far]) w.traverse((o) => { o.castShadow = o.receiveShadow = false; });

  // Snow falls over the garden only; the far layer belongs to the village
  const layers = [{ to: near, n: 150, s: 0.034, x0: 0, x1: ROOM.w + 1, z0: GARDEN.z0, z1: -0.4, h: 5.6, v: 0.5 }, { to: near, n: 190, s: 0.034, x0: GARDEN.x0, x1: GARDEN.x1 - 0.1, z0: GARDEN.z0, z1: GARDEN.z1, h: 4.6, v: 0.5 }, { to: far, n: 200, s: 0.07, x0: -30, x1: -4, z0: -30, z1: -12, h: 13, v: 1 }].map((l, i) => ({ ...l, i, m: flecks(l.n, l.s, "#ffffff") })), M = new Matrix4(); for (const l of layers) l.to.add(l.m);
  return { near, far, base, halos, update(t: number) { for (const { n, x0, x1, z0, z1, h, v, m, i } of layers) { for (let k = 0; k < n; k++) { M.makeTranslation(x0 + rnd(k, i + 1) * (x1 - x0) + Math.sin(t * 0.6 + k) * 0.05, h - ((rnd(k, i + 2) * h + t * v * (0.7 + rnd(k, i + 3) * 0.6)) % h), z0 + rnd(k, i + 4) * (z1 - z0)); m.setMatrixAt(k, M); } m.instanceMatrix.needsUpdate = true; } } };
}
