/** The café as a real room with two walls: window wall x = 0, back wall z = 0, open to the front and right. The fireplace corner is behind him in the close-up. */
import { AdditiveBlending, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Path, PlaneGeometry, PointLight, Shape, Vector2, Vector3, type Texture } from "three";
import { ROOM } from "./camera";
import { disc } from "./garden";
import { buildParlour } from "./parlour";
import { TABLES } from "./perches";
import type { Moving } from "./replies";
import { art, boards, flecks, GREENS, Kit, range, rnd, type At } from "./kit";

/** Every table is one size: top height, width, depth. His seat, and the coffee you can click. */
export const TABLE = 0.62, WIDE = 1.12, DEEP = 0.8, SEAT: At = [0.85, 0, 5.2], FACING = -0.52, CUP: At = [1.2, 0.6, 5.62];
/** The framed board on the back wall, between the fireplace and the piano. The live form sits on it. */
export const BOARD = { x: 3.96, y: 1.705, z: 0.2, w: 2.62, h: 2.97 } as const;

const WALL = ["#64402f", "#7e5439", "#553429", "#2b1a18"] as const, OAK = ["#b87f48", "#dba862", "#9c683c", "#6a422c"] as const, FLOOR = ["#8a5838", "#b07a48", "#734830", "#3c241e"] as const;
const BRICK = ["#93593f", "#7e4a36", "#a56a48", "#885039"], BERRY = "#d0342f", white = "#ffffff", TRIM = "#5c3828", DARK = "#46291f", EDGE = "#d09a5e", IRON = "#26222e", BRASS = "#e0a03c", WOOD = "#8c5638", LEATHER = "#b0703a";

export function buildRoom() {
  const kit = new Kit(), world = new Group(), wall = boards(WALL, 13), oak = boards(OAK, 11, false, 4), floor = boards(FLOOR, 14, false, 7), { w: W, d: D, h: H } = ROOM, halos: Mesh[] = [];
  /** A soft amber glow that always faces the camera. */
  const halo = (x: number, y: number, z: number, size: number, o: number, front = 0.12) => { const m = new Mesh(new PlaneGeometry(size, size), new MeshBasicMaterial({ color: "#ff9a3c", alphaMap: disc(), transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false })); m.userData = { unlined: true, o, at: new Vector3(x, y, z), front }; halos.push(m); world.add(m); };
  const lit = (m: Mesh) => { m.castShadow = false; m.userData.unlined = true; return m; };

  // ---- Shell
  kit.box([W / 2, -0.05, D / 2], [W, 0.1, D], white, { map: floor, rough: 0.5 });
  kit.box([W / 2 - 0.1, H / 2, -0.1], [W + 0.2, H, 0.2], white, { map: wall }); kit.box([W / 2, 0.09, 0.02], [W, 0.18, 0.05], DARK); kit.box([W / 2, 0.19, 0.03], [W, 0.02, 0.05], "#7a4e34");
  // Window wall: planks to the sill, then posts and rails
  kit.box([-0.1, 0.36, D / 2], [0.2, 0.72, D], white, { map: wall }); kit.box([0.02, 0.07, D / 2], [0.05, 0.14, D], DARK); kit.box([0.02, 0.75, D / 2], [0.28, 0.08, D], white, { map: oak }); kit.box([0.17, 0.75, D / 2], [0.02, 0.09, D], EDGE);
  for (const z of [0.08, 1.45, 2.8, 4.15, 5.5, 6.85, D - 0.08]) { kit.box([-0.06, 2.25, z], [0.09, 3.0, 0.12], TRIM); kit.box([-0.02, 2.25, z + 0.055], [0.025, 3.0, 0.02], "#8a5638"); }
  kit.box([-0.06, 3.0, D / 2], [0.1, 0.11, D], TRIM); kit.box([-0.01, 3.05, D / 2], [0.03, 0.03, D], "#8a5638"); kit.box([-0.1, H - 0.09, D / 2], [0.2, 0.18, D], TRIM);
  kit.box([-0.17, 3.08, D / 2], [0.07, 0.05, D], "#e6f2fb", { glow: 0.3 }); kit.box([-0.17, 0.81, D / 2], [0.07, 0.06, D], "#e6f2fb", { glow: 0.3 });
  // Wall tops and the two free ends, seen in the box view
  kit.box([W / 2 - 0.1, H + 0.05, -0.1], [W + 0.34, 0.1, 0.34], "#6a422c"); kit.box([-0.1, H + 0.05, D / 2], [0.34, 0.1, D + 0.14], "#6a422c"); kit.box([W / 2 - 0.1, H + 0.11, -0.13], [W + 0.2, 0.05, 0.22], "#e6f2fb", { glow: 0.2 }); kit.box([-0.13, H + 0.11, D / 2], [0.22, 0.05, D], "#e6f2fb", { glow: 0.2 });
  kit.box([W + 0.03, H / 2, -0.1], [0.08, H, 0.28], "#6a422c"); kit.box([-0.1, H / 2, D + 0.02], [0.28, H, 0.08], "#6a422c");

  // ---- Small things
  const candle = (x: number, y: number, z: number, s = 1) => { kit.rod([x, y + 0.012, z], 0.075 * s, 0.024, "#8a5638"); lit(kit.rod([x, y + 0.085 * s, z], 0.058 * s, 0.13 * s, "#ffa63e", { glow: 1 })); lit(kit.rod([x, y + 0.1 * s, z], 0.03 * s, 0.13 * s, "#fff1b8", { glow: 1.6 })); halo(x, y + 0.1 * s, z, 0.42 * s, 0.4); };
  const stick = (x: number, y: number, z: number, h: number) => { kit.rod([x, y + 0.015, z], 0.06, 0.03, BRASS); kit.rod([x, y + h / 2, z], 0.034, h, "#fff1d6"); lit(kit.cone([x, y + h + 0.045, z], 0.022, 0.09, "#ffd98a", { glow: 2 }, 8)); halo(x, y + h + 0.05, z, 0.3, 0.5); };
  const book = (x: number, y: number, z: number, turn: number, c: string, s = 1) => { kit.box([x, y + 0.03, z], [0.26 * s, 0.05, 0.19 * s], "#fff1d6", undefined, [0, turn, 0]); kit.box([x, y + 0.06, z], [0.28 * s, 0.014, 0.21 * s], c, undefined, [0, turn, 0]); kit.box([x, y + 0.006, z], [0.28 * s, 0.012, 0.21 * s], c, undefined, [0, turn, 0]); };
  const mug = (x: number, y: number, z: number) => { kit.rod([x, y + 0.01, z], 0.085, 0.018, "#e8dcc8", undefined, 0.1); kit.rod([x, y + 0.07, z], 0.045, 0.1, "#fff6e4", { rough: 0.4 }, 0.06); kit.rod([x, y + 0.118, z], 0.05, 0.008, "#5a3020"); kit.ring([x + 0.068, y + 0.07, z], 0.028, 0.01, "#fff6e4"); };
  /** Blossoms or berries on thin stems in a small white vase. */
  const flowers = (x: number, y: number, z: number, tones: string[], s = 1, tall = 0.3) => { kit.rod([x, y + 0.07 * s, z], 0.05 * s, 0.14 * s, "#f1e4cf", { rough: 0.4 }, 0.035 * s); range(17).forEach((i) => { const a = i * 2.4, r = 0.16 * s * Math.sqrt((i + 0.5) / 17), top = new Vector3(x + Math.cos(a) * r, y + (tall - r * 0.5 + rnd(i, 51) * 0.05) * s, z + Math.sin(a) * r); if (i % 2) kit.bar(new Vector3(x, y + 0.12 * s, z), top, 0.007, "#5a7a3a"); kit.ball([top.x, top.y, top.z], (0.034 + rnd(i, 52) * 0.014) * s, tones[i % tones.length]); if (i % 4 === 0) kit.leaf(new Vector3(top.x, top.y - 0.07 * s, top.z), new Vector3(Math.cos(a), 0.2, Math.sin(a)), 0.09 * s, GREENS[i % 3]); }); };
  /** The pieces that answer the cat. A posy is a table's flowers, free to wobble on their foot. */
  const moving: Partial<Moving> & { flowers: Group[] } = { flowers: [] }, posy = (n: number, y: number, tones: string[], s = 1, tall = 0.3) => { const [x, z] = TABLES[n], { whole, pivot } = kit.part([x, y, z], () => flowers(x, y, z, tones, s, tall)); world.add(whole); moving.flowers[n] = pivot; };
  /** A brass lantern hung from the wall on a short arm. */
  const lantern = (x: number, y: number, z = 0.36) => { kit.box([x, y + 0.46, z / 2], [0.035, 0.035, z], IRON); kit.rod([x, y + 0.38, z], 0.01, 0.16, IRON); kit.cone([x, y + 0.26, z], 0.17, 0.13, "#a8702c", { rough: 0.5 }, 4).rotation.y = Math.PI / 4; lit(kit.box([x, y, z], [0.19, 0.36, 0.19], "#ffa63e", { glow: 1.1 })); lit(kit.box([x, y - 0.03, z], [0.1, 0.22, 0.194], "#fff1b8", { glow: 2 })); lit(kit.box([x, y - 0.03, z], [0.194, 0.22, 0.1], "#fff1b8", { glow: 2 })); for (const a of [-1, 1]) for (const b of [-1, 1]) lit(kit.box([x + a * 0.1, y, z + b * 0.1], [0.026, 0.38, 0.026], "#6a4420")); kit.box([x, y - 0.2, z], [0.25, 0.04, 0.25], "#a8702c", { rough: 0.5 }); halo(x, y, z, 1.15, 0.75, 0.2); };
  const ivy = (path: [number, number][], n: number, seed: number, spread: number, z = 0.08) => { for (let i = 0; i < n; i++) { const f = (i / n) * (path.length - 1), k = Math.floor(f), u = f - k, a = path[k], b = path[k + 1]; const x = a[0] + (b[0] - a[0]) * u + (rnd(i, seed) - 0.5) * spread, y = a[1] + (b[1] - a[1]) * u + (rnd(i, seed + 1) - 0.5) * spread, c = GREENS[Math.floor(rnd(i, seed + 2) * 3.99)], s = 0.125 + rnd(i, seed + 3) * 0.05, at = new Vector3(x, y, z + rnd(i, seed + 4) * 0.1), turn = (rnd(i, seed + 5) - 0.5) * 1.1; for (const q of [-0.85, 0, 0.85]) kit.leaf(at, new Vector3(Math.sin(turn + q), -Math.cos(turn + q), 0.22), q ? s * 0.8 : s, c); } };

  // ---- Fireplace: brick with an arched mouth, an oak mantel, a chimney and a snowy painting
  const fx = 1.5, fw = 1.7, fh = 1.42, deep = 0.52, brick = art(60, 36, (dot) => { dot(0, 0, 60, 36, "#4a2c24"); range(6).forEach((r) => range(5).forEach((c) => { const x = c * 15 - (r % 2) * 7, i = r * 5 + (c % 4); dot(x, r * 6, 14, 5, BRICK[Math.floor(rnd(i, 61) * 4)]); dot(x, r * 6, 14, 1, "#bd8460"); })); });
  const grained = (g: ExtrudeGeometry) => { const uv = g.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.25, uv.getY(i) * 2.083); return g; };
  { const front = new Shape([[-fw / 2, 0], [fw / 2, 0], [fw / 2, fh], [-fw / 2, fh]].map(([x, y]) => new Vector2(x, y))), mouth = new Path(); mouth.moveTo(-0.5, 0.14); mouth.lineTo(-0.5, 0.72); mouth.absellipse(0, 0.72, 0.5, 0.36, Math.PI, 0, true); mouth.lineTo(0.5, 0.14); mouth.lineTo(-0.5, 0.14); front.holes.push(mouth);
    const f = grained(new ExtrudeGeometry(front, { depth: deep - 0.06, bevelEnabled: false, curveSegments: 14 })); kit.mesh(f, white, [fx, 0, 0.06], { map: brick });
    kit.box([fx, 0.6, 0.03], [1.1, 1.1, 0.04], "#2a1210"); kit.box([fx, 0.15, 0.3], [1.0, 0.02, 0.5], "#3a1c16");
    // Arch stones, hearth and mantel
    range(13).forEach((i) => { const a = Math.PI * (i / 12); kit.box([fx + Math.cos(a) * 0.57, 0.72 + Math.sin(a) * 0.43, deep + 0.005], [0.115, 0.15, 0.05], i % 2 ? "#bd8460" : "#96583e", undefined, [0, 0, a - Math.PI / 2]); });
    kit.box([fx, 0.05, deep + 0.14], [fw + 0.16, 0.1, 0.34], "#8a5a4c"); kit.box([fx, 0.105, deep + 0.14], [fw + 0.18, 0.02, 0.36], "#b07a62");
    kit.box([fx, fh + 0.05, 0.31], [fw + 0.26, 0.11, 0.66], white, { map: oak }); kit.box([fx, fh + 0.05, 0.645], [fw + 0.27, 0.115, 0.02], EDGE); kit.box([fx, fh - 0.04, 0.3], [fw + 0.1, 0.07, 0.56], TRIM);
    kit.mesh(grained(new ExtrudeGeometry(new Shape([[0, 0], [0.5, 0], [0.5, H - fh - 0.1], [0, H - fh - 0.1]].map(([x, y]) => new Vector2(x, y))), { depth: 0.24, bevelEnabled: false })), white, [fx - fw / 2 + 0.02, fh + 0.1, 0], { map: brick });
    // Grate and logs
    kit.rod([fx, 0.24, 0.32], 0.06, 0.72, "#6a3a24", undefined, 0.06, [0, 0, Math.PI / 2], 10); kit.rod([fx + 0.03, 0.24, 0.2], 0.06, 0.66, "#4a281c", undefined, 0.06, [0, 0.15, Math.PI / 2], 10); kit.rod([fx, 0.35, 0.26], 0.055, 0.58, "#7a4630", undefined, 0.055, [0, -0.2, Math.PI / 2], 10); kit.box([fx, 0.33, 0.47], [0.82, 0.03, 0.025], IRON); range(7).forEach((i) => kit.box([fx - 0.36 + i * 0.12, 0.27, 0.47], [0.02, 0.2, 0.02], IRON)); }
  stick(fx - 0.73, fh + 0.11, 0.4, 0.2); stick(fx - 0.55, fh + 0.11, 0.44, 0.3); stick(fx - 0.38, fh + 0.11, 0.4, 0.17);
  range(34).forEach((i) => { const u = rnd(i, 71), x = fx + 0.02 + u * 0.82, drop = rnd(i, 72) * (u > 0.35 && u < 0.8 ? 0.42 : 0.16); for (const q of [-0.8, 0, 0.8]) kit.leaf(new Vector3(x, fh + 0.24 - drop, 0.6 + rnd(i, 73) * 0.1), new Vector3(Math.sin(q), -Math.cos(q), 0.25), 0.105, GREENS[i % 4]); });
  const picture = (x: number, y: number, w: number, h: number, map: Texture) => { kit.box([x, y, 0.05], [w, h, 0.05], white, { map }); const uv = kit.group.children.at(-1) as Mesh, g = new PlaneGeometry(w, h); uv.geometry.dispose(); uv.geometry = g; uv.position.z = 0.08; uv.material = new MeshBasicMaterial({ map, color: "#d8cfc4" }); for (const s of [-1, 1]) { kit.box([x + s * (w / 2 + 0.025), y, 0.06], [0.06, h + 0.11, 0.08], "#c98a4e"); kit.box([x, y + s * (h / 2 + 0.025), 0.06], [w + 0.11, 0.06, 0.08], "#c98a4e"); } };
  picture(1.95, 2.36, 0.86, 0.66, art(66, 50, (dot) => { dot(0, 0, 66, 50, "#6f9be0"); dot(0, 0, 66, 10, "#4568b8"); range(66).forEach((x) => { const m = 18 - Math.max(0, 12 - Math.abs(x - 24) * 0.7) - Math.max(0, 9 - Math.abs(x - 46) * 0.8); dot(x, m + 6, 1, 40, "#a3c1ee"); dot(x, m + 6, 1, 5, "#ffffff"); dot(x, 32 + Math.sin(x * 0.12) * 2, 1, 20, "#e6f2fb"); }); for (const [x, h] of [[5, 20], [11, 15], [17, 18], [53, 17], [60, 21]]) range(h).forEach((k) => dot(x - k * 0.24, 40 - h + k, k * 0.48 + 1, 1, k % 4 ? "#2c4594" : "#e6f2fb")); dot(31, 32, 13, 7, "#8a4a34"); dot(29, 29, 17, 4, "#ffffff"); dot(33, 34, 3, 3, "#ffd98a"); dot(39, 34, 3, 3, "#ffd98a"); }));
  // The fire itself: six drawn flames, shown in turn
  const flames = range(6).map((f) => art(40, 30, (dot) => range(40).forEach((x) => { const u = (x - 19.5) / 20, lick = 0.55 + 0.27 * Math.sin(x * 0.62 + f * 1.05) + 0.22 * Math.sin(x * 1.15 - f * 2.1), h = 30 * Math.pow(Math.max(0, 1 - u * u), 0.7) * Math.min(1, lick + 0.2); [["#d8481f", 1], ["#ff7a28", 0.8], ["#ffb33e", 0.56], ["#fff1b8", 0.28]].forEach(([c, k]) => { const q = Math.round(h * (k as number)); dot(x, 30 - q, 1, q, c as string); }); })));
  const fire = new Mesh(new PlaneGeometry(0.82, 0.66), new MeshBasicMaterial({ map: flames[0], transparent: true, alphaTest: 0.5 })); fire.position.set(fx, 0.6, 0.36); fire.userData.unlined = true; world.add(fire); halo(fx, 0.5, 0.5, 1.7, 0.16, 0.1);

  // ---- Leather sofa under the window, facing the rug
  { const z0 = 1.35, z1 = 3.45, mid = (z0 + z1) / 2, len = z1 - z0, dark = "#7e4e2c", hi = "#d99a58";
    kit.box([0.58, 0.2, mid], [0.84, 0.26, len], dark); for (const z of [z0 + 0.1, z1 - 0.1]) for (const x of [0.24, 0.94]) kit.box([x, 0.04, z], [0.07, 0.08, 0.07], IRON);
    const seat = (i: number) => { const z = z0 + 0.24 + (len - 0.48) * (0.25 + i * 0.5); kit.box([0.66, 0.4, z], [0.7, 0.18, (len - 0.52) / 2], LEATHER); kit.rod([1.0, 0.4, z], 0.09, (len - 0.52) / 2, LEATHER, undefined, 0.09, [Math.PI / 2, 0, 0]); kit.box([0.66, 0.495, z], [0.62, 0.012, (len - 0.6) / 2], hi); };
    seat(0); { const { whole, pivot } = kit.part([0, 0, 0], () => seat(1)); world.add(whole); moving.seat = pivot; } // the cat kneads this one
    kit.box([0.32, 0.62, mid], [0.24, 0.62, len - 0.1], LEATHER); kit.rod([0.32, 0.93, mid], 0.14, len - 0.06, LEATHER, undefined, 0.14, [Math.PI / 2, 0, 0]); range(5).forEach((i) => kit.box([0.445, 0.68, z0 + 0.42 + i * ((len - 0.84) / 4)], [0.014, 0.44, 0.025], dark));
    for (const z of [z0 + 0.11, z1 - 0.11]) { kit.box([0.6, 0.4, z], [0.84, 0.44, 0.2], LEATHER); kit.rod([0.6, 0.63, z], 0.13, 0.86, LEATHER, undefined, 0.13, [0, 0, Math.PI / 2]); kit.rod([1.035, 0.63, z], 0.1, 0.02, hi, undefined, 0.1, [0, 0, Math.PI / 2]); }
    kit.box([0.56, 0.68, 1.75], [0.13, 0.38, 0.38], "#8f2036", undefined, [0.1, 0, 0.3]); kit.box([0.6, 0.66, 2.12], [0.13, 0.34, 0.36], "#ecd9b8", undefined, [-0.15, 0, 0.32]);
    kit.box([0.72, 0.775, z1 - 0.11], [0.46, 0.03, 0.29], "#ecd9b8"); kit.box([0.72, 0.52, z1 + 0.035], [0.46, 0.5, 0.025], "#ecd9b8"); range(4).forEach((i) => kit.box([0.72, 0.36 + i * 0.11, z1 + 0.05], [0.46, 0.02, 0.01], "#c9a878")); range(7).forEach((i) => kit.box([0.52 + i * 0.067, 0.24, z1 + 0.036], [0.025, 0.08, 0.02], "#fff1d6")); }

  // ---- Low bookcase between the sofa and him
  { const z0 = 3.72, z1 = 4.66, mid = (z0 + z1) / 2, books = ["#b0342f", "#2f6644", "#3567b0", "#e08a3c", "#fff1d6", "#6a2a3c", "#4b8f42"]; kit.box([0.14, 0.52, mid], [0.03, 1.0, z1 - z0], "#5e3a2a"); for (const z of [z0 + 0.03, mid, z1 - 0.03]) kit.box([0.32, 0.52, z], [0.38, 1.02, 0.05], "#a5683e"); for (const y of [0.05, 0.52, 1.03]) kit.box([0.32, y, mid], [0.4, 0.05, z1 - z0 + (y > 1 ? 0.06 : 0)], y > 1 ? "#c98a4e" : "#a5683e");
    range(2).forEach((r) => range(2).forEach((c) => { let z = z0 + 0.07 + c * (z1 - z0) / 2; const end = z + (z1 - z0) / 2 - 0.12; for (let i = 0; z < end; i++) { const n = i + r * 20 + c * 40, w = 0.045 + rnd(n, 42) * 0.03, h = 0.27 + rnd(n, 43) * 0.12; kit.box([0.34, 0.08 + r * 0.47 + h / 2, z + w / 2], [0.24, h, w - 0.006], books[Math.floor(rnd(n, 44) * books.length)]); z += w; } })); }

  // ---- Rug and low table before the fire
  const rug = art(150, 180, (dot) => { dot(0, 0, 150, 180, "#ecc9a0"); dot(3, 3, 144, 174, "#7a1f33"); dot(8, 8, 134, 164, "#e0a03c"); dot(10, 10, 130, 160, "#a02a3c"); dot(24, 24, 102, 132, "#e0a03c"); dot(26, 26, 98, 128, "#7a1f33"); const gem = (x: number, y: number, r: number, c: string) => range(r * 2 + 1).forEach((k) => { const q = r - Math.abs(k - r); dot(x - q, y - r + k, q * 2 + 1, 1, c); }); range(9).forEach((i) => { for (const y of [17, 163]) { gem(15 + i * 15, y, 4, i % 2 ? "#ffd98a" : "#2c4594"); } }); range(8).forEach((i) => { for (const x of [17, 133]) gem(x, 34 + i * 16, 4, i % 2 ? "#2c4594" : "#ffd98a"); }); gem(75, 90, 40, "#d0342f"); gem(75, 90, 32, "#a02a3c"); gem(75, 90, 22, "#e0a03c"); gem(75, 90, 17, "#7a1f33"); gem(75, 90, 8, "#ffd98a"); for (const [x, y] of [[44, 46], [106, 46], [44, 134], [106, 134]]) { gem(x, y, 12, "#a02a3c"); gem(x, y, 6, "#ffd98a"); } });
  { const m = kit.mesh(new PlaneGeometry(2.1, 2.5), white, [2.45, 0.024, 2.5], { map: rug, rough: 1 }, [-Math.PI / 2, 0, 0]); m.castShadow = false; kit.box([2.45, 0.01, 2.5], [2.1, 0.02, 2.5], "#7a1f33"); range(30).forEach((i) => { for (const z of [1.22, 3.78]) kit.box([1.43 + i * 0.07, 0.012, z], [0.03, 0.012, 0.07], "#ecc9a0"); }); }
  const legsAt = (x: number, z: number, w: number, d: number, h: number, c = WOOD, t = 0.07) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.box([x + a * (w / 2 - t), h / 2, z + b * (d / 2 - t)], [t, h, t], c); };
  const square = (x: number, z: number, w: number, d: number, h: number) => { kit.box([x, h - 0.03, z], [w, 0.07, d], white, { map: oak, rough: 0.5 }); kit.box([x, h - 0.03, z + d / 2 + 0.005], [w + 0.01, 0.075, 0.015], EDGE); kit.box([x + w / 2 + 0.005, h - 0.03, z], [0.015, 0.075, d + 0.01], EDGE); kit.box([x, h - 0.1, z], [w - 0.14, 0.08, d - 0.14], WOOD); legsAt(x, z, w, d, h - 0.06); };
  const table = (x: number, z: number) => square(x, z, WIDE, DEEP, TABLE);
  square(2.5, 2.45, 0.78, 1.3, 0.42); candle(2.45, 0.43, 2.75, 1.1); posy(3, 0.43, [BERRY, "#a8283a", "#e0524a"], 1, 0.34);

  // ---- Chairs all match: slatted backs and green seats
  const L = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
  const chair = (x: number, z: number, turn: number) => { const g = new Group(); g.position.set(x, 0, z); g.rotation.y = turn; g.scale.setScalar(0.88); kit.group.add(g); const add = (at: At, size: At, c: string, t?: At) => kit.box(at, size, c, undefined, t, g); add([0, 0.37, 0], [0.42, 0.05, 0.4], "#a5683e"); add([0, 0.415, 0.01], [0.36, 0.05, 0.34], "#3a6b48"); add([0, 0.443, 0.01], [0.3, 0.008, 0.28], "#4b8a58"); for (const [a, b] of L) add([a * 0.18, 0.18, b * 0.17], [0.05, 0.36, 0.05], WOOD); for (const a of [-1, 1]) add([a * 0.185, 0.66, -0.205], [0.05, 0.58, 0.05], "#a5683e", [-0.1, 0, 0]); add([0, 0.93, -0.235], [0.44, 0.09, 0.05], "#c98a4e", [-0.1, 0, 0]); add([0, 0.55, -0.195], [0.36, 0.05, 0.035], "#a5683e", [-0.1, 0, 0]); range(4).forEach((i) => add([-0.12 + i * 0.08, 0.73, -0.212], [0.035, 0.34, 0.025], "#b8743f", [-0.1, 0, 0])); };

  // ---- His table and chair, the same as the guests'
  const [sx, , sz] = SEAT; table(0.9, sz + 0.52); chair(sx + 0.1, sz - 0.18, FACING);
  mug(CUP[0] + 0.12, TABLE, CUP[2] + 0.16); candle(1.36, TABLE, sz + 0.22, 0.9);

  // ---- A table for guests
  table(8.0, 3.3); chair(7.98, 2.58, 0.05); chair(8.03, 4.02, Math.PI - 0.05); posy(0, 0.63, ["#fff1d6", "#ffffff", "#ffd98a"], 1, 0.3); book(7.86, 0.63, 3.52, 0.2, "#2c4594"); candle(8.23, 0.63, 3.45);

  // ---- The board on the wall: oak frame round dark slate
  const { x: bx, y: by, z: bz, w: bw, h: bh } = BOARD; kit.box([bx, by, bz - 0.06], [bw - 0.1, bh - 0.1, 0.06], "#ffffff", { map: art(192, 220, (dot) => { dot(0, 0, 192, 220, "#16222e"); for (let i = 0; i < 90; i++) dot(rnd(i, 1) * 192, rnd(i, 2) * 220, 4 + rnd(i, 3) * 12, 1, "#1d2b38"); }) });
  // The slate keeps its exact black under the lamps, and is a window: the live form lies behind the picture, so the cat and the chairs pass in front of the writing
  const slate = new Mesh(new PlaneGeometry(bw - 0.1, bh - 0.1), new MeshStandardMaterial({ color: "#1b1c20", roughness: 1 })); slate.position.set(bx, by, bz - 0.022); slate.material.userData.kind = "window"; world.add(slate);
  for (const s of [-1, 1]) { kit.box([bx + s * (bw / 2 - 0.045), by, bz], [0.09, bh, 0.1], white, { map: wall && boards(OAK, 9, true, 6) }); kit.box([bx, by + s * (bh / 2 - 0.045), bz], [bw, 0.09, 0.1], white, { map: oak }); kit.box([bx + s * (bw / 2 - 0.095), by, bz + 0.04], [0.015, bh - 0.18, 0.03], "#6a422c"); kit.box([bx, by + s * (bh / 2 - 0.095), bz + 0.04], [bw - 0.18, 0.015, 0.03], "#6a422c"); }
  // What the board says once the live form has gone
  const chalk = art(96, 112, () => {}), sign = new Mesh(new PlaneGeometry(bw - 0.2, bh - 0.2), new MeshBasicMaterial({ map: chalk, transparent: true })); sign.position.set(bx, by, bz + 0.01); sign.userData.unlined = true; sign.visible = false; world.add(sign);
  const letters = '700 28px "Dancing Script"'; document.fonts.load(letters, "Get in touch").catch(() => {}).then(() => {
    const g = (chalk.image as HTMLCanvasElement).getContext("2d")!; g.fillStyle = g.strokeStyle = "#f6f1e7"; g.textAlign = "center"; g.font = letters + ", cursive"; g.fillText("Get in", 48, 27); g.fillText("touch", 48, 48);
    for (const s of [-1, 1]) { const at = (x: number) => 48 + s * x; g.strokeStyle = "#a9ba8c"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(at(34), 50); g.quadraticCurveTo(at(43), 36, at(41), 14); for (const y of [20, 28, 36]) { g.moveTo(at(41), y + 5); g.lineTo(at(36), y); g.moveTo(at(41), y + 5); g.lineTo(at(46), y); } g.stroke(); }
    for (const [x, y, w] of [[12, 60, 33], [51, 60, 33], [12, 69, 72], [12, 76, 72], [12, 83, 72]]) for (let i = 0; i < w; i += 3) g.fillRect(x + i, y, 2, 1);
    g.fillStyle = "#f57fae"; g.fillRect(21, 92, 56, 10); g.fillStyle = "#f6f1e7"; g.fillRect(20, 91, 56, 10); g.fillStyle = "#1b1c20"; g.fillRect(30, 95, 36, 2); sign.userData.ready = true; chalk.needsUpdate = true; });

  lantern(0.42, 2.5); lantern(8.62, 2.75); lantern(10.6, 2.6);
  ivy([[0.1, 3.30], [1.6, 3.38], [3.2, 3.32], [5, 3.38], [6.2, 3.30]], 150, 1, 0.24, 0.26); ivy([[2.5, 3.28], [2.55, 2.68]], 16, 2, 0.2); ivy([[0.95, 3.28], [0.85, 2.68]], 14, 4, 0.2, 0.26); ivy([[5.4, 3.28], [5.42, 2.73]], 12, 5, 0.14); ivy([[7, 3.34], [9, 3.30], [W - 0.1, 3.34]], 92, 7, 0.24, 0.12); ivy([[W - 0.2, 3.28], [W - 0.25, 2.58]], 16, 8, 0.16);

  const cups = buildParlour({ kit, world, oak, lit, halo, candle, mug, book, flowers, posy, moving, table, chair, picture });

  world.add(kit.finish());

  // ---- Light: amber from the fire and lanterns, blue through the window
  const air = new HemisphereLight("#9a90c4", "#6e4a38", 0.85); world.add(air);
  const key = new DirectionalLight("#ffe3c0", 1.4); key.position.set(9.5, 9, 13); key.target.position.set(5, 0.5, 3.6); key.castShadow = true; key.shadow.mapSize.set(3072, 3072); key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -8.5, right: 8.5, top: 7, bottom: -7, near: 0.5, far: 30 }); world.add(key, key.target);
  const moon = new DirectionalLight("#6f9bff", 1.3); moon.position.set(-6, 5, 1); world.add(moon);
  const point = (c: string, power: number, reach: number, x: number, y: number, z: number) => { const l = new PointLight(c, power, reach, 1.5); l.position.set(x, y, z); world.add(l); return l; };
  const hearth = point("#ffb068", 7, 5, fx + 0.15, 0.75, 1.15); point("#ffc988", 6, 5, 1.4, 2.7, 1.7); point("#fff0e0", 4.2, 2.8, sx + 0.35, 1.7, sz + 1.6); point("#ffc988", 6, 5.5, 4.4, 2.8, 3.4); point("#ffc988", 14, 7.5, 8.2, 2.9, 3.2); point("#ffc988", 7, 5, 7.6, 2.6, 6.6); point("#ffd9a8", 9, 5.5, 12.6, 2.2, 4.4);

  const steam = flecks(30, 0.032, "#ffffff"); world.add(steam);
  const vapour = flecks(cups.length * 10, 0.03, "#ffffff"), M = new Matrix4(); world.add(vapour);
  /** The guests' cups steam. The fire changes shape a few times a second and its light breathes with it. */
  const burn = (t: number) => { const f = Math.floor(t * 7) % 6; (fire.material as MeshBasicMaterial).map = flames[f]; hearth.intensity = 7 + Math.sin(f * 2.4) * 1.1; for (let i = 0; i < vapour.count; i++) { const [x, y, z] = cups[i % cups.length], k = (t * 0.3 + Math.floor(i / cups.length) / 10 + (i % cups.length) * 0.3) % 1, q = 0.6 + 0.5 * Math.sin(k * Math.PI); M.makeScale(q, q * 1.2, q).setPosition(x + Math.sin(k * 8 + i - t) * 0.022, y + k * 0.32, z); vapour.setMatrixAt(i, M); } vapour.instanceMatrix.needsUpdate = true; };
  return { world, steam, halos, sign, burn, air, moving: moving as Moving };
}
