/** The side of the café past the board, mostly seen in the box view: piano, record player, flower pictures, guest tables, and the long green counter down the right edge. */
import { AdditiveBlending, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, Vector3, type Texture } from "three";
import { ROOM } from "./camera";
import { disc } from "./garden";
import { RECORD } from "./perches";
import type { Moving } from "./replies";
import { art, range, rnd, type At, type Kit } from "./kit";

/** What the room lends: its kit, its oak and the small things made there. */
export interface Tools {
  kit: Kit; world: Group; oak: Texture; lit: (m: Mesh) => Mesh; halo: (x: number, y: number, z: number, size: number, o: number, front?: number) => void;
  candle: (x: number, y: number, z: number, s?: number) => void; mug: (x: number, y: number, z: number) => void; book: (x: number, y: number, z: number, turn: number, c: string, s?: number) => void;
  flowers: (x: number, y: number, z: number, tones: string[], s?: number, tall?: number) => void; posy: (n: number, y: number, tones: string[], s?: number, tall?: number) => void; moving: Partial<Moving>; table: (x: number, z: number) => void; chair: (x: number, z: number, turn: number) => void; picture: (x: number, y: number, w: number, h: number, map: Texture) => void;
}
const IRON = "#26222e", BRASS = "#e0a03c", EDGE = "#d09a5e", GREEN = "#3a7356", CREAM = "#fff1d6", RED = "#d0342f", white = "#ffffff";

/** Returns where the guests' cups stand, so they can steam. */
export function buildParlour({ kit, world, oak, lit, halo, candle, mug, book, flowers, posy, moving, table, chair, picture }: Tools): At[] {
  const { d: D, h: H } = ROOM;

  // ---- Upright piano and its bench
  { const x = 6.5, wood = "#7a4630", dark = "#5a3224", light = "#a5683e", w = 1.62; kit.box([x, 0.68, 0.26], [w, 1.3, 0.44], wood); kit.box([x, 1.35, 0.28], [w + 0.1, 0.06, 0.54], light); kit.box([x, 0.4, 0.485], [w - 0.24, 0.5, 0.02], dark); kit.box([x, 1.06, 0.485], [w - 0.24, 0.36, 0.02], dark); kit.box([x, 1.06, 0.5], [w - 0.4, 0.24, 0.02], wood);
    kit.box([x, 0.7, 0.63], [w, 0.09, 0.36], wood); kit.box([x, 0.7, 0.815], [w + 0.01, 0.1, 0.015], light); for (const s of [-1, 1]) { kit.box([x + s * (w / 2 - 0.05), 0.8, 0.63], [0.1, 0.13, 0.36], wood); kit.rod([x + s * (w / 2 - 0.09), 0.34, 0.74], 0.045, 0.64, light, undefined, 0.06); kit.box([x + s * (w / 2 - 0.09), 0.04, 0.6], [0.13, 0.08, 0.42], dark); }
    kit.box([x, 0.765, 0.68], [w - 0.22, 0.03, 0.22], CREAM); range(27).forEach((i) => kit.box([x - 0.675 + i * 0.052, 0.782, 0.68], [0.006, 0.004, 0.22], "#a08a78")); range(27).forEach((i) => { if ([0, 1, 3, 4, 5].includes(i % 7)) kit.box([x - 0.675 + i * 0.052, 0.795, 0.635], [0.03, 0.03, 0.12], "#1a1622"); });
    for (const s of [-1, 1]) { kit.box([x + s * 0.13, 1.03, 0.54], [0.25, 0.3, 0.012], CREAM, undefined, [-0.15, 0, 0]); range(5).forEach((i) => kit.box([x + s * 0.13, 0.95 + i * 0.05, 0.562 - i * 0.0075], [0.19, 0.01, 0.006], "#7e5a4a", undefined, [-0.15, 0, 0])); }
    for (const s of [-1, 0, 1]) kit.box([x + s * 0.1, 0.09, 0.53], [0.045, 0.02, 0.12], BRASS); range(5).forEach((i) => kit.box([x - 0.6 + i * 0.075, 1.5, 0.28], [0.065, 0.24 + rnd(i, 81) * 0.05, 0.2], ["#2c4594", "#2f6644", "#8f2036", "#3567b0", "#46291f"][i])); candle(x + 0.05, 1.38, 0.3); flowers(x + 0.5, 1.38, 0.28, ["#f2b8c0", "#fff1d6", "#e88a94"], 1.15, 0.38);
    kit.box([x, 0.42, 1.2], [0.72, 0.1, 0.36], "#a8283a"); range(4).forEach((i) => kit.box([x - 0.27 + i * 0.18, 0.474, 1.2], [0.012, 0.006, 0.34], "#7a1f33")); kit.box([x, 0.35, 1.2], [0.74, 0.06, 0.38], wood); for (const a of [-1, 1]) for (const b of [-1, 1]) kit.box([x + a * 0.31, 0.17, 1.2 + b * 0.13], [0.06, 0.34, 0.06], light); }

  // ---- Record player on its cabinet
  { const x = 8.2; kit.box([x, 0.36, 0.36], [0.84, 0.64, 0.56], "#8c5638"); kit.box([x, 0.7, 0.36], [0.92, 0.05, 0.64], white, { map: oak }); for (const s of [-1, 1]) { kit.box([x + s * 0.2, 0.36, 0.645], [0.36, 0.5, 0.02], "#a5683e"); kit.box([x + s * 0.2, 0.36, 0.658], [0.26, 0.4, 0.012], "#7a4e34"); kit.ball([x + s * 0.05, 0.38, 0.675], 0.02, BRASS); kit.box([x + s * 0.36, 0.03, 0.56], [0.07, 0.06, 0.07], IRON); }
    const r = x + 0.05;
    kit.box([r, 0.78, 0.37], [0.6, 0.11, 0.48], "#5a3224"); kit.box([r, 0.84, 0.37], [0.56, 0.015, 0.44], "#3c2a2c"); 
    // The record turns, so it is its own piece, with a pale mark and two glints to show it
    { const { x: c, z } = RECORD, { whole, pivot } = kit.part([c, 0.857, z], () => { kit.rod([c, 0.857, z], 0.2, 0.02, "#1a1622", undefined, undefined, undefined, 28); kit.ring([c, 0.868, z], 0.14, 0.004, "#5a5468", [Math.PI / 2, 0, 0]); kit.rod([c, 0.87, z], 0.07, 0.012, RED); kit.box([c + 0.035, 0.878, z], [0.05, 0.006, 0.03], CREAM); for (const s of [-1, 1]) kit.box([c, 0.869, z + s * 0.135], [0.035, 0.004, 0.1], "#8a86a0"); }); world.add(whole); moving.record = pivot; }
    kit.bar(new Vector3(r + 0.23, 0.9, 0.22), new Vector3(r + 0.08, 0.885, 0.46), 0.012, "#d3dbe8"); kit.rod([r + 0.23, 0.88, 0.22], 0.03, 0.07, "#8fa3c4");
    const lid = new Group(); lid.position.set(r, 0.85, 0.14); lid.rotation.x = -0.35; kit.group.add(lid); for (const s of [-1, 1]) { kit.box([s * 0.29, 0.22, 0], [0.025, 0.44, 0.04], "#8a5638", undefined, undefined, lid); kit.box([0, 0.22 + s * 0.21, 0], [0.6, 0.025, 0.04], "#8a5638", undefined, undefined, lid); } kit.box([0, 0.22, -0.01], [0.56, 0.4, 0.01], "#8c90a6", undefined, undefined, lid); kit.box([-0.12, 0.24, 0], [0.06, 0.34, 0.006], "#b9c0d4", undefined, [0, 0, -0.5], lid); }

  // ---- Pressed-flower pictures
  const bloom = (w: number, h: number, seed: number) => art(w, h, (dot) => { dot(0, 0, w, h, "#f1dfba"); dot(2, 2, w - 4, h - 4, "#fff1d6"); const m = Math.floor(w / 2); range(h - 14).forEach((i) => dot(m + Math.round(Math.sin(i * 0.12 + seed) * 1.5), 9 + i, 1, 1, "#2f6644")); range(Math.floor((h - 22) / 5)).forEach((i) => { const s = i % 2 ? 1 : -1, y = 18 + i * 5; range(6).forEach((k) => dot(m + s * (k + 1) - (s < 0 ? 1 : 0), y - k * 0.7, 2, 2, k % 2 ? "#4b8f42" : "#2f6b3c")); }); const head = (x: number, y: number, r: number) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r + 1) dot(x + a, y + b, 1, 1, (a + b * 2 + 20) % 3 ? "#d0342f" : "#8f2036"); dot(x, y - 1, 1, 1, "#ffd98a"); }; head(m, 10, 4); if (h > 50) { head(m - 7, 20, 3); head(m + 7, 25, 3); } });
  picture(9.12, 2.2, 0.56, 0.86, bloom(42, 64, 1)); picture(9.86, 2.42, 0.38, 0.44, bloom(28, 33, 2)); picture(9.86, 1.82, 0.38, 0.44, bloom(28, 33, 4));

  // ---- Two glass pendants
  for (const [x, y, z] of [[7.62, 2.75, 0.75], [8.12, 2.45, 0.75]]) { kit.rod([x, (y + 0.2 + H) / 2, z], 0.012, H - y - 0.2, IRON); kit.rod([x, y + 0.2, z], 0.05, 0.12, "#a8702c"); lit(kit.ball([x, y, z], 0.16, "#ffb33e", { glow: 1 }, 1.05)); lit(kit.ball([x, y, z + 0.06], 0.11, "#fff1b8", { glow: 2 })); halo(x, y, z, 1.1, 0.7, 0.24); }

  // ---- Guest tables
  const cups: At[] = [], coffee = (x: number, y: number, z: number) => { mug(x, y, z); cups.push([x, y + 0.13, z]); };
  table(6.0, 3.3); chair(5.98, 2.58, 0.05); chair(6.03, 4.02, Math.PI - 0.05); posy(1, 0.63, [white, "#fff1d6", "#ffd98a"], 1.15, 0.36); book(5.7, 0.63, 3.5, 0.3, "#8f2036"); book(5.69, 0.7, 3.49, 0.12, "#2c4594", 0.9); candle(6.07, 0.63, 3.55); coffee(6.35, 0.63, 3.35);
  table(7.0, 6.1); chair(6.98, 5.38, 0.05); chair(7.03, 6.82, Math.PI - 0.05); candle(7.0, 0.63, 6.22); posy(2, 0.63, ["#fff1d6", "#f2b8c0"], 0.9, 0.36); coffee(6.7, 0.63, 6.15); coffee(7.3, 0.63, 6.15);

  // ---- Counter: gold-lined green doors on both sides under a long oak top
  const cx = 9.65, cw = 0.86, c0 = 1.15, c1 = 6.4, T = 0.96, len = c1 - c0; kit.box([cx, 0.48, (c0 + c1) / 2], [cw - 0.08, 0.84, len], GREEN); kit.box([cx, 0.04, (c0 + c1) / 2], [cw - 0.16, 0.08, len - 0.06], "#17302a"); kit.box([cx, T - 0.03, (c0 + c1) / 2], [cw + 0.06, 0.08, len + 0.04], white, { map: oak, rough: 0.5 }); for (const s of [-1, 1]) kit.box([cx + s * (cw / 2 + 0.035), T - 0.03, (c0 + c1) / 2], [0.015, 0.085, len + 0.04], EDGE);
  /** One door facing sideways (`s`) at `z`. */
  const door = (s: number, z: number, w: number, y: number, h: number) => { const x = cx + s * (cw / 2 - 0.03); kit.box([x, y, z], [0.03, h, w], "#336a4e"); kit.box([x + s * 0.014, y, z], [0.012, h - 0.14, w - 0.14], "#2b5a43"); for (const e of [-1, 1]) { kit.box([x + s * 0.02, y, z + e * (w / 2 - 0.07)], [0.012, h - 0.12, 0.03], BRASS); kit.box([x + s * 0.02, y + e * (h / 2 - 0.07), z], [0.012, 0.03, w - 0.13], BRASS); } };
  for (const s of [-1, 1]) range(8).forEach((i) => { const w = len / 8, z = c0 + w * (i + 0.5); door(s, z, w - 0.04, 0.49, 0.74); kit.box([cx + s * (cw / 2 + 0.01), 0.58, z + (i % 2 ? -1 : 1) * (w / 2 - 0.05)], [0.03, 0.15, 0.025], BRASS); });
  // Till, straws, boxes of tea
  kit.box([cx, T + 0.05, 1.62], [0.46, 0.1, 0.4], IRON); kit.box([cx + 0.04, T + 0.27, 1.56], [0.06, 0.32, 0.46], "#3a3646", undefined, [0, 0, 0.35]); kit.box([cx + 0.075, T + 0.28, 1.56], [0.02, 0.25, 0.38], "#6f86b0", undefined, [0, 0, 0.35]); kit.rod([cx + 0.1, T + 0.1, 2.12], 0.06, 0.18, "#c98a4e"); range(6).forEach((i) => kit.rod([cx + 0.1 + (rnd(i, 1) - 0.5) * 0.07, T + 0.24, 2.12 + (rnd(i, 2) - 0.5) * 0.07], 0.01, 0.2, i % 2 ? CREAM : RED)); kit.box([cx, T + 0.08, 2.4], [0.24, 0.14, 0.18], "#c98a4e"); kit.box([cx, T + 0.2, 2.4], [0.18, 0.1, 0.15], CREAM);
  // Grinder
  { const z = 2.86; kit.box([cx, T + 0.03, z], [0.28, 0.06, 0.24], IRON); kit.box([cx - 0.03, T + 0.24, z], [0.18, 0.38, 0.18], "#3a3646"); kit.box([cx + 0.1, T + 0.24, z], [0.1, 0.06, 0.08], "#8fa3c4"); kit.rod([cx - 0.02, T + 0.54, z], 0.08, 0.22, "#5a3428", { rough: 0.4 }, 0.15); kit.rod([cx - 0.02, T + 0.67, z], 0.155, 0.03, IRON); }
  // Espresso machine: its working side faces out
  { const g = new Group(); g.position.set(cx, T, 3.72); g.rotation.y = Math.PI / 2; kit.group.add(g); const b = (at: At, size: At, c: string) => kit.box(at, size, c, { rough: 0.35, metal: 0.15 }, undefined, g), r = (at: At, q: number, h: number, c: string, q2 = q, turn?: At) => kit.rod(at, q, h, c, { rough: 0.35, metal: 0.15 }, q2, turn, 14, g);
    b([0, 0.03, 0.04], [0.98, 0.06, 0.62], IRON); b([0, 0.27, -0.12], [0.94, 0.46, 0.3], "#aeb8cc"); b([0, 0.44, 0.06], [0.98, 0.18, 0.5], "#d3dbe8"); b([0, 0.54, 0.02], [1.02, 0.03, 0.6], "#8fa3c4"); b([0, 0.08, 0.16], [0.86, 0.03, 0.34], "#6a7088"); range(5).forEach((i) => { b([-0.36 + i * 0.18, 0.46, 0.315], [0.045, 0.045, 0.02], i === 2 ? RED : IRON); }); for (const x of [-0.24, 0.24]) { r([x, 0.32, 0.18], 0.06, 0.09, IRON); b([x, 0.3, 0.33], [0.04, 0.04, 0.22], "#5a3224"); r([x, 0.15, 0.18], 0.045, 0.09, white, 0.055); } r([0.45, 0.24, 0.24], 0.012, 0.3, "#d3dbe8");
    range(2).forEach((j) => range(3 - j).forEach((k) => range(5 - j).forEach((i) => r([-0.36 + j * 0.09 + i * 0.18, 0.6 + j * 0.085, -0.14 + j * 0.07 + k * 0.16], 0.05, 0.085, CREAM, 0.065)))); }
  // Syrups, a biscuit jar and trailing leaves on the pastry case
  range(3).forEach((i) => { const z = 4.52 + i * 0.16, c = ["#a8481f", "#8f2036", "#c9762c"][i]; kit.rod([cx + 0.12, T + 0.14, z], 0.055, 0.26, c, { rough: 0.3 }); kit.box([cx + 0.175, T + 0.13, z], [0.01, 0.1, 0.07], CREAM); kit.rod([cx + 0.12, T + 0.32, z], 0.02, 0.12, c, undefined, 0.04); kit.rod([cx + 0.12, T + 0.4, z], 0.024, 0.05, IRON); }); kit.box([cx + 0.12, T + 0.01, 4.68], [0.18, 0.03, 0.54], "#8a5638");
  kit.rod([cx + 0.08, T + 0.13, 5.32], 0.13, 0.24, "#e8b86c", { rough: 0.3 }); range(7).forEach((i) => kit.ball([cx + 0.08 + Math.cos(i * 2.4) * 0.11, T + 0.06 + i * 0.028, 5.32 + Math.sin(i * 2.4) * 0.11], 0.04, i % 2 ? "#c98a4e" : "#ffd98a")); kit.rod([cx + 0.08, T + 0.27, 5.32], 0.11, 0.04, "#8fa3c4"); kit.ball([cx + 0.08, T + 0.31, 5.32], 0.03, "#d3dbe8");
  kit.rod([cx + 0.05, T + 0.11, 6.02], 0.14, 0.2, "#c4703c", undefined, 0.17); kit.bush(cx + 0.05, T + 0.36, 6.05, 0.27, 40, 91, 0.16); kit.vine(cx + 0.3, T + 0.28, 6.18, 0.5, 92, 0.1);

  // ---- Pastry case at the counter's end, its curved glass towards the door
  { const z0 = 6.42, z1 = 7.55, base = 0.6, top = 1.42, w = 0.98, mid = (z0 + z1) / 2; kit.box([cx, 0.33, mid], [w, base - 0.08, z1 - z0], GREEN); kit.box([cx, 0.04, mid], [w - 0.08, 0.08, z1 - z0 - 0.06], "#17302a"); kit.box([cx, base, mid], [w + 0.06, 0.06, z1 - z0 + 0.06], "#c98a4e"); for (const s of [-1, 1]) { kit.box([cx + s * 0.235, 0.32, z1 + 0.012], [0.43, 0.42, 0.03], "#336a4e"); for (const e of [-1, 1]) { kit.box([cx + s * 0.235 + e * 0.17, 0.32, z1 + 0.03], [0.016, 0.34, 0.012], BRASS); kit.box([cx + s * 0.235, 0.32 + e * 0.17, z1 + 0.03], [0.35, 0.016, 0.012], BRASS); } kit.box([cx + s * 0.05, 0.36, z1 + 0.045], [0.025, 0.12, 0.03], BRASS); kit.box([cx + s * (w / 2 + 0.012), 0.32, mid], [0.03, 0.42, 0.95], "#336a4e"); }
    const arc = range(9).map((i) => { const a = (i / 8) * Math.PI / 2; return [base + 0.03 + Math.sin(a) * (top - base - 0.03), z1 - (1 - Math.cos(a)) * 0.72] as const; }); for (const s of [-1, 1]) { const x = cx + s * (w / 2 - 0.02); arc.slice(1).forEach(([y, z], i) => kit.bar(new Vector3(x, arc[i][0], arc[i][1]), new Vector3(x, y, z), 0.024, BRASS)); kit.bar(new Vector3(x, top, z1 - 0.72), new Vector3(x, top, z0 + 0.02), 0.024, BRASS); kit.bar(new Vector3(x, base, z0 + 0.03), new Vector3(x, top, z0 + 0.03), 0.024, BRASS); } for (const [y, z] of [[top, z0 + 0.03], [top, z1 - 0.72], [base + 0.04, z1]]) kit.box([cx, y, z], [w, 0.035, 0.035], BRASS);
    kit.box([cx, 1.0, z0 + 0.05], [w - 0.06, 0.8, 0.02], "#a5683e");
    const glass = new MeshBasicMaterial({ color: "#d3e4fa", transparent: true, opacity: 0.13, side: DoubleSide, depthWrite: false }); arc.slice(1).forEach(([y, z], i) => { const [y0, zz] = arc[i], m = new Mesh(new PlaneGeometry(w - 0.06, Math.hypot(y - y0, z - zz)), glass); m.position.set(cx, (y + y0) / 2, (z + zz) / 2); m.rotation.x = -Math.atan2(zz - z, y - y0); m.userData.unlined = true; world.add(m); });
    [[0.66, 7.22], [0.88, 6.98], [1.1, 6.72]].forEach(([y, z], r) => { kit.box([cx, y, z], [w - 0.1, 0.025, 0.34], "#ecd0a0"); kit.box([cx, y, z + 0.17], [w - 0.1, 0.03, 0.012], BRASS); range(4).forEach((i) => { const x = cx - 0.33 + i * 0.22; if (r === 2) { for (const [a, q, s] of [[-0.065, 0.02, 0.05], [0, -0.015, 0.068], [0.065, 0.02, 0.05]]) kit.ball([x + a, y + 0.06, z + 0.05 - q], s, a ? "#c9762c" : "#e8a040"); } else if (r === 1) { kit.rod([x, y + 0.045, z + 0.05], 0.085, 0.06, "#d99a58"); kit.ring([x, y + 0.078, z + 0.05], 0.05, 0.014, CREAM, [Math.PI / 2, 0, 0]); kit.ball([x, y + 0.08, z + 0.05], 0.02, "#f2b8c0"); } else { kit.rod([x, y + 0.04, z + 0.05], 0.07, 0.05, "#c98a4e", undefined, 0.09); range(4).forEach((k) => kit.ball([x + Math.cos(k * 1.57) * 0.038, y + 0.085, z + 0.05 + Math.sin(k * 1.57) * 0.038], 0.033, k % 2 ? RED : "#3a2c78")); } }); });
    halo(cx, 1.1, 7.0, 1.3, 0.22, 0.4); }

  // ---- Doormat at the way in, straight ahead of the board, and lamplight lying on the boards
  { const x = 3.96, z = D - 0.42; kit.box([x, 0.012, z], [1.5, 0.02, 0.62], "#a8283a"); kit.box([x, 0.02, z], [1.36, 0.012, 0.48], BRASS); kit.box([x, 0.026, z], [1.3, 0.01, 0.42], "#a8283a"); }
  for (const [x, z, sx, sz, o] of [[7.0, 3.3, 3.6, 3, 0.18], [7.0, 6.1, 2, 2.8, 0.16], [9.1, 5.0, 1.7, 4.2, 0.2]]) { const m = new Mesh(new PlaneGeometry(sx, sz), new MeshBasicMaterial({ color: "#ff9a3c", alphaMap: disc(), transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.userData.unlined = true; world.add(m); }
  return cups;
}
