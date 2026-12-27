/** The café itself: coffee bar on the left, a big window over a long wooden bar, lamps, stools and armchairs. Built around a camera that never moves. */
import { AdditiveBlending, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SpotLight, Vector3, type MeshStandardMaterial } from "three";
import { art, boards, flecks, Kit, range, rnd, type At } from "./kit";
import { disc } from "./street";

/** Heights and places other files rely on. */
export const BAR = 1.12, LAMP: At = [0.86, 2.62, -0.1], CUP: At = [0.84, BAR, 0.12], SEAT: At = [1.93, 0, -0.12];

const WALL = ["#64402f", "#855a3c", "#533328", "#2b1a18"] as const, OAK = ["#b07a48", "#d6a062", "#96643c", "#5e3a2a"] as const, FLOOR = ["#835538", "#ab7748", "#6c4530", "#38211c"] as const;
const PAPER = "#fff1d6", IRON = "#26222e", BRASS = "#e0a03c", GREEN = "#2f5a48", LEATHER = "#8c5638";

export function buildRoom() {
  const kit = new Kit(), world = new Group(), wall = boards(WALL, 15), oak = boards(OAK, 11, false, 4), floor = boards(FLOOR, 13, false, 7), white = "#ffffff";

  // Shell: planked wall round a wide window, floor, and a beam overhead
  kit.box([-4.0, 1.8, -1.1], [5.0, 4, 0.2], white, { map: wall }); kit.box([2.4, 0.5, -1.1], [7.8, 1.1, 0.2], white, { map: wall }); kit.box([6.5, 1.8, -1.1], [3.0, 4, 0.2], white, { map: wall }); kit.box([1.7, 3.72, -1.1], [7, 0.6, 0.2], white, { map: wall });
  kit.box([0, -0.05, 1.5], [14, 0.1, 5.4], white, { map: floor, rough: 0.42 }); kit.box([0, 0.2, -0.97], [14, 0.13, 0.05], "#3f211f");
  const post = "#46291f", lit = "#94623e";
  for (const x of [-1.5, 0.28, 2.62, 5.0]) { kit.box([x, 2.25, -0.98], [0.12, 2.5, 0.14], post); kit.box([x - 0.05, 2.25, -0.9], [0.02, 2.5, 0.02], lit); }
  kit.box([1.7, 3.04, -0.98], [7, 0.09, 0.14], post); kit.box([1.7, 3.09, -0.9], [7, 0.02, 0.02], lit); kit.box([1.7, 3.4, -0.96], [7, 0.12, 0.2], post);
  for (const x of [-0.6, 1.45, 3.8]) kit.box([x, 3.24, -0.98], [0.05, 0.36, 0.08], post);
  kit.box([1.7, 1.21, -1.0], [7, 0.05, 0.1], "#e6f2fb", { glow: 0.25 }); // snow lying along the glass

  // The bar: one long oak top that stops in front of him, and a narrow ledge behind
  kit.box([0.06, BAR - 0.045, -0.29], [3.2, 0.09, 1.42], white, { map: oak, rough: 0.5 }); kit.box([0.06, BAR - 0.045, 0.43], [3.22, 0.1, 0.03], "#d09a5e", { rough: 0.5 }); kit.box([0.06, BAR - 0.13, 0.38], [3.1, 0.08, 0.04], "#5e3a2a");
  kit.box([3.6, BAR - 0.045, -0.82], [4.0, 0.09, 0.36], white, { map: oak, rough: 0.5 });
  for (const x of [-1.42, 1.5]) { kit.box([x, 0.52, 0.28], [0.1, 1.04, 0.1], "#5e3a2a"); kit.box([x, 0.52, -0.7], [0.1, 1.04, 0.1], "#46291f"); }

  // Coffee bar: green cupboards, oak top
  const cx = -2.95, cw = 2.75; kit.box([cx, 0.49, -0.5], [cw, 0.86, 0.84], GREEN); kit.box([cx, 0.05, -0.46], [cw, 0.1, 0.8], "#17302a"); kit.box([cx, 0.98, -0.47], [cw + 0.1, 0.1, 0.98], white, { map: oak, rough: 0.5 }); kit.box([cx, 0.98, 0.03], [cw + 0.12, 0.11, 0.03], "#d09a5e");
  range(4).forEach((i) => { const x = cx - cw / 2 + 0.36 + i * 0.68; for (const [y, h, handle] of [[0.77, 0.2, 0], [0.36, 0.48, 1]] as const) { kit.box([x, y, -0.07], [0.6, h, 0.03], "#3d7058"); kit.box([x, y, -0.052], [0.5, h - 0.09, 0.02], GREEN); kit.box([x, y + h / 2 - 0.015, -0.05], [0.6, 0.02, 0.02], "#6a9a74"); if (handle) kit.ball([x + (i % 2 ? -0.22 : 0.22), y + 0.08, -0.02], 0.03, BRASS, { metal: 0.3, rough: 0.4 }); else kit.box([x, y, -0.02], [0.18, 0.045, 0.04], BRASS, { metal: 0.3, rough: 0.4 }); } });

  // Shelves: jars of beans, cups, glasses
  const shelf = (y: number, x: number, w: number) => { kit.box([x, y, -0.8], [w, 0.07, 0.42], white, { map: oak }); kit.box([x, y, -0.58], [w, 0.08, 0.02], "#d09a5e"); for (const s of [-1, 1]) kit.box([x + s * (w / 2 - 0.2), y - 0.12, -0.86], [0.06, 0.2, 0.28], "#46291f"); };
  shelf(1.72, -3.0, 2.5); shelf(2.26, -3.0, 2.5); shelf(2.8, -3.0, 2.5);
  const jar = (x: number, y: number, z: number, h: number, r: number, fill: string) => { kit.rod([x, y + h * 0.42, z], r, h * 0.84, fill, { rough: 0.9 }); kit.rod([x, y + h * 0.86, z], r * 1.02, h * 0.16, "#b8cbe0", { rough: 0.3 }); kit.rod([x, y + h + 0.015, z], r * 0.96, 0.055, "#8d92a6", { rough: 0.35 }); kit.box([x - r * 0.55, y + h * 0.5, z + r * 0.86], [0.018, h * 0.72, 0.01], "#e6f2fb", { glow: 0.3 }); for (const i of range(9)) kit.box([x + (rnd(i, x) - 0.5) * r * 1.4, y + 0.04 + rnd(i, x + 1) * h * 0.65, z + r * 0.93], [0.022, 0.018, 0.01], i % 2 ? "#a5623a" : "#241318"); };
  [[-3.62, 0.34, 0.115], [-3.32, 0.4, 0.12], [-3.0, 0.34, 0.115], [-2.7, 0.24, 0.1], [-2.46, 0.2, 0.09]].forEach(([x, h, r], i) => jar(x, 2.3, -0.76, h, r, i === 3 ? "#8a6444" : "#4a3428"));
  const cup = (x: number, y: number, z: number, c = PAPER, s = 1) => { kit.rod([x, y + 0.075 * s, z], 0.068 * s, 0.15 * s, c, { rough: 0.5 }, 0.082 * s); kit.rod([x, y + 0.152 * s, z], 0.066 * s, 0.004, "#3a1d18"); kit.ring([x + 0.095 * s, y + 0.08 * s, z], 0.042 * s, 0.013 * s, c); };
  range(4).forEach((i) => cup(-3.72 + i * 0.25, 1.76, -0.74)); range(3).forEach((i) => cup(-2.68 + i * 0.24, 1.76, -0.74, i === 1 ? "#4b8f6a" : "#3d7058")); range(5).forEach((i) => cup(-3.35 + i * 0.2, 2.84, -0.78, i % 2 ? "#d2743a" : PAPER, 0.9)); kit.box([-2.1, 2.36, -0.78], [0.26, 0.12, 0.2], "#a8323a"); kit.box([-2.08, 2.45, -0.78], [0.22, 0.07, 0.18], "#4262ab");

  // Espresso machine, grinder, jars on the counter
  const steel = { rough: 0.35, metal: 0.15 }, mx = -3.02, T = 1.03; kit.box([mx, T + 0.05, -0.5], [0.92, 0.1, 0.56], "#5d6178", steel); kit.box([mx, T + 0.27, -0.66], [0.86, 0.36, 0.26], "#8d92a6", steel); kit.box([mx, T + 0.47, -0.52], [0.94, 0.17, 0.56], "#c0c4d0", steel); kit.box([mx, T + 0.565, -0.52], [0.98, 0.03, 0.6], "#eef1f7", steel); kit.box([mx, T + 0.105, -0.36], [0.7, 0.02, 0.24], IRON);
  for (const dx of [-0.22, 0.2]) { kit.rod([mx + dx, T + 0.35, -0.36], 0.065, 0.09, "#3b3e52", steel); kit.box([mx + dx, T + 0.31, -0.2], [0.045, 0.04, 0.22], "#241318"); kit.box([mx + dx, T + 0.27, -0.36], [0.1, 0.03, 0.05], "#c0c4d0", steel); cup(mx + dx, T + 0.11, -0.34, PAPER, 0.7); }
  kit.rod([mx, T + 0.48, -0.23], 0.055, 0.02, PAPER, undefined, 0.055, [Math.PI / 2, 0, 0]); kit.box([mx + 0.02, T + 0.49, -0.215], [0.012, 0.05, 0.01], "#a8323a"); for (const [dx, c] of [[-0.34, "#0088ff"], [-0.27, "#ffb347"], [0.34, "#d0342f"]] as const) kit.box([mx + dx, T + 0.48, -0.235], [0.035, 0.035, 0.01], c, { glow: 1.2 }); range(4).forEach((i) => cup(mx - 0.33 + i * 0.22, T + 0.58, -0.5, PAPER, 0.8)); kit.rod([mx + 0.42, T + 0.28, -0.25], 0.012, 0.3, "#c0c4d0", steel);
  const gx = -2.2; kit.box([gx, T + 0.15, -0.5], [0.22, 0.3, 0.26], IRON); kit.box([gx, T + 0.03, -0.42], [0.26, 0.06, 0.36], "#3b3e52"); kit.box([gx - 0.09, T + 0.16, -0.365], [0.015, 0.24, 0.01], "#5d6178"); kit.rod([gx, T + 0.35, -0.5], 0.06, 0.1, "#3b3e52"); kit.rod([gx, T + 0.48, -0.5], 0.07, 0.2, "#4a3428", undefined, 0.15); kit.rod([gx, T + 0.6, -0.5], 0.155, 0.04, IRON); jar(-1.88, T, -0.42, 0.24, 0.085, "#4a3428"); jar(-1.68, T, -0.5, 0.2, 0.08, "#94623e");

  // Plants: trailing from the top shelf, one hanging by the window, pots here and there
  const pot = (x: number, y: number, z: number, r: number, c = "#c2613a") => { kit.rod([x, y + r * 0.8, z], r * 0.75, r * 1.6, c, undefined, r); kit.rod([x, y + r * 1.55, z], r * 1.1, r * 0.35, "#d98350"); };
  pot(-4.0, 2.84, -0.72, 0.14); kit.bush(-4.0, 3.05, -0.7, 0.36, 26, 3); range(5).forEach((i) => kit.vine(-4.22 + i * 0.13, 3.05, -0.52, 0.7 + rnd(i, 4) * 0.85, i + 10));
  pot(-2.35, 2.84, -0.72, 0.13); kit.bush(-2.35, 3.05, -0.7, 0.32, 22, 6); range(6).forEach((i) => kit.vine(-2.55 + i * 0.1, 3.05, -0.5, 0.28 + rnd(i, 7) * 0.65, i + 20));
  const hx = -1.62, hy = 2.72, hz = -0.35; pot(hx, hy - 0.26, hz, 0.15, PAPER); for (const s of [-1, 0, 1]) kit.bar(new Vector3(hx + s * 0.15, hy, hz + (s ? 0 : 0.15)), new Vector3(hx, 3.7, hz), 0.009, "#d9b98a"); kit.bush(hx, hy, hz, 0.28, 24, 8); range(6).forEach((i) => kit.vine(hx - 0.22 + i * 0.088, hy + 0.02, hz + 0.1, 0.5 + rnd(i, 9) * 0.75, i + 30));
  pot(-3.98, T, -0.36, 0.17); kit.bush(-3.98, T + 0.28, -0.34, 0.44, 34, 12, 0.2);
  const sprig = (x: number, y: number, z: number, h: number, seed: number, n = 9) => { for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * 1.5, b = new Vector3(x + Math.sin(a) * h, y + Math.cos(a) * h * (0.7 + rnd(i, seed) * 0.4), z + (rnd(i, seed + 1) - 0.5) * 0.2); kit.bar(new Vector3(x, y, z), b, 0.008, "#5a2e22"); for (let k = 0; k < 4; k++) { const p = new Vector3(x, y, z).lerp(b, 0.5 + k * 0.16); p.x += (k % 2 ? 1 : -1) * 0.03; kit.berry(p, 0.026 + rnd(i + k, seed) * 0.009); if (k < 2) kit.leaf(p, new Vector3(k ? 1 : -1, 0.8, 0.3), 0.1, k ? "#4b8f42" : "#2f6b3c"); } } };
  pot(2.98, BAR, -0.74, 0.13); sprig(2.98, BAR + 0.2, -0.72, 0.38, 14);

  // Pendant lamps in brass
  const lamp = (x: number, y: number, z: number, s = 1) => { kit.rod([x, y + 0.95, z], 0.011, 1.5, IRON); kit.rod([x, y + 0.24 * s, z], 0.05 * s, 0.1 * s, "#94623e"); kit.rod([x, y + 0.13 * s, z], 0.3 * s, 0.16 * s, BRASS, { metal: 0.25, rough: 0.4 }, 0.09 * s, undefined, 24); kit.rod([x, y + 0.035 * s, z], 0.31 * s, 0.045 * s, "#b5722c", { rough: 0.45 }, 0.3 * s, undefined, 24); kit.box([x - 0.12 * s, y + 0.13 * s, z + 0.17 * s], [0.03, 0.09 * s, 0.02], "#fff1b8", { glow: 0.6 }, [-0.7, 0, 0]); const bulb = kit.ball([x, y - 0.01, z], 0.085 * s, "#fff3c4", { glow: 2.4 }); bulb.castShadow = false; bulb.userData.unlined = true; return bulb; };
  lamp(...LAMP); lamp(-3.0, 3.02, 0.35, 0.9);
  const halos: Mesh[] = []; for (const [x, y, z, r, o] of [[LAMP[0], LAMP[1] - 0.02, LAMP[2] + 0.34, 0.2, 0.7], [-3.0, 2.98, 0.7, 0.2, 0.7]]) { const m = new Mesh(new PlaneGeometry(r * 2, r * 2), new MeshBasicMaterial({ color: "#ff9a3c", alphaMap: disc(), transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.userData.unlined = true; m.userData.o = o; halos.push(m); world.add(m); }

  // Stools
  const stool = (x: number, z: number, seat: number) => { kit.rod([x, seat - 0.05, z], 0.25, 0.1, LEATHER, { rough: 0.5 }, 0.235, undefined, 24); kit.rod([x, seat - 0.11, z], 0.245, 0.03, "#46291f", undefined, 0.245, undefined, 24); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) kit.bar(new Vector3(x + a * 0.16, seat - 0.12, z + b * 0.14), new Vector3(x + a * 0.24, 0, z + b * 0.2), 0.022, IRON); kit.ring([x, seat * 0.42, z], 0.215, 0.016, "#5d6178", [Math.PI / 2, 0, 0]); };
  stool(-0.95, 0.75, 0.8); stool(-0.1, 0.8, 0.8); stool(0.75, 0.78, 0.8); stool(SEAT[0] + 0.12, SEAT[2] - 0.08, 0.86);

  // His coffee, and a book beside it
  kit.rod([CUP[0], BAR + 0.012, CUP[2]], 0.15, 0.018, PAPER, undefined, 0.16); cup(CUP[0], BAR + 0.02, CUP[2], PAPER, 1.25); kit.box([CUP[0] - 0.02, BAR + 0.12, CUP[2] + 0.105], [0.05, 0.05, 0.01], "#0088ff"); kit.box([0.1, BAR + 0.03, 0.12], [0.36, 0.06, 0.24], "#4262ab", undefined, [0, 0.25, 0]); kit.box([0.11, BAR + 0.08, 0.12], [0.31, 0.045, 0.22], "#a8323a", undefined, [0, -0.1, 0]);

  // Foreground: rug, two armchairs, a low table with a candle
  const rug = art(180, 90, (dot) => { dot(0, 0, 180, 90, "#7d2230"); dot(3, 3, 174, 84, "#f0dcb4"); dot(6, 6, 168, 78, "#a8323a"); for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) { const px = 14 + x * 15, py = 13 + y * 15; for (let k = 0; k < 6; k++) { dot(px + 5 - k, py + k, k * 2 + 1, 1, (x + y) % 2 ? "#f0dcb4" : "#26304f"); dot(px + 5 - k, py + 11 - k, k * 2 + 1, 1, (x + y) % 2 ? "#f0dcb4" : "#26304f"); } dot(px + 4, py + 4, 3, 3, "#d2743a"); } for (let x = 0; x < 180; x += 3) { dot(x, 0, 1, 2, "#f0dcb4"); dot(x, 88, 1, 2, "#f0dcb4"); } });
  const mat = new Mesh(new PlaneGeometry(2.7, 1.35), kit.paint("#ffffff", { map: rug }) as MeshStandardMaterial); mat.rotation.x = -Math.PI / 2; mat.position.set(-0.35, 0.012, 1.55); mat.receiveShadow = true; world.add(mat);
  const chair = (x: number, z: number, turn: number, plaid: boolean) => {
    const g = new Group(); g.position.set(x, 0, z); g.rotation.y = turn; kit.group.add(g); const c = { rough: 0.5 }, add = (at: At, size: At, color: string, tone = c as object) => kit.box(at, size, color, tone, undefined, g);
    add([0, 0.24, 0], [0.86, 0.3, 0.8], "#6c4030"); add([0, 0.42, 0.04], [0.62, 0.14, 0.72], "#a86c46"); add([0, 0.62, -0.36], [0.86, 0.72, 0.2], LEATHER); kit.mesh(new CylinderGeometry(0.12, 0.12, 0.86, 14), "#a86c46", [0, 0.97, -0.36], c, [0, 0, Math.PI / 2], g);
    for (const s of [-1, 1]) { add([s * 0.42, 0.38, 0.02], [0.18, 0.48, 0.8], LEATHER); kit.mesh(new CylinderGeometry(0.125, 0.125, 0.84, 14), "#a86c46", [s * 0.42, 0.62, 0.02], c, [Math.PI / 2, 0, 0], g); add([s * 0.42, 0.62, 0.445], [0.06, 0.06, 0.01], BRASS); add([s * 0.36, 0.05, 0.3], [0.08, 0.1, 0.08], "#241318"); }
    const cloth = art(24, 24, (dot) => { if (plaid) { dot(0, 0, 24, 24, "#28543f"); dot(0, 4, 24, 3, "#f0dcb4"); dot(4, 0, 3, 24, "#f0dcb4"); dot(0, 15, 24, 2, "#a8323a"); dot(15, 0, 2, 24, "#a8323a"); } else { dot(0, 0, 24, 24, "#f0dcb4"); for (let y = 0; y < 24; y += 8) for (let q = 0; q < 24; q += 8) { dot(q + 3, y + 1, 2, 6, "#5c9557"); dot(q + 1, y + 3, 6, 2, "#5c9557"); } } });
    if (plaid) { add([0.16, 0.86, -0.25], [0.4, 0.5, 0.03], "#ffffff", { map: cloth }); add([0.16, 1.1, -0.36], [0.4, 0.03, 0.26], "#ffffff", { map: cloth }); } else kit.box([-0.12, 0.72, -0.12], [0.44, 0.42, 0.12], "#ffffff", { map: cloth }, [-0.25, 0.1, 0.12], g);
  };
  chair(-2.55, 1.35, 0.75, true); chair(2.95, 1.55, -0.7, false);
  kit.rod([-3.05, 0.42, 2.35], 0.52, 0.06, "#a5623a", { rough: 0.45 }, 0.52, undefined, 28); kit.rod([-3.05, 0.375, 2.35], 0.5, 0.04, "#5e3a2a", undefined, 0.5, undefined, 28); kit.rod([-3.05, 0.2, 2.35], 0.05, 0.4, "#46291f");
  const candle = kit.rod([-2.82, 0.53, 2.4], 0.1, 0.16, "#ffb347", { glow: 1.1 }, 0.115); candle.castShadow = false; kit.box([-2.82, 0.53, 2.51], [0.03, 0.08, 0.01], "#fff3c4", { glow: 2 }); kit.rod([-3.2, 0.54, 2.35], 0.06, 0.2, "#6789c9", { rough: 0.3 }, 0.075); sprig(-3.2, 0.62, 2.35, 0.34, 18, 8);

  world.add(kit.finish());

  // Light: amber from the lamps, cold blue through the window
  world.add(new HemisphereLight("#8f8cc4", "#6e4a38", 0.8));
  const key = new DirectionalLight("#ffe3c0", 1.45); key.position.set(-2.4, 5, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -3, near: 0.5, far: 16 }); world.add(key);
  const moon = new DirectionalLight("#6f9bff", 1.6); moon.position.set(2.5, 3.2, -5); world.add(moon);
  const spot = new SpotLight("#ffcf94", 24, 7, 1.0, 0.7, 1.6); spot.position.set(LAMP[0], LAMP[1] - 0.05, LAMP[2] + 0.1); spot.target.position.set(LAMP[0] + 0.1, 0, LAMP[2] + 0.25); world.add(spot, spot.target);
  const near = new PointLight("#ffc988", 2.6, 4, 1.6); near.position.set(LAMP[0], LAMP[1] - 0.2, LAMP[2] + 0.75); const left = new PointLight("#ffc988", 6, 5, 1.6); left.position.set(-3.0, 2.8, 0.6); const flame = new PointLight("#ff9a3c", 1.4, 2, 1.7); flame.position.set(-2.8, 0.8, 2.5); world.add(near, left, flame);

  const face = new PointLight("#fff0e0", 2.4, 2.6, 1.4); face.position.set(1.15, 1.75, 1.25); world.add(face);

  // Coffee steam: two curling threads
  const steam = flecks(30, 0.036, "#ffffff"); world.add(steam);
  return { world, steam, halos, lights: [spot, near, flame] };
}
