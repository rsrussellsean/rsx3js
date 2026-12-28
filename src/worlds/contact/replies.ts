/** What the café does back when the cat is put somewhere: hearts, notes, wobbling flowers, a sinking cushion, piano keys and the record. */
import { BoxGeometry, DoubleSide, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, Vector2, type Camera, type Group, type Scene } from "three";
import { ease } from "@/components/avatar/cloth";
import { batting, KNEAD } from "./catPoses";
import { KEYS } from "./perches";
import type { Roamer } from "./roam";

/** Pieces of the room that move: each table's flowers, the sofa's seat, and the record. */
export interface Moving { flowers: Group[]; seat: Group; record: Group }

const drawn = (color: string) => { const m = new MeshStandardMaterial({ color, roughness: 1, side: DoubleSide }); m.userData.kind = "sprite"; return m; };
const cut = (points: number[][], size: number) => new ShapeGeometry(new Shape(points.map(([x, y]) => new Vector2(x * size, y * size))));

export class Replies {
  private hearts: Mesh[]; private notes: Mesh[]; private pressed: Mesh[]; private last = -1;
  constructor(scene: Scene, private moving: Moving) {
    const add = (g: ShapeGeometry | BoxGeometry, m: MeshStandardMaterial) => { const o = new Mesh(g, m); o.visible = false; scene.add(o); return o; };
    const heart = cut([[0, -2.5], [-2.5, 0], [-2.5, 1.5], [-1.5, 2.5], [-0.5, 2.5], [0, 1.7], [0.5, 2.5], [1.5, 2.5], [2.5, 1.5], [2.5, 0]], 0.026), red = drawn("#e2445c"); this.hearts = [0, 1].map(() => add(heart, red));
    const note = cut([[-2.4, -2.6], [-2.4, -1], [-1.6, -0.4], [-0.2, -0.4], [-0.2, 3.4], [2.6, 2.6], [2.6, 0.6], [1.6, 0.6], [1.6, 1.5], [0.9, 1.7], [0.9, -2], [0.2, -3.2], [-1.6, -3.2]], 0.03); this.notes = ["#ffd98a", "#fff1d6", "#f2a0b0"].map((c) => add(note, drawn(c)));
    const key = new BoxGeometry(0.096, 0.012, 0.21), dark = drawn("#a07c62"); this.pressed = [0, 1].map(() => add(key, dark));
  }
  /** The piano key it has just struck, counted from the left; null at any other moment. */
  struck: number | null = null; private beat = -1;
  /** `t` is world time; `calm` keeps everything still. */
  update(t: number, cat: Roamer, camera: Camera, calm: boolean, box: boolean) {
    const at = cat.lively || calm ? null : cat.perch, { doing, spent, x, y, z } = cat, dt = this.last < 0 ? 0 : Math.max(0, Math.min(0.2, t - this.last)); this.last = t;
    const rise = (list: Mesh[], on: boolean, from: number[], every: number) => list.forEach((m, i) => { const s = spent - 0.4 - i * every, k = (s / (every * list.length)) % 1; m.visible = on && s > 0; if (!m.visible) return; m.position.set(from[0] + 0.05 * Math.sin(k * 8 + i * 2) + (i - (list.length - 1) / 2) * (list.length > 2 ? 0.27 : 0.12), from[1] + k * 0.55, from[2]); m.quaternion.copy(camera.quaternion); m.scale.setScalar((box ? 1.35 : 1) * (ease(k, 0, 0.15) * (1 - ease(k, 0.8, 1)) + 0.01)); });
    rise(this.hearts, (at?.name === "desk" && doing === "petted") || (doing === "cheer" && !calm), [x + 0.3, y + 0.42, z + 0.1], 1.2);
    // The piano answers every step; the record player only once the cat is riding
    const playing = at?.name === "piano" && (doing === "creep" || doing === "play"), riding = at?.name === "record" && doing === "ride"; rise(this.notes, playing || riding, [x + 0.05, y + 0.62, z + 0.12], 0.6);
    const now = playing ? Math.floor(spent * 5) : -1, fresh = now >= 0 && now !== this.beat; this.beat = now; this.struck = null;
    this.pressed.forEach((m, i) => { const beat = Math.floor(spent * 5) % 2 === i; m.visible = playing && beat; if (!m.visible) return; const side = doing === "play" ? (i ? 0.1 : -0.1) : i ? 0.16 : -0.14, step = 0.104; m.position.set(Math.max(KEYS.x0, Math.min(KEYS.x1, KEYS.x0 + Math.round((x + side - KEYS.x0) / step) * step)), KEYS.top, KEYS.z); if (fresh) this.struck = Math.round((m.position.x - KEYS.x0) / step); });
    if (!calm) this.moving.record.rotation.y -= dt * (riding ? 4.4 : 1.8);
    this.moving.flowers.forEach((f, i) => { const hit = at?.name === "table" && at.part === i && doing === "bat" ? batting(spent) : 0; f.rotation.z = hit * 0.2 * Math.sin(spent * 13); f.rotation.x = hit * 0.08 * Math.cos(spent * 11); });
    const deep = at?.name !== "sofa" ? 0 : doing === "knead" ? 0.03 + 0.02 * Math.sin(spent * KNEAD) : 0.035; this.moving.seat.position.y += (deep ? -deep - this.moving.seat.position.y : -this.moving.seat.position.y) * 0.6;
  }
}
