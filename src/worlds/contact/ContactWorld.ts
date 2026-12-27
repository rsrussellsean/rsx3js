/** The Contact world: the café, the street and the dreamer, redrawn ten times a second like an old game. */
import { AmbientLight, Color, DoubleSide, Fog, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type Object3D, type WebGLRenderer } from "three";
import type { AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Dreamer } from "@/components/avatar/casual";
import { ease, mix } from "@/components/avatar/cloth";
import { undress } from "@/components/avatar/outfits";
import { CAFE, PixelStyle } from "@/styles3d/pixel";
import { newPose, type Frame } from "@/styles3d/screen";
import { dreamerPose, type Mood } from "./dreamer";
import { aimCamera, clampTurn, isTall } from "./camera";
import { buildGarden } from "./garden";
import { art } from "./kit";
import { BOARD, buildRoom, CUP, SEAT, TABLE } from "./room";

/** He is built a little smaller than life here, so his table and stool are too. */
const SIZE = 0.86, LIFT = TABLE - 0.66 * SIZE, FACING = -0.34;
/** Seconds from the close-up to the box view. */
const FLIGHT = 1.4;
export const FPS = 10;
export type Act = "wave" | "steam" | "type" | "send";
/** A place in the picture, as fractions of its width and height from the top left. */
export interface Spot { x: number; y: number; w: number; h: number }
export interface Layout { board: Spot | null; him: Spot; cup: Spot }

export class ContactWorld {
  readonly scene = new Scene(); readonly camera = new PerspectiveCamera(22, 1, 0.5, 260); readonly style = new PixelStyle(CAFE);
  private garden = buildGarden(); private room = buildRoom(); private wear = new Dreamer(); private seat = new Group(); private laptop: Object3D | null = null; private letter: Mesh;
  private drawn = -1; private shape = ""; private last: Record<Act, number> = { wave: -99, steam: -99, type: -99, send: -99 }; private woke = 0; private shoes: [MeshStandardMaterial, Color][] = [];
  zoom = 0; turn = 0; private goal = 0; private spin = 0; private turned = false; private before = -1; private busy = false; private warm = false;
  /** Called when the camera comes to rest, so the HTML can be laid out again. */
  onRest: () => void = () => {};
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  constructor() {
    const { scene, garden, room, seat, style } = this; style.lines = 270; style.dither = 0.012; style.rich = 1.06; style.warmBlacks = 0.12; style.reach = 45; scene.fog = new Fog("#0a1238", 400, 900); scene.background = new Color("#0a1238");
    scene.add(garden.near, garden.far, room.world, new AmbientLight("#4a4478", 0.35));
    seat.position.set(SEAT[0], LIFT, SEAT[2]); seat.rotation.y = FACING; seat.scale.setScalar(SIZE); scene.add(seat);
    this.letter = new Mesh(new PlaneGeometry(0.3, 0.2), new MeshBasicMaterial({ side: DoubleSide, map: art(24, 16, (dot) => { dot(0, 0, 24, 16, "#2c171b"); dot(1, 1, 22, 14, "#fff1d6"); for (let i = 0; i < 10; i++) { dot(1 + i, 1 + i * 0.8, 2, 1, "#a5623a"); dot(21 - i, 1 + i * 0.8, 2, 1, "#a5623a"); } dot(10, 7, 4, 4, "#0088ff"); }) })); this.letter.visible = false; this.letter.userData.unlined = true; scene.add(this.letter);
  }
  /** The laptop model arrives once loaded. */
  place(laptop: Object3D) { this.laptop = laptop; laptop.position.set(0, 0.6835, 0.43);  this.seat.add(laptop); this.drawn = -1;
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

  /** Go to the box view, or back to the close-up. */
  look(box: boolean) {
    this.goal = box ? 1 : 0; this.spin = 0; this.turned = true; if (this.calm) this.zoom = this.goal;
    // Heading back, the form is put in its close-up place at once, so it fades in where it belongs.
    if (!box) { const z = this.zoom; this.zoom = 0; this.onRest(); this.zoom = z; }
  }
  /** Turn the box by this many degrees; `spin` keeps it gliding once let go. */
  turnBy(d: number) { this.turn = clampTurn(this.turn + d); this.spin = 0; this.turned = true; }
  glide(perSecond: number) { this.spin = this.calm ? 0 : Math.max(-120, Math.min(120, perSecond)); }
  /** For still pictures of one moment. */
  hold(zoom: number, turn: number) { this.zoom = this.goal = zoom; this.turn = clampTurn(turn); this.turned = true; }

  /** Say where the live HTML belongs on the picture now. */
  layout(w: number, h: number): Layout {
    const { camera, zoom } = this; aimCamera(camera, zoom, this.turn, w, h);
    const p = new Vector3(), at = (x: number, y: number, z: number) => { p.set(x, y, z).project(camera); return [p.x / 2 + 0.5, 0.5 - p.y / 2]; }, metre = (x: number, y: number, z: number) => 1 / (2 * Math.tan((camera.fov * Math.PI) / 360) * -p.set(x, y, z).applyMatrix4(camera.matrixWorldInverse).z);
    const spot = (x: number, y: number, z: number, sw: number, sh: number): Spot => { const [cx, cy] = at(x, y, z), m = metre(x, y, z), fw = (sw * m) / camera.aspect, fh = sh * m; return { x: cx - fw / 2, y: cy - fh / 2, w: fw, h: fh }; };
    const bw = BOARD.w / 2 - 0.1, bh = BOARD.h / 2 - 0.1, corners = [[-bw, -bh], [bw, -bh], [-bw, bh], [bw, bh]].map(([x, y]) => at(BOARD.x + x, BOARD.y + y, BOARD.z)), xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]), x = Math.min(...xs), y = Math.min(...ys);
    return { board: isTall(w, h) && zoom === 0 ? null : { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }, him: spot(SEAT[0] - 0.05, 1.55, SEAT[2], 1.15, 1.9), cup: spot(CUP[0], CUP[1] + 0.16, CUP[2], 0.62, 0.62) };
  }

  /** Move the camera on; true while it is on its way. */
  private travel(dt: number) {
    const was = this.zoom; if (was !== this.goal) this.zoom = this.goal > was ? Math.min(this.goal, was + dt / FLIGHT) : Math.max(this.goal, was - dt / FLIGHT);
    if (this.spin) { const next = clampTurn(this.turn + this.spin * dt); if (next === this.turn) this.spin = 0; else this.turn = next; this.spin *= Math.exp(-dt * 4.5); if (Math.abs(this.spin) < 1.5) this.spin = 0; }
    // Each trip out starts from the best angle.
    if (this.zoom === 0) this.turn = 0;
    const moved = was !== this.zoom || this.turned || this.spin !== 0; this.turned = false; return moved;
  }
  /** What shows, how fine the pixels are, and which way the halos face, for this camera. */
  private dressView() {
    const { zoom, camera, garden, room, style } = this, away = Math.min(1, zoom / 0.45), fog = this.scene.fog as Fog;
    garden.base.visible = zoom > 0; garden.far.visible = zoom < 0.45; fog.near = mix(400, 44, Math.sqrt(away)); fog.far = mix(900, 50, Math.sqrt(away)); room.sign.visible = zoom > 0;
    style.lines = zoom > 0.5 ? 400 : 270; style.over = zoom > 0.5 ? 2 : 3;
    const to = new Vector3(0, 0, 1).applyQuaternion(camera.quaternion); for (const m of [...room.halos, ...garden.halos]) { m.quaternion.copy(camera.quaternion); m.position.copy(m.userData.at).addScaledVector(to, m.userData.front); }
  }

  draw(gl: WebGLRenderer, a: AvatarHandle, t: number, out: Frame["out"]) {
    const held = Math.floor(t * FPS + 1e-4) / FPS, shape = `${out.w}x${out.h}`; const resized = shape !== this.shape, moving = this.travel(this.before < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.before))); this.before = t;
    if (resized || moving) { this.layout(out.w, out.h); this.dressView(); this.shape = shape; } if (resized) this.drawn = -1; if (this.room.sign.userData.ready) { this.room.sign.userData.ready = false; this.drawn = -1; }
    // Between drawings the last picture is simply shown again, which costs almost nothing.
    const redraw = held !== this.drawn, fresh = redraw || moving, scene = this.scene, camera = this.camera;
    if (redraw) {
      this.drawn = held; const s = this.calm ? 0 : held; a.show(dreamerPose(this.calm ? 0.4 : held, this.mood(held))); newPose(gl); this.wear.update(a.rig); this.garden.update(s + 20);
      const M = new Matrix4(), { steam, halos } = this.room, hot = 1 - ease(held, this.last.steam + 1.6, this.last.steam + 3) * ease(held, this.last.steam, this.last.steam + 0.2), n = steam.count, extra = held - this.last.steam < 3 ? hot : 0;
      for (let i = 0; i < n; i++) { const k = ((this.calm ? 0.3 : s) * 0.32 + (i >> 1) / (n / 2)) % 1, side = i % 2 ? 1 : -1, size = i % 10 > 7 ? 0 : (0.75 + 0.35 * Math.sin(k * Math.PI)) * (1 - ease(k, 0.75, 1)) * (1 + extra * 0.35); M.makeScale(size, size * 1.2, 1).setPosition(CUP[0] + 0.12 + side * (0.03 + extra * 0.02) + Math.sin(k * 9 + side * 0.5 - s * 1.5) * (0.012 + k * 0.04), CUP[1] + 0.12 + k * (0.34 + extra * 0.4), CUP[2] + 0.16); steam.setMatrixAt(i, M); } steam.instanceMatrix.needsUpdate = true;
      const flick = this.calm ? 1 : 0.97 + 0.03 * Math.sin(held * 5.3) * Math.sin(held * 2.1); halos.forEach((m) => { (m.material as MeshBasicMaterial).opacity = m.userData.o * flick; });
      const go = (held - this.last.send) / 1.3; this.letter.visible = go >= 0 && go < 1 && !this.calm; if (this.letter.visible) { const k = ease(go); this.letter.position.set(mix(BOARD.x, 0.7, k), mix(BOARD.y - 0.5, TABLE + 0.35, k) + Math.sin(k * Math.PI) * 0.55, mix(0.5, SEAT[2] + 0.4, k)); this.letter.rotation.z = Math.sin(go * 9) * 0.22; this.letter.scale.setScalar(1 - ease(go, 0.8, 1) * 0.6); }
    }
    // The first picture also draws the box view once, unseen, so the first zoom out has nothing left to prepare.
    if (!this.warm) { this.warm = true; const { zoom } = this; this.zoom = 1 - Math.round(zoom); this.layout(out.w, out.h); this.dressView(); this.style.render({ gl, scene, camera, time: t, out }, true); this.zoom = zoom; this.layout(out.w, out.h); this.dressView(); }
    // The camera moving changes no shadows, so they are only drawn again when he moves.
    const shadows = gl.shadowMap, auto = shadows.autoUpdate; shadows.autoUpdate = false; if (redraw) shadows.needsUpdate = true;
    this.style.render({ gl, scene, camera, time: t, out }, fresh); shadows.autoUpdate = auto;
    if (this.busy && !moving) this.onRest(); this.busy = moving;
  }
  dispose() { this.style.dispose(); this.scene.traverse((o) => { const m = o as Mesh; if (m.isMesh && !m.userData.keep) m.geometry.dispose(); }); }
}
