/** The café: a square corner with a window wall on the left (x = 0) and the coffee counter and board along the back (z = 0). The other two sides are open. */
import { AdditiveBlending, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SpotLight, Vector3, type Object3D } from "three";
import { disc } from "./garden";
import { art, boards, flecks, GREENS, Kit, range, rnd, type At } from "./kit";

/** Heights and places other files rely on. */
export const ROOM = { w: 5.9, d: 5.6, h: 3.85 } as const, TABLE = 1.0, SEAT: At = [0.95, 0, 3.3], CUP: At = [0.66, 1.17, 0.52];
/** The menu board: centre, then width and height. */
export const BOARD = { x: 3.2, y: 1.95, z: 0.2, w: 2.62, h: 3.04 } as const;

const WALL = ["#64402f", "#7e5439", "#553429", "#2b1a18"] as const, OAK = ["#b87f48", "#dba862", "#9c683c", "#6a422c"] as const, FLOOR = ["#8a5838", "#b07a48", "#734830", "#3c241e"] as const;
const PAPER = "#fff1d6", IRON = "#26222e", BRASS = "#e0a03c", GREEN = "#2f5a48", TRIM = "#5c3828", DARK = "#46291f", EDGE = "#d09a5e", white = "#ffffff";

export function buildRoom() {
  const kit = new Kit(), world = new Group(), wall = boards(WALL, 13), oak = boards(OAK, 11, false, 4), floor = boards(FLOOR, 14, false, 7), steel = { rough: 0.35, metal: 0.15 }, { w: W, d: D, h: H } = ROOM;

  // ---- Shell
  kit.box([W / 2, -0.05, D / 2], [W, 0.1, D], white, { map: floor, rough: 0.5 });
  kit.box([W / 2 - 0.1, H / 2, -0.1], [W + 0.2, H, 0.2], white, { map: wall }); kit.box([W / 2, 0.07, 0.02], [W, 0.14, 0.05], DARK);
  // Window wall: planks to the sill, then posts and rails
  kit.box([-0.1, 0.56, D / 2], [0.2, 1.12, D], white, { map: wall }); kit.box([0.02, 0.07, D / 2], [0.05, 0.14, D], DARK); kit.box([0.06, 1.15, D / 2], [0.36, 0.08, D], white, { map: oak }); kit.box([0.25, 1.15, D / 2], [0.02, 0.09, D], EDGE);
  for (const z of [0.08, 1.45, 2.8, 4.1, D - 0.08]) { kit.box([-0.06, 2.45, z], [0.09, 2.6, 0.12], TRIM); kit.box([-0.02, 2.45, z + 0.055], [0.025, 2.6, 0.02], "#8a5638"); }
  kit.box([-0.06, 3.08, D / 2], [0.1, 0.11, D], TRIM); kit.box([-0.01, 3.13, D / 2], [0.03, 0.03, D], "#8a5638"); kit.box([-0.1, H - 0.09, D / 2], [0.2, 0.18, D], TRIM);
  kit.box([-0.17, 3.16, D / 2], [0.07, 0.05, D], "#e6f2fb", { glow: 0.3 }); kit.box([-0.17, 1.21, D / 2], [0.07, 0.06, D], "#e6f2fb", { glow: 0.3 });

  // Wall tops and the two free ends, seen in the box view
  kit.box([W / 2 - 0.1, H + 0.05, -0.1], [W + 0.34, 0.1, 0.34], "#6a422c"); kit.box([-0.1, H + 0.05, D / 2], [0.34, 0.1, D + 0.14], "#6a422c"); kit.box([W / 2 - 0.1, H + 0.11, -0.13], [W + 0.2, 0.05, 0.22], "#e6f2fb", { glow: 0.2 }); kit.box([-0.13, H + 0.11, D / 2], [0.22, 0.05, D], "#e6f2fb", { glow: 0.2 });
  kit.box([W + 0.03, H / 2, -0.1], [0.08, H, 0.28], "#6a422c"); kit.box([-0.1, H / 2, D + 0.02], [0.28, H, 0.08], "#6a422c");

  // ---- Coffee counter: green cupboards under oak
  const cw = 1.98, T = 1.06; kit.box([cw / 2, 0.52, 0.4], [cw, 0.86, 0.76], GREEN); kit.box([cw / 2, 0.05, 0.38], [cw, 0.1, 0.72], "#17302a"); kit.box([cw / 2, 1.01, 0.42], [cw + 0.04, 0.09, 0.88], white, { map: oak, rough: 0.5 }); kit.box([cw / 2, 1.01, 0.87], [cw + 0.05, 0.1, 0.03], EDGE);
  const panel = (x: number, y: number, z: number, w: number, h: number) => { kit.box([x, y, z], [w, h, 0.03], "#28503f"); kit.box([x, y, z + 0.018], [w - 0.1, h - 0.1, 0.02], "#234838"); kit.box([x, y + h / 2 - 0.012, z + 0.02], [w, 0.022, 0.02], "#5c8a68"); kit.box([x - w / 2 + 0.012, y, z + 0.02], [0.022, h, 0.02], "#4b7a5c"); };
  range(3).forEach((i) => { const x = 0.34 + i * 0.65; panel(x, 0.83, 0.79, 0.6, 0.19); panel(x, 0.41, 0.79, 0.6, 0.56); kit.box([x, 0.83, 0.835], [0.18, 0.045, 0.04], BRASS, { metal: 0.3, rough: 0.4 }); });
  kit.box([(W + cw) / 2, 0.5, 0.05], [W - cw, 0.92, 0.1], GREEN); range(6).forEach((i) => panel(cw + 0.36 + i * 0.65, 0.5, 0.11, 0.58, 0.74)); kit.box([(W + cw) / 2, 0.98, 0.07], [W - cw, 0.05, 0.16], EDGE);

  // ---- Shelves
  const shelf = (y: number, x: number, w: number) => { kit.box([x, y, 0.2], [w, 0.06, 0.4], white, { map: oak }); kit.box([x, y, 0.405], [w, 0.07, 0.02], EDGE); for (const s of [-1, 1]) kit.box([x + s * (w / 2 - 0.18), y - 0.1, 0.12], [0.05, 0.16, 0.2], DARK); };
  shelf(2.2, 1.0, 1.66); shelf(1.9, 1.0, 1.66);
  const cup = (x: number, y: number, z: number, c: string = PAPER, s = 1) => { kit.rod([x, y + 0.075 * s, z], 0.068 * s, 0.15 * s, c, { rough: 0.5 }, 0.082 * s); kit.rod([x, y + 0.152 * s, z], 0.066 * s, 0.004, "#3a1d18"); kit.ring([x + 0.095 * s, y + 0.08 * s, z], 0.042 * s, 0.013 * s, c); };
  const jar = (x: number, y: number, z: number, h: number, r: number) => { kit.rod([x, y + h * 0.36, z], r, h * 0.72, "#4a3428", { rough: 0.9 }); kit.rod([x, y + h * 0.82, z], r * 1.02, h * 0.24, "#8fa3c4", { rough: 0.3 }); kit.rod([x, y + h + 0.012, z], r * 1.02, 0.055, BRASS, { rough: 0.35, metal: 0.2 }); kit.ball([x, y + h + 0.055, z], 0.022, "#8c5638"); kit.box([x - r * 0.6, y + h * 0.5, z + r * 0.86], [0.018, h * 0.74, 0.01], "#e6f2fb", { glow: 0.35 }); for (const i of range(12)) kit.box([x + (rnd(i, x) - 0.4) * r * 1.3, y + 0.03 + rnd(i, x + 1) * h * 0.6, z + r * 0.95], [0.026, 0.02, 0.01], i % 3 ? "#8c5638" : "#241318"); };
  [0.42, 0.7, 0.98].forEach((x) => jar(x, 2.23, 0.2, 0.27, 0.105)); [PAPER, "#eeb03c", "#c8463a", "#4a8a58", "#3f8a90", "#3a68b4"].forEach((c, i) => cup(0.4 + i * 0.235, 1.93, 0.22, c, 0.98));

  // ---- Espresso machine, pouring
  const mx = 0.66, mz = 0.42; kit.box([mx, T + 0.05, mz], [0.82, 0.1, 0.56], "#5d6178", steel); kit.box([mx, T + 0.105, mz + 0.12], [0.72, 0.02, 0.28], IRON); range(9).forEach((i) => kit.box([mx - 0.32 + i * 0.08, T + 0.112, mz + 0.12], [0.02, 0.015, 0.27], "#8d92a6", steel)); kit.box([mx, T + 0.05, mz + 0.285], [0.84, 0.03, 0.01], BRASS);
  kit.box([mx, T + 0.27, mz - 0.14], [0.78, 0.36, 0.24], "#5d6178", steel); kit.box([mx, T + 0.5, mz], [0.86, 0.17, 0.56], "#b4b9c8", steel); kit.box([mx, T + 0.595, mz], [0.88, 0.025, 0.58], "#eef1f7", steel); kit.box([mx, T + 0.42, mz + 0.27], [0.86, 0.025, 0.04], BRASS, steel);
  for (const s of [-1, 1]) { kit.box([mx + s * 0.4, T + 0.27, mz + 0.24], [0.025, 0.34, 0.025], "#c0c4d0", steel); kit.rod([mx + s * 0.33, T + 0.51, mz + 0.29], 0.035, 0.03, IRON, undefined, 0.035, [Math.PI / 2, 0, 0]); range(3).forEach((i) => kit.box([mx + s * (0.15 + i * 0.045), T + 0.51, mz + 0.285], [0.022, 0.03, 0.01], ["#0088ff", "#ffb347", "#d0342f"][i], { glow: 0.9 })); }
  kit.rod([mx, T + 0.51, mz + 0.285], 0.065, 0.02, IRON, undefined, 0.065, [Math.PI / 2, 0, 0]); kit.rod([mx, T + 0.51, mz + 0.295], 0.052, 0.02, PAPER, undefined, 0.052, [Math.PI / 2, 0, 0]); kit.box([mx + 0.012, T + 0.525, mz + 0.31], [0.012, 0.045, 0.01], "#a8323a");
  for (const dx of [-0.19, 0.12]) { kit.rod([mx + dx, T + 0.37, mz + 0.1], 0.065, 0.07, BRASS, steel); kit.box([mx + dx, T + 0.33, mz + 0.23], [0.045, 0.04, 0.2], "#5a3826"); kit.box([mx + dx, T + 0.31, mz + 0.1], [0.09, 0.035, 0.05], BRASS, steel); } kit.box([CUP[0] + 0.12, T + 0.26, mz + 0.1], [0.018, 0.09, 0.018], "#94623e"); cup(mx + 0.12, T + 0.115, mz + 0.1, PAPER, 0.72); range(4).forEach((i) => cup(mx - 0.28 + i * 0.18, T + 0.61, mz + 0.06, PAPER, 0.85));
  // Grinder
  const gx = 1.27; kit.box([gx, T + 0.17, 0.42], [0.2, 0.34, 0.24], IRON); kit.box([gx, T + 0.03, 0.46], [0.25, 0.05, 0.32], "#3b3e52"); kit.box([gx - 0.08, T + 0.18, 0.545], [0.014, 0.28, 0.01], "#666a82"); kit.box([gx, T + 0.26, 0.545], [0.08, 0.06, 0.01], PAPER); kit.box([gx, T + 0.15, 0.545], [0.05, 0.05, 0.02], BRASS); kit.rod([gx, T + 0.38, 0.42], 0.06, 0.09, "#666a82"); kit.rod([gx, T + 0.52, 0.42], 0.07, 0.2, "#4a3428", undefined, 0.14); kit.rod([gx, T + 0.65, 0.42], 0.145, 0.07, "#8fa3c4", steel, 0.155); kit.rod([gx, T + 0.7, 0.42], 0.165, 0.03, IRON); for (const i of range(8)) kit.box([gx + (rnd(i, 1) - 0.5) * 0.15, T + 0.47 + rnd(i, 2) * 0.12, 0.555], [0.026, 0.02, 0.01], i % 2 ? "#8c5638" : "#241318");
  // Pastry case: brass frame, croissants above, rolls below
  const px = 1.7, pw = 0.6, pz = 0.44; kit.box([px, T + 0.03, pz], [pw + 0.06, 0.06, 0.46], BRASS, steel); kit.box([px, T + 0.27, pz - 0.2], [pw, 0.44, 0.02], "#46382f"); kit.box([px, T + 0.27, pz], [pw, 0.025, 0.4], EDGE); kit.box([px, T + 0.52, pz], [pw - 0.06, 0.03, 0.42], BRASS, steel);
  for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) kit.box([px + s * pw / 2, T + 0.27, pz + z], [0.025, 0.46, 0.025], BRASS, steel); kit.rod([px, T + 0.555, pz], 0.05, 0.04, BRASS, steel, 0.03); kit.ball([px, T + 0.6, pz], 0.03, BRASS, steel); kit.box([px - 0.2, T + 0.4, pz + 0.215], [0.014, 0.16, 0.005], "#e6f2fb", { glow: 0.4 }, [0, 0, -0.5]);
  range(3).forEach((i) => { const x = px - 0.19 + i * 0.19; range(5).forEach((k) => { const a = (k / 4 - 0.5) * 2.4, m = kit.ball([x + Math.sin(a) * 0.075, T + 0.33 + Math.cos(a) * 0.045, pz + 0.08], 0.05 - Math.abs(k - 2) * 0.01, k % 2 ? "#c07a3a" : "#e8a850"); m.scale.set(0.75, 1, 1); }); kit.rod([x, T + 0.095, pz + 0.08], 0.08, 0.07, "#c8844a"); kit.ball([x, T + 0.14, pz + 0.08], 0.066, PAPER, undefined, 0.45); kit.ring([x, T + 0.15, pz + 0.09], 0.036, 0.011, "#a5623a", [Math.PI / 2 - 0.6, 0, 0]); });

  // ---- Plants
  const pot = (x: number, y: number, z: number, r: number, c = "#c2683e") => { kit.rod([x, y + r * 0.8, z], r * 0.75, r * 1.6, c, undefined, r); kit.rod([x, y + r * 1.55, z], r * 1.1, r * 0.35, "#d98a58"); };
  pot(0.14, T, 0.6, 0.1); kit.bush(0.14, T + 0.17, 0.62, 0.25, 26, 12, 0.15);
  pot(1.6, 2.23, 0.22, 0.095, "#d9b98a"); range(15).forEach((i) => { const a = (i / 14 - 0.5) * 3.5, q = 0.36 + rnd(i, 3) * 0.12; range(9).forEach((k) => { const v = (k + 1) / 9, p = new Vector3(1.6 + Math.sin(a) * q * v, 2.4 + Math.cos(a) * 0.3 * v + 0.16 * v - v * v * 0.3, 0.26 + v * 0.16 * (i % 3 ? 1 : 0.2)); for (const s of [-1, 1]) kit.leaf(p, new Vector3(Math.cos(a) * s * 0.8 + Math.sin(a), -0.35, 0.2), 0.075 * (1.25 - v * 0.6), ["#7fb548", "#4b8f42", "#8fc454"][(i + k) % 3]); }); });
  /** Ivy: big lobed leaves in clusters along a path, thinning toward its end. */
  const ivy = (path: [number, number][], n: number, seed: number, spread: number, z = 0.08) => { for (let i = 0; i < n; i++) { const f = (i / n) * (path.length - 1), k = Math.floor(f), u = f - k, a = path[k], b = path[k + 1]; const x = a[0] + (b[0] - a[0]) * u + (rnd(i, seed) - 0.5) * spread, y = a[1] + (b[1] - a[1]) * u + (rnd(i, seed + 1) - 0.5) * spread, c = GREENS[Math.floor(rnd(i, seed + 2) * 3.99)], s = 0.125 + rnd(i, seed + 3) * 0.05, at = new Vector3(x, y, z + rnd(i, seed + 4) * 0.1), turn = (rnd(i, seed + 5) - 0.5) * 1.1; for (const q of [-0.85, 0, 0.85]) kit.leaf(at, new Vector3(Math.sin(turn + q), -Math.cos(turn + q), 0.22), q ? s * 0.8 : s, c); } };
  ivy([[1.55, 3.6], [3, 3.68], [4.6, 3.62], [W - 0.1, 3.66]], 92, 1, 0.24, 0.26); ivy([[1.8, 3.55], [1.25, 3.38], [0.85, 3.12], [0.62, 2.75], [0.55, 2.52]], 46, 2, 0.24); ivy([[1.5, 3.4], [1.0, 3.05]], 16, 3, 0.3); ivy([[1.72, 3.5], [1.72, 2.75]], 13, 4, 0.14); ivy([[4.72, 3.55], [4.7, 2.9]], 12, 5, 0.14); ivy([[5.3, 3.55], [5.3, 3.1]], 8, 6, 0.14);

  // ---- The board on the wall: oak frame round dark slate
  const { x: bx, y: by, z: bz, w: bw, h: bh } = BOARD; kit.box([bx, by, bz - 0.06], [bw - 0.1, bh - 0.1, 0.06], "#ffffff", { map: art(192, 220, (dot) => { dot(0, 0, 192, 220, "#101a3c"); for (let i = 0; i < 90; i++) dot(rnd(i, 1) * 192, rnd(i, 2) * 220, 4 + rnd(i, 3) * 12, 1, "#152148"); }) });
  for (const s of [-1, 1]) { kit.box([bx + s * (bw / 2 - 0.045), by, bz], [0.09, bh, 0.1], white, { map: wall && boards(OAK, 9, true, 6) }); kit.box([bx, by + s * (bh / 2 - 0.045), bz], [bw, 0.09, 0.1], white, { map: oak }); kit.box([bx + s * (bw / 2 - 0.095), by, bz + 0.04], [0.015, bh - 0.18, 0.03], "#6a422c"); kit.box([bx, by + s * (bh / 2 - 0.095), bz + 0.04], [bw - 0.18, 0.015, 0.03], "#6a422c"); }

  // What the board says once the live form has gone
  const chalk = art(96, 112, () => {}), sign = new Mesh(new PlaneGeometry(bw - 0.2, bh - 0.2), new MeshBasicMaterial({ map: chalk, transparent: true })); sign.position.set(bx, by, bz + 0.01); sign.userData.unlined = true; sign.visible = false; world.add(sign);
  document.fonts.load("16px Silk").catch(() => {}).then(() => { sign.userData.ready = true; const g = (chalk.image as HTMLCanvasElement).getContext("2d")!; g.fillStyle = "#ffd98a"; g.textAlign = "center"; g.font = "16px Silk, monospace"; g.fillText("Get in", 48, 28); g.fillText("touch", 48, 44); g.fillStyle = "#a3c1ee"; for (const [x, y, w] of [[14, 58, 30], [52, 58, 30], [14, 72, 68], [14, 78, 54], [14, 84, 62]]) g.fillRect(x, y, w, 2); g.fillStyle = "#ffa63e"; g.fillRect(14, 94, 68, 9); chalk.needsUpdate = true; });

  // ---- The corner past the board, outside the close-up's frame: a bookcase, a tall plant and a doormat
  { const sx = 5.36, sw = 0.86, books = ["#d0342f", "#2f6644", "#3567b0", "#ffa63e", "#fff1d6", "#8a3a2c", "#4b8f42"];
    for (const s of [-1, 1]) kit.box([sx + s * (sw / 2), 0.95, 0.2], [0.06, 1.9, 0.34], "#a5683e"); kit.box([sx, 0.95, 0.04], [sw, 1.9, 0.03], "#5e3a2a");
    range(5).forEach((r) => { kit.box([sx, 0.06 + r * 0.46, 0.2], [sw, 0.05, 0.34], "#c98a4e"); if (r === 4) return; let x = sx - sw / 2 + 0.06; for (let i = 0; x < sx + sw / 2 - 0.12 - rnd(r, 41) * 0.2; i++) { const w = 0.05 + rnd(i + r * 20, 42) * 0.035, h = 0.24 + rnd(i + r * 20, 43) * 0.12; kit.box([x + w / 2, 0.09 + r * 0.46 + h / 2, 0.2], [w - 0.006, h, 0.22], books[Math.floor(rnd(i + r * 20, 44) * books.length)]); x += w; } });
    kit.rod([5.5, 0.17, 1.3], 0.17, 0.34, "#c4703c"); kit.rod([5.5, 0.35, 1.3], 0.19, 0.05, "#e08a4c"); kit.rod([5.5, 0.6, 1.3], 0.025, 0.5, "#5e3a2a");
    range(16).forEach((i) => { const a = i * 2.4, k = i / 16, r = 0.27 * (1 - k * 0.55), leaf = kit.ball([5.5 + Math.cos(a) * r, 0.52 + k * 0.72, 1.3 + Math.sin(a) * r], 0.15 - k * 0.04, ["#2f6644", "#4b8f42", "#3a7a48"][i % 3]); leaf.scale.y = 0.55; });
    kit.box([2.85, 0.012, 5.32], [1.15, 0.02, 0.5], "#8a3a2c"); kit.box([2.85, 0.024, 5.32], [0.99, 0.01, 0.35], "#ffa63e"); kit.box([2.85, 0.03, 5.32], [0.93, 0.01, 0.29], "#8a3a2c"); }

  // ---- Copper pendants
  const halos: Mesh[] = [], lamp = (x: number, y: number, z: number, s = 1) => { kit.rod([x, (y + 0.3 + H) / 2, z], 0.012, H - y - 0.3, IRON); kit.rod([x, y + 0.3 * s, z], 0.05 * s, 0.14 * s, "#b5722c", steel); kit.rod([x, y + 0.15 * s, z], 0.29 * s, 0.17 * s, "#d8843e", { metal: 0.2, rough: 0.4 }, 0.08 * s, undefined, 24); kit.rod([x, y + 0.05 * s, z], 0.3 * s, 0.045 * s, "#a85e2c", { rough: 0.45 }, 0.29 * s, undefined, 24); kit.box([x - 0.11 * s, y + 0.16 * s, z + 0.16 * s], [0.035, 0.09 * s, 0.02], "#ffe0a0", { glow: 0.6 }, [-0.7, 0, 0]); const bulb = kit.ball([x, y, z], 0.085 * s, "#fff3c4", { glow: 2.4 }); bulb.castShadow = false; bulb.userData.unlined = true; const m = new Mesh(new PlaneGeometry(0.44, 0.44), new MeshBasicMaterial({ color: "#ff9a3c", alphaMap: disc(), transparent: true, opacity: 0.7, blending: AdditiveBlending, depthWrite: false })); m.userData = { unlined: true, o: 0.7, at: new Vector3(x, y - 0.02, z), front: 0.32 }; halos.push(m); world.add(m); };
  lamp(0.66, 2.74, 0.95); lamp(1.68, 2.58, 0.95, 0.95);

  // ---- His table and stool
  const [sx, , sz] = SEAT; kit.box([0.7, TABLE - 0.04, sz + 0.52], [1.24, 0.08, 0.74], white, { map: oak, rough: 0.5 }); kit.box([0.7, TABLE - 0.04, sz + 0.9], [1.26, 0.09, 0.02], EDGE); kit.box([0.3, 0.46, sz + 0.5], [0.1, 0.92, 0.1], "#8c5638"); kit.box([0.3, 0.03, sz + 0.5], [0.4, 0.06, 0.4], "#6a422c");
  const seat = 0.77; kit.box([sx + 0.03, seat - 0.04, (sz - 0.1)], [0.46, 0.08, 0.42], white, { map: oak }); kit.box([sx + 0.03, seat - 0.04, (sz - 0.1) + 0.22], [0.47, 0.085, 0.02], EDGE);
  const L = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const; for (const [a, b] of L) kit.bar(new Vector3(sx + 0.03 + a * 0.18, seat - 0.08, (sz - 0.1) + b * 0.16), new Vector3(sx + 0.03 + a * 0.24, 0, (sz - 0.1) + b * 0.2), 0.035, "#8c5638"); for (const b of [-1, 1]) { kit.box([sx + 0.03, 0.32, (sz - 0.1) + b * 0.185], [0.42, 0.045, 0.04], "#94623e"); kit.box([sx + 0.03, 0.14, (sz - 0.1) + b * 0.195], [0.44, 0.04, 0.04], "#7a4e34"); }

  // ---- Round tables with green-backed chairs
  const table = (x: number, z: number, r: number) => { const y = 0.56; kit.rod([x, y, z], r, 0.055, "#c07f48", { rough: 0.45 }, r, undefined, 36); kit.rod([x, y - 0.04, z], r * 0.985, 0.05, "#7a4e34", undefined, r, undefined, 36); range(5).forEach((i) => { const q = (i - 2) * r * 0.32; kit.box([x + (rnd(i, x) - 0.5) * 0.2, y + 0.029, z + q], [Math.sqrt(r * r - q * q) * 1.3, 0.004, 0.02], i % 2 ? "#dba862" : "#9c683c"); }); kit.rod([x, 0.28, z], 0.06, 0.54, "#6a422c"); kit.rod([x, 0.03, z], 0.26, 0.05, "#5e3a2a", undefined, 0.2); };
  const chair = (x: number, z: number, turn: number) => {
    const g = new Group(); g.position.set(x, 0, z); g.rotation.y = turn; kit.group.add(g); const add = (at: At, size: At, c: string, t?: At, to: Object3D = g) => kit.box(at, size, c, undefined, t, to);
    kit.mesh(new CylinderGeometry(0.25, 0.23, 0.08, 20), "#3a6b48", [0, 0.38, 0], undefined, undefined, g); kit.mesh(new CylinderGeometry(0.26, 0.26, 0.04, 20), "#a5683e", [0, 0.33, 0], undefined, undefined, g); for (const [a, b] of L) add([a * 0.17, 0.16, b * 0.16], [0.04, 0.32, 0.04], "#8c5638");
    // A curved, padded back inside a bent-wood hoop
    range(9).forEach((i) => { const a = (i / 8 - 0.5) * 2.1, h = 0.44 * Math.sqrt(Math.max(0, 1 - Math.pow((i - 4) / 4.7, 4))); add([Math.sin(a) * 0.25, 0.4 + h / 2, -Math.cos(a) * 0.25], [0.066, h, 0.05], i % 2 ? "#34603f" : "#3f7350", [0, -a, 0]); add([Math.sin(a) * 0.255, 0.42 + h, -Math.cos(a) * 0.255], [0.078, 0.05, 0.07], "#c07f48", [0, -a, -(i - 4) * 0.07]); if (i === 0 || i === 8) add([Math.sin(a) * 0.265, 0.4, -Math.cos(a) * 0.265], [0.045, 0.5, 0.05], "#c07f48", [0, -a, 0]); });
  };
  table(0.6, 5.12, 0.5); chair(0.98, 4.86, -0.5); table(4.85, 4.95, 0.55); chair(4.18, 4.6, 0.75); chair(5.45, 4.6, -0.75);

  world.add(kit.finish());

  // ---- Light: amber from the lamps, blue through the window
  world.add(new HemisphereLight("#9a90c4", "#6e4a38", 0.85));
  const key = new DirectionalLight("#ffe3c0", 1.4); key.position.set(6.5, 7.5, 10); key.target.position.set(2.8, 0.8, 2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5, bottom: -5, near: 0.5, far: 24 }); world.add(key, key.target);
  const moon = new DirectionalLight("#6f9bff", 1.3); moon.position.set(-6, 5, 1); world.add(moon);
  const spots = [[0.66, 2.7, 0.95], [1.68, 2.55, 0.95]].map(([x, y, z]) => { const s = new SpotLight("#ffcf94", 13, 7, 1.05, 0.7, 1.6); s.position.set(x, y, z); s.target.position.set(x + 0.1, 0, z + 0.2); world.add(s, s.target); return s; });
  const wash = new PointLight("#ffc988", 5, 5, 1.5); wash.position.set(1.2, 2.6, 1.7); const face = new PointLight("#fff0e0", 4.2, 2.8, 1.4); face.position.set(1.1, 1.7, 5); const right = new PointLight("#ffc988", 5, 5.5, 1.5); right.position.set(4.4, 2.8, 3.2); world.add(wash, face, right);

  const steam = flecks(30, 0.032, "#ffffff"); world.add(steam);
  return { world, steam, halos, sign, lights: spots };
}
