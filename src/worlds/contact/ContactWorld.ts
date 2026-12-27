/** The Contact world: the café, the street and the dreamer, redrawn ten times a second like an old game. */
import { AmbientLight, CanvasTexture, Color, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type Object3D, type WebGLRenderer } from "three";
import type { AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Dreamer } from "@/components/avatar/casual";
import { ease, mix } from "@/components/avatar/cloth";
import { undress } from "@/components/avatar/outfits";
import { CAFE, PixelStyle } from "@/styles3d/pixel";
import { newPose, type Frame } from "@/styles3d/screen";
import { dreamerPose, type Mood } from "./dreamer";
import { art, rnd } from "./kit";
import { BAR, buildRoom, CUP, SEAT } from "./room";
import { buildStreet } from "./street";

const EYE = 1.95, FAR = 9, MIDDLE = 1.46, TALL = 3.56, WIDE = 5.9, LIFT = BAR - 0.66, TURN = -1.0;
export const FPS = 10;
/** Where the menu board hangs: centre, then width and height. */
const BOARD = { x: -0.7, y: 2.13, z: 0.5, w: 1.62, h: 1.62 };
export type Act = "wave" | "steam" | "type" | "send";
/** A place in the picture, as fractions of its width and height from the top left. */
export interface Spot { x: number; y: number; w: number; h: number }
export interface Layout { board: Spot | null; him: Spot; cup: Spot }

export class ContactWorld {
  readonly scene = new Scene(); readonly camera = new PerspectiveCamera(22, 1, 0.5, 260); readonly style = new PixelStyle(CAFE);
  private street = buildStreet(); private room = buildRoom(); private wear = new Dreamer(); private seat = new Group(); private laptop: Object3D | null = null; private board = new Group(); private letter: Mesh;
  private drawn = -1; private shape = ""; private last: Record<Act, number> = { wave: -99, steam: -99, type: -99, send: -99 }; private woke = 0; private shoes: [MeshStandardMaterial, Color][] = [];
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor() {
    const { scene, street, room, seat, style } = this; style.lines = 270; style.dither = 0.018; style.rich = 1.06; style.warmBlacks = 0.12; scene.background = new Color("#0a1238");
    street.world.position.z = FAR; scene.add(street.world, room.world, new AmbientLight("#4a4478", 0.35));
    seat.position.set(SEAT[0], LIFT, SEAT[2]); seat.rotation.y = TURN; scene.add(seat); scene.add(this.board);
    this.letter = new Mesh(new PlaneGeometry(0.3, 0.2), new MeshBasicMaterial({ side: DoubleSide, map: art(24, 16, (dot) => { dot(0, 0, 24, 16, "#2c171b"); dot(1, 1, 22, 14, "#fff1d6"); for (let i = 0; i < 10; i++) { dot(1 + i, 1 + i * 0.8, 2, 1, "#a5623a"); dot(21 - i, 1 + i * 0.8, 2, 1, "#a5623a"); } dot(10, 7, 4, 4, "#0088ff"); }) })); this.letter.visible = false; this.letter.userData.unlined = true; scene.add(this.letter); this.hang();
  }
  /** The empty board the form is laid over: frame, slate and chains. */
  private hang() {
    const { x, y, z, w, h } = BOARD, box = (px: number, py: number, pz: number, sw: number, sh: number, color: string, map?: CanvasTexture) => { const m = new Mesh(new PlaneGeometry(sw, sh), new MeshStandardMaterial({ color, map: map ?? null, roughness: 0.8 })); m.position.set(x + px, y + py, z + pz); m.receiveShadow = true; this.board.add(m); };
    box(0, 0, 0, w, h, "#5c2f2a"); box(0, 0.012, 0.005, w - 0.03, h - 0.03, "#a5623a"); box(0, 0, 0.01, w - 0.1, h - 0.1, "#2c171b"); box(0, 0, 0.015, w - 0.12, h - 0.12, "#ffffff", art(128, 128, (dot) => { dot(0, 0, 128, 128, "#1b1f38"); for (let i = 0; i < 60; i++) dot(rnd(i, 1) * 128, rnd(i, 2) * 128, 3 + rnd(i, 3) * 9, 1, "#212646"); }));
    for (const s of [-1, 1]) for (let i = 0; i < 16; i++) box(s * (w / 2 - 0.16), h / 2 + 0.03 + i * 0.07, 0, i % 2 ? 0.018 : 0.04, 0.05, "#8d92a6");
  }
  /** The laptop model arrives once loaded. */
  place(laptop: Object3D) { this.laptop = laptop; laptop.position.set(0, 0.6835, 0.42); this.seat.add(laptop); this.drawn = -1;
    // The logo on the lid is enlarged until its letters survive at this size.
    laptop.traverse((o) => { const m = o as Mesh; if (!m.isMesh || m.name !== "LaptopLid_4" || m.userData.grown) return; const g = m.geometry.clone(); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new Vector3()); g.translate(-c.x, -c.y, -c.z).scale(2.5, 1, 2.7).translate(c.x, c.y, c.z); m.geometry = g; m.userData.grown = true; }); }

  enter(a: AvatarHandle) {
    undress(a.group, Dreamer.hides); this.seat.add(a.group); a.group.position.set(0, 0, 0); a.group.rotation.set(0, 0, 0); a.group.add(this.wear.group); this.drawn = -1; this.shoes = [];
    a.group.traverse((o) => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m && /^(Shoe|Sole)$/.test(m.name) && !this.shoes.some(([x]) => x === m)) { this.shoes.push([m, m.color.clone()]); m.color.set(m.name === "Shoe" ? "#e6e9f2" : "#b9c0d4"); } });
  }
  leave(a: AvatarHandle) { a.group.remove(this.wear.group); undress(a.group, null); for (const [m, c] of this.shoes) m.color.copy(c); }
  /** Something the visitor did, at world time `t`. */
  act(what: Act, t: number) { this.last[what] = t; this.woke = t; }

  private mood(t: number): Mood {
    const pulse = (from: number, hold: number) => ease(t, from, from + 0.35) * (1 - ease(t, from + hold, from + hold + 0.5)), { wave, type, send } = this.last, hello = Math.max(pulse(wave, 1.9), pulse(send + 1.3, 3.2));
    const reply = t - type < 0.9 ? 1 : 0, quiet = t - this.woke, cycle = quiet % 15, gaze = reply || quiet < 5 ? 0 : ease(cycle, 7, 7.8) * (1 - ease(cycle, 12.5, 13.2));
    return { wave: hello, gaze: gaze * (1 - hello), reply };
  }

  /** Frame the room for this screen, and say where the live HTML belongs on it. */
  layout(w: number, h: number): Layout {
    const { camera } = this, aspect = w / h, tall = aspect < 0.95;
    // Upright phones look at him alone, in the upper part of the screen; the form sits below.
    const width = tall ? 2.75 : Math.max(WIDE, TALL * aspect), high = width / aspect, cx = tall ? 1.42 : aspect < WIDE / TALL ? 0.05 : 0, cy = tall ? 1.6 - high * 0.27 : MIDDLE;
    camera.fov = (2 * Math.atan(high / 2 / FAR) * 180) / Math.PI; camera.aspect = aspect; camera.position.set(cx, EYE, FAR); camera.rotation.set(0, 0, 0);
    // Shift the picture instead of tilting the camera, so every upright stays upright.
    camera.setViewOffset(w, h, 0, ((EYE - cy) / high) * h, w, h); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); this.board.visible = !tall;
    const p = new Vector3(), at = (x: number, y: number, z: number) => { p.set(x, y, z).project(camera); return [p.x / 2 + 0.5, 0.5 - p.y / 2]; };
    const spot = (x: number, y: number, z: number, sw: number, sh: number): Spot => { const [l, t] = at(x - sw / 2, y + sh / 2, z), [r, b] = at(x + sw / 2, y - sh / 2, z); return { x: l, y: t, w: r - l, h: b - t }; };
    return { board: tall ? null : spot(BOARD.x, BOARD.y, BOARD.z, BOARD.w - 0.12, BOARD.h - 0.12), him: spot(SEAT[0], 1.85, 0, 1.15, 1.4), cup: spot(CUP[0], CUP[1] + 0.17, CUP[2], 0.42, 0.46) };
  }

  draw(gl: WebGLRenderer, a: AvatarHandle, t: number, out: Frame["out"]) {
    const held = Math.floor(t * FPS + 1e-4) / FPS, shape = `${out.w}x${out.h}`; if (shape !== this.shape) { this.layout(out.w, out.h); this.shape = shape; this.drawn = -1; }
    // Between drawings the last picture is simply shown again, which costs almost nothing.
    const fresh = held !== this.drawn, scene = this.scene, camera = this.camera;
    if (fresh) {
      this.drawn = held; const s = this.calm ? 0 : held; a.show(dreamerPose(this.calm ? 0.4 : held, this.mood(held))); newPose(gl); this.wear.update(a.rig); this.street.update(s + 20);
      const M = new Matrix4(), { steam, halos } = this.room, hot = 1 - ease(held, this.last.steam + 1.6, this.last.steam + 3) * ease(held, this.last.steam, this.last.steam + 0.2), n = steam.count, extra = held - this.last.steam < 3 ? hot : 0;
      for (let i = 0; i < n; i++) { const k = ((this.calm ? 0.3 : s) * 0.32 + (i >> 1) / (n / 2)) % 1, side = i % 2 ? 1 : -1, size = i % 10 > 7 ? 0 : (0.75 + 0.35 * Math.sin(k * Math.PI)) * (1 - ease(k, 0.75, 1)) * (1 + extra * 0.35); M.makeScale(size, size * 1.2, 1).setPosition(CUP[0] + side * (0.05 + extra * 0.02) + Math.sin(k * 9 + side * 0.5 - s * 1.5) * (0.012 + k * 0.04), BAR + 0.24 + k * (0.42 + extra * 0.32), CUP[2]); steam.setMatrixAt(i, M); } steam.instanceMatrix.needsUpdate = true;
      const flick = this.calm ? 1 : 0.97 + 0.03 * Math.sin(held * 5.3) * Math.sin(held * 2.1); halos.forEach((m) => { (m.material as MeshBasicMaterial).opacity = m.userData.o * flick; });
      const go = (held - this.last.send) / 1.3; this.letter.visible = go >= 0 && go < 1 && !this.calm; if (this.letter.visible) { const k = ease(go); this.letter.position.set(mix(BOARD.x, 1.42, k), mix(BOARD.y - 0.5, BAR + 0.35, k) + Math.sin(k * Math.PI) * 0.55, 0.62); this.letter.rotation.z = Math.sin(go * 9) * 0.22; this.letter.scale.setScalar(1 - ease(go, 0.8, 1) * 0.6); }
    }
    this.style.render({ gl, scene, camera, time: t, out }, fresh);
  }
  dispose() { this.style.dispose(); this.scene.traverse((o) => { const m = o as Mesh; if (m.isMesh && !m.userData.keep) m.geometry.dispose(); }); }
}
