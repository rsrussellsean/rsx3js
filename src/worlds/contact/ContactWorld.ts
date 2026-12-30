/** The Contact world: the café, the street and the dreamer, redrawn ten times a second like an old game. */
import { AmbientLight, Color, DoubleSide, Fog, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Scene, Vector3, type Object3D, type WebGLRenderer } from "three";
import type { AvatarHandle } from "@/components/avatar/RsxAvatar";
import { Dreamer } from "@/components/avatar/casual";
import { ease, mix } from "@/components/avatar/cloth";
import { undress } from "@/components/avatar/outfits";
import { CAFE, PixelStyle } from "@/styles3d/pixel";
import { newPose, type Frame } from "@/styles3d/screen";
import { dreamerPose, type Mood } from "./dreamer";
import { Cat, GRIP } from "./cat";
import { aimCamera, clampTurn, isTall } from "./camera";
import { growGarden, type Garden } from "./garden";
import { art, gently, now } from "./kit";
import { stroke } from "./catPoses";
import { PERCHES } from "./perches";
import type { Heard } from "./cafeSound";
import { Replies } from "./replies";
import { AIR, CURIOUS, HEIGHTS, topAt } from "./roam";
import { BOARD, buildRoom, CUP, FACING, SEAT, TABLE } from "./room";

/** He is built a little smaller than life here, so his table and stool are too. */
const SIZE = 0.86, LIFT = TABLE - 0.66 * SIZE;
/** Seconds from the close-up to the box view. */
const FLIGHT = 1.4;
export const FPS = 10;
export type Act = "wave" | "steam" | "type" | "send";
/** A place in the picture, as fractions of its width and height from the top left. */
export interface Spot { x: number; y: number; w: number; h: number }
export interface Layout { board: Spot | null; him: Spot; cup: Spot }

/** Seconds before the cat first looks into the Send button, and at least this long between looks (up to half a minute more). */
const NEXT_LOOK = 120;
/** What the cat purrs through. */
const PURRS: ReadonlySet<string> = new Set(["petted", "flop", "happy", "purr", "knead", "chin"]);

export class ContactWorld {
  readonly scene = new Scene(); readonly camera = new PerspectiveCamera(22, 1, 0.5, 260); /** One set of picture buffers for each view, so the zoom never stops to make new ones. */
  private near = this.pixels(270, 3); private wide = this.pixels(480, 2);
  private room = buildRoom(); private cat = new Cat(); private wear = new Dreamer(); private seat = new Group(); private laptop: Object3D | null = null; private letter: Mesh; private replies: Replies;
  private drawn = -1; private shape = ""; private last: Record<Act, number> = { wave: -99, steam: -99, type: -99, send: -99 }; private woke = 0; private shoes: [MeshStandardMaterial, Color][] = [];
  zoom = 0; turn = 0; private goal = 0; private spin = 0; private turned = false; private before = -1; private busy = false; private warm = false;
  /** Called when the camera comes to rest, so the HTML can be laid out again. */
  onRest: () => void = () => {};
  /** Called with the cat's place in the picture whenever it is drawn again, or null when it is out of view. */
  onCat: (s: Spot | null) => void = () => {};
  /** Told at every drawing what there is to hear. */
  onHear: (h: Heard) => void = () => {};
  calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Build it without stopping the page. */
  static async gently() { const garden = await gently(growGarden()); await new Promise((r) => setTimeout(r)); return new ContactWorld(garden); }
  constructor(private garden: Garden = now(growGarden())) {
    const { scene, room, seat } = this; scene.fog = new Fog("#0a1238", 400, 900); scene.background = new Color("#0a1238");
    scene.add(garden.near, garden.far, room.world, this.cat.group, new AmbientLight("#4a4478", 0.35));
    seat.position.set(SEAT[0], LIFT, SEAT[2]); seat.rotation.y = FACING; seat.scale.setScalar(SIZE); scene.add(seat);
    this.replies = new Replies(scene, this.room.moving);
    this.letter = new Mesh(new PlaneGeometry(0.3, 0.2), new MeshBasicMaterial({ side: DoubleSide, map: art(24, 16, (dot) => { dot(0, 0, 24, 16, "#2c171b"); dot(1, 1, 22, 14, "#fff1d6"); for (let i = 0; i < 10; i++) { dot(1 + i, 1 + i * 0.8, 2, 1, "#a5623a"); dot(21 - i, 1 + i * 0.8, 2, 1, "#a5623a"); } dot(10, 7, 4, 4, "#0088ff"); }) })); this.letter.visible = false; this.letter.userData.unlined = true; scene.add(this.letter);
  }
  private pixels(lines: number, over: number) { return Object.assign(new PixelStyle(CAFE), { lines, over, dither: 0.012, rich: 1.06, warmBlacks: 0.12, reach: 62 }); }
  private get style() { return this.zoom > 0.5 ? this.wide : this.near; }
  /** The laptop model arrives once loaded. */
  place(laptop: Object3D) { this.laptop = laptop; laptop.position.set(0, 0.6835, 0.43);  this.seat.add(laptop); this.drawn = -1;
    // The logo on the lid is enlarged until its letters survive at this size.
    laptop.traverse((o) => { const m = o as Mesh; if (!m.isMesh || m.name !== "LaptopLid_4" || m.userData.grown) return; const g = m.geometry.clone(); g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new Vector3()); g.translate(-c.x, -c.y, -c.z).scale(2.5, 1, 2.7).translate(c.x, c.y, c.z); m.geometry = g; m.userData.grown = true; }); }

  enter(a: AvatarHandle) {
    undress(a.group, Dreamer.hides); this.seat.add(a.group); a.group.position.set(0, 0, 0); a.group.rotation.set(0, 0, 0); a.group.add(this.wear.group); this.drawn = -1; this.shoes = [];
    a.group.traverse((o) => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m && /^(Shoe|Sole|Shirt)$/.test(m.name) && !this.shoes.some(([x]) => x === m)) { this.shoes.push([m, m.color.clone()]); m.color.set(m.name === "Shoe" ? "#e6e9f2" : m.name === "Sole" ? "#b9c0d4" : "#101116"); } });
  }
  leave(a: AvatarHandle) { a.group.remove(this.wear.group); undress(a.group, null); for (const [m, c] of this.shoes) m.color.copy(c); }
  /** Something the visitor did, at world time `t`. */
  act(what: Act, t: number) {
    this.last[what] = t; this.woke = t; if (what !== "type" && what !== "send") return;
    const first = !this.wrote; this.wrote = true; if (this.calm) return; if (what === "send") this.cat.brain.cheer(); else if (first) this.cat.brain.leaveBe();
  }

  /** Told when the cat takes an interest in the Send button, and at each tap of its paw. */
  onNudge: (n: "near" | "tap" | "gone") => void = () => {};
  /** The clock is set by hand, for pictures: the cat lives through any jump in it. */
  leap = false;
  private bedded = false; private wrote = false; private nextLook = 0; private nudge = "gone";
  /** Waking from a nap, the cat goes to look into the Send button, until the visitor has begun to write; then not again for two minutes. */
  private lookIn(t: number, tall: boolean) {
    const { brain } = this.cat; brain.tempt = t >= this.nextLook && !this.wrote && !this.calm && this.zoom === 0 ? (tall ? CURIOUS.below : CURIOUS.board) : null;
    const now = this.zoom > 0 ? "gone" : brain.nosing; if (now !== "gone") this.nextLook = t + NEXT_LOOK; if (now !== this.nudge) { this.nudge = now; this.onNudge(now); }
  }

  /** He pets the cat while it enjoys that on his table; his hand comes and goes smoothly. */
  private petting = 0; private palm: [number, number, number] = [0.42, 1.2, 0.2];
  private pet() {
    const { brain } = this.cat, scratch = brain.doing === "flop" && brain.spent < 1.7, on = brain.perch?.name === "desk" && !brain.lively && (brain.doing === "petted" || scratch); this.petting = this.calm ? +on : Math.max(0, Math.min(1, this.petting + (on ? 0.2 : -0.25)));
    if (on) { const { along, lift } = scratch ? { along: 0.12 + 0.08 * Math.sin(brain.spent * 11), lift: 0 } : stroke(brain.spent), p = this.seat.worldToLocal(this.cat.top(along)); this.palm = [p.x - 0.03, p.y + 0.13 + lift, p.z - 0.01]; }
    return { k: this.petting, at: this.palm };
  }
  /** He looks down when it rubs round his chair. */
  private noticed = 0;
  private glance() { const { brain } = this.cat, on = brain.perch?.name === "him" && !brain.lively && (this.calm || brain.doing !== "rub" || brain.spent > 1); this.noticed = this.calm ? +on : Math.max(0, Math.min(1, this.noticed + (on ? 0.2 : -0.2))); return this.noticed; }
  private mood(t: number): Mood {
    const pulse = (from: number, hold: number) => ease(t, from, from + 0.35) * (1 - ease(t, from + hold, from + hold + 0.5)), { wave, type, send } = this.last, hello = Math.max(pulse(wave, 1.9), pulse(send + 1.3, 3.2));
    const reply = t - type < 0.9 ? 1 : 0, quiet = t - this.woke, cycle = quiet % 15, gaze = this.calm || reply || quiet < 5 ? 0 : ease(cycle, 7, 7.8) * (1 - ease(cycle, 12.5, 13.2));
    const pet = this.pet(); return { wave: hello * (1 - pet.k), gaze: gaze * (1 - hello) * (1 - pet.k), reply, pet, glance: this.glance() * (1 - hello) * (1 - pet.k) };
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
    return { board: isTall(w, h) && zoom === 0 ? null : { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }, him: spot(SEAT[0] - 0.05, LIFT + 1.12, SEAT[2], 1.15, 1.9), cup: spot(CUP[0], CUP[1] + 0.16, CUP[2], 0.62, 0.62) };
  }

  /** Carry the cat by the scruff to this point of the picture (fractions from the top left). Over the floor it follows the floor; higher up it is lifted against the back of the room. */
  carry(px: number, py: number) {
    const { camera } = this, eye = camera.position, ray = new Vector3(px * 2 - 1, 1 - py * 2, 0.5).unproject(camera).sub(eye), p = new Vector3(), on = (k: number) => p.copy(eye).addScaledVector(ray, k);
    // Of everything under the pointer, the highest thing comes first: a table top before the floor seen behind it.
    let grip = 0; for (const top of HEIGHTS) {
      grip = GRIP + 0.08 + top; const down = ray.y < -1e-4 ? (grip - eye.y) / ray.y : Infinity; on(Math.min(down, 1e4)); let k = down;
      if (p.z < AIR.z0) k = Math.min(k, (AIR.z0 - eye.z) / ray.z); if (this.zoom > 0.5 && p.x < AIR.x0 && ray.x < 0) k = Math.min(k, (AIR.x0 - eye.x) / ray.x);
      on(k); p.x = Math.max(AIR.x0, Math.min(AIR.x1, p.x)); p.z = Math.max(AIR.z0, Math.min(AIR.z1, p.z)); if (topAt(p.x, p.z) >= top - 0.001) break;
    }
    // The close-up looks in almost level, so there a place counts as pointed at when it is behind the pointer in the picture.
    if (this.zoom < 0.5) {
      let best = Infinity, x = 0, y = 0, z = 0;
      for (const { on: [x0, x1, z0, z1], at: [, az], top, near } of PERCHES) {
        if (!near) continue; const h = eye.clone().addScaledVector(ray, (az - eye.z) / ray.z), off = Math.abs(h.x - (x0 + x1) / 2) / near, up = h.y - top; if (off > 1 || up < -0.3 || up > 1.5) continue;
        // Pointing right at its top settles it, the nearest one first; below its foot most likely means something nearer.
        const flat = eye.clone().addScaledVector(ray, (top - eye.y) / ray.y);
        const miss = off + (up < 0 ? 0.45 - up * 8 : Math.abs(up - 0.45)) - (flat.x > x0 + 0.1 && flat.x < x1 - 0.1 && flat.z > z0 + 0.1 && flat.z < z1 - 0.1 ? 1 + az * 0.1 : 0); if (miss < best) { best = miss; x = h.x; y = Math.max(top + 0.04, h.y - GRIP); z = az; }
      }
      if (best < Infinity) return this.cat.brain.hold(x, y, z, Math.atan2(eye.x - x, eye.z - z) - 0.3);
    }
    this.cat.brain.hold(p.x, Math.max(grip, Math.min(3, p.y)) - GRIP, p.z, Math.atan2(eye.x - p.x, eye.z - p.z) - 0.3);
  }
  letGo() { const { brain } = this.cat; brain.release(); if (this.calm) { brain.settle(); this.drawn = -1; } }
  petCat() { if (!this.calm) this.cat.brain.pet(); }
  private seeCat() {
    const { camera, cat } = this, { x, y, z, carried } = cat.brain, p = new Vector3(x, y + (carried ? 0.48 : 0.27), z), m = 1 / (2 * Math.tan((camera.fov * Math.PI) / 360) * -p.clone().applyMatrix4(camera.matrixWorldInverse).z); p.project(camera);
    const w = (0.62 * m) / camera.aspect, h = (carried ? 1.05 : 0.66) * m, cx = p.x / 2 + 0.5, cy = 0.5 - p.y / 2; this.onCat(carried || (cx > w / 2 && cx < 1 - w / 2 && cy > 0 && cy < 1) ? { x: cx, y: cy, w, h } : null);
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
    const { zoom, camera, garden, room } = this, away = Math.min(1, zoom / 0.45), fog = this.scene.fog as Fog;
    garden.base.visible = zoom > 0; garden.far.visible = zoom < 0.45; fog.near = mix(400, 60, Math.sqrt(away)); fog.far = mix(900, 70, Math.sqrt(away)); room.sign.visible = zoom > 0; room.air.color.set("#9a90c4").lerp(new Color("#ffd9a8"), away * 0.55); room.air.intensity = mix(0.85, 1.35, away);
    const to = new Vector3(0, 0, 1).applyQuaternion(camera.quaternion); for (const m of [...room.halos, ...garden.halos]) { m.quaternion.copy(camera.quaternion); m.position.copy(m.userData.at).addScaledVector(to, m.userData.front); }
  }

  /** Get ready to draw without freezing the page. Call once he is in, and draw when it resolves; both views share what it builds. */
  prepare(gl: WebGLRenderer) { return this.near.prepare({ gl, scene: this.scene, camera: this.camera }); }
  draw(gl: WebGLRenderer, a: AvatarHandle, t: number, out: Frame["out"]) {
    const held = Math.floor(t * FPS + 1e-4) / FPS, shape = `${out.w}x${out.h}`; const resized = shape !== this.shape, moving = this.travel(this.before < 0 ? 0 : Math.min(0.1, Math.max(0, t - this.before))); this.before = t;
    if (resized || moving) { this.layout(out.w, out.h); this.dressView(); this.shape = shape; } if (resized) this.drawn = -1; if (this.room.sign.userData.ready) { this.room.sign.userData.ready = false; this.drawn = -1; }
    // Between drawings the last picture is simply shown again, which costs almost nothing.
    const { cat } = this; if (!this.bedded) { this.bedded = true; cat.brain.bed(isTall(out.w, out.h) && this.zoom === 0); } cat.brain.close = this.zoom < 0.5; const lively = cat.brain.lively; if (this.calm && !lively) cat.rest(t); else cat.live(lively ? t : held, this.leap);
    const redraw = held !== this.drawn, fresh = redraw || moving || lively, scene = this.scene, camera = this.camera;
    if (redraw) this.lookIn(held, isTall(out.w, out.h));
    if (redraw || lively) cat.update(this.calm ? 2 : held);
    if (redraw) {
      this.drawn = held; const s = this.calm ? 0 : held; a.show(dreamerPose(this.calm ? 0.4 : held, this.mood(held))); newPose(gl); this.replies.update(s, this.cat.brain, this.camera, this.calm, this.zoom > 0.5); this.onHear({ purring: !this.calm && !lively && PURRS.has(cat.brain.doing), key: this.replies.struck }); this.wear.update(a.rig); this.garden.update(s + 20); this.room.burn(s);
      const M = new Matrix4(), { steam, halos } = this.room, hot = 1 - ease(held, this.last.steam + 1.6, this.last.steam + 3) * ease(held, this.last.steam, this.last.steam + 0.2), n = steam.count, extra = held - this.last.steam < 3 ? hot : 0;
      for (let i = 0; i < n; i++) { const k = ((this.calm ? 0.3 : s) * 0.32 + (i >> 1) / (n / 2)) % 1, side = i % 2 ? 1 : -1, size = i % 10 > 5 ? 0 : 0.6 * (0.75 + 0.35 * Math.sin(k * Math.PI)) * (1 - ease(k, 0.75, 1)) * (1 + extra * 0.35); M.makeScale(size, size * 1.2, 1).setPosition(CUP[0] + 0.12 + side * (0.03 + extra * 0.02) + Math.sin(k * 9 + side * 0.5 - s * 1.5) * (0.012 + k * 0.04), CUP[1] + 0.12 + k * (0.34 + extra * 0.4), CUP[2] + 0.16); steam.setMatrixAt(i, M); } steam.instanceMatrix.needsUpdate = true;
      const flick = this.calm ? 1 : 0.97 + 0.03 * Math.sin(held * 5.3) * Math.sin(held * 2.1); halos.forEach((m) => { (m.material as MeshBasicMaterial).opacity = m.userData.o * flick; });
      const go = (held - this.last.send) / 1.3; this.letter.visible = go >= 0 && go < 1 && !this.calm; if (this.letter.visible) { const k = ease(go); this.letter.position.set(mix(BOARD.x, 0.7, k), mix(BOARD.y - 0.5, TABLE + 0.35, k) + Math.sin(k * Math.PI) * 0.55, mix(0.5, SEAT[2] + 0.4, k)); this.letter.rotation.z = Math.sin(go * 9) * 0.22; this.letter.scale.setScalar(1 - ease(go, 0.8, 1) * 0.6); }
    }
    if (fresh) this.seeCat();
    // The first picture also draws the box view once, unseen, so the first zoom out has nothing left to prepare.
    if (!this.warm) { this.warm = true; const { zoom } = this; this.zoom = 1 - Math.round(zoom); this.layout(out.w, out.h); this.dressView(); this.style.render({ gl, scene, camera, time: t, out }, true); this.zoom = zoom; this.layout(out.w, out.h); this.dressView(); }
    // The camera moving changes no shadows, so they are only drawn again when he moves.
    const shadows = gl.shadowMap, auto = shadows.autoUpdate; shadows.autoUpdate = false; if (redraw || lively) shadows.needsUpdate = true;
    this.near.open = this.zoom === 0 && !isTall(out.w, out.h); // the form is only there at rest in the close-up
    this.style.render({ gl, scene, camera, time: t, out }, fresh); shadows.autoUpdate = auto;
    if (this.busy && !moving) this.onRest(); this.busy = moving;
  }
  dispose() { this.near.dispose(); this.wide.dispose(); this.scene.traverse((o) => { const m = o as Mesh; if (m.isMesh && !m.userData.keep) m.geometry.dispose(); }); }
}
