/** Building blocks for the café: coloured solids, small hand-drawn prints, and leaves. Everything is modelled and lit; prints only add grain. */
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NearestFilter, Object3D, Quaternion, RepeatWrapping, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3, type Material, type Texture } from "three";

export type At = readonly [number, number, number];
/** The same "random" number every time for the same inputs. */
export const rnd = (i: number, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Art pixels in one metre at the window bar. Prints are drawn at this size so their grain lands on single pixels. */
export const GRAIN = 75;
export function art(w: number, h: number, paint: (dot: (x: number, y: number, w: number, h: number, c: string) => void, g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; paint((x, y, dw, dh, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(dw), Math.round(dh)); }, g);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.magFilter = t.minFilter = NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = RepeatWrapping; return t;
}
/** Boards with dark seams, a lit edge and a few flecks of grain. `[base, light, dark, seam]` */
export function boards(tones: readonly [string, string, string, string], width: number, upright = true, seed = 1) {
  const n = 8, W = n * width, H = 160;
  return art(upright ? W : H, upright ? H : W, (dot) => {
    const put = (a: number, b: number, w: number, h: number, c: string) => (upright ? dot(a, b, w, h, c) : dot(b, a, h, w, c));
    for (let i = 0; i < n; i++) {
      const x = i * width; put(x, 0, width, H, tones[0]); if (rnd(i, seed) > 0.62) put(x, 0, width, H, tones[2]);
      put(x + 1, 0, 1, H, tones[1]); put(x, 0, 1, H, tones[3]);
      for (let k = 0; k < 7; k++) put(x + 3 + Math.floor(rnd(i * 9 + k, seed + 1) * (width - 5)), rnd(i * 9 + k, seed + 2) * H, 1, 5 + rnd(i * 9 + k, seed + 3) * 22, k % 3 ? tones[2] : tones[1]);
      const cut = Math.floor(rnd(i, seed + 4) * H); if (!upright) put(x, cut, width, 1, tones[3]);
    }
  });
}

export interface Tone { map?: Texture; glow?: number; rough?: number; metal?: number }

/** Shade a colour toward black (k < 1) or white (k > 1). */
export const tone = (c: string, k: number) => { const x = new Color(c); if (k < 1) x.multiplyScalar(k * k); else x.lerp(new Color("#d3e4fa"), k - 1); return `#${x.getHexString()}`; };

/** Every colour in a merged shape keeps a number of its own, so the pixel style still outlines it. */
let piece = 0;

/** Work that can pause. `now` does it in one go; `gently` does it in short turns, so the page keeps moving meanwhile. */
export type Work<T> = Generator<void, T, void>;
export function now<T>(work: Work<T>): T { for (;;) { const step = work.next(); if (step.done) return step.value; } }
export async function gently<T>(work: Work<T>, turn = 8): Promise<T> {
  let from = performance.now(); for (;;) { const step = work.next(); if (step.done) return step.value; if (performance.now() - from > turn) { await new Promise((r) => setTimeout(r)); from = performance.now(); } }
}

/** One round shape for every ball of a kind; each ball is a scaled copy, far quicker than working it out again. */
const rounds = new Map<string, BufferGeometry>();
function sphere(r: number, across: number, down: number) {
  const key = `${across}|${down}`; let one = rounds.get(key); if (!one) rounds.set(key, (one = new SphereGeometry(1, across, down).toNonIndexed()));
  const g = one.clone(), p = g.getAttribute("position").array; for (let i = 0; i < p.length; i++) p[i] *= r; return g;
}

export class Kit {
  /** `plain`: colours are used as given, with darker sides and lighter tops. For the street, which the room's lamps must not touch. */
  constructor(private plain = false) {}
  group = new Group();
  private paints = new Map<string, MeshStandardMaterial>(); private leaves: { m: Matrix4; c: Color }[] = []; private berries: Matrix4[] = [];
  paint(color: string, { map, glow = 0, rough = 0.85, metal = 0 }: Tone = {}) {
    const key = [color, map?.uuid, glow, rough, metal].join(); let m = this.paints.get(key); if (!m && this.plain) { m = new MeshBasicMaterial({ color, map: map ?? null }) as unknown as MeshStandardMaterial; this.paints.set(key, m); }
    if (!m) { m = new MeshStandardMaterial({ color, map: map ?? null, roughness: rough, metalness: metal }); if (glow) { m.emissive = new Color(color); m.emissiveIntensity = glow; if (map) m.emissiveMap = map; } this.paints.set(key, m); }
    return m;
  }
  mesh(g: BufferGeometry, color: string, at: At, tone?: Tone, turn: At = [0, 0, 0], to: Object3D = this.group) { const m = new Mesh(g, this.paint(color, tone)); m.position.set(...at); m.rotation.set(...turn); m.castShadow = m.receiveShadow = true; to.add(m); return m; }
  box(at: At, size: At, color: string, look: Tone = {}, turn?: At, to?: Object3D) {
    const g = new BoxGeometry(...size);
    if (look.map) { // stretch prints by real size, so grain is the same everywhere
      const im = look.map.image as HTMLCanvasElement, uv = g.getAttribute("uv") as BufferAttribute, n = g.getAttribute("normal");
      for (let i = 0; i < uv.count; i++) { const side = Math.abs(n.getX(i)) > 0.5, top = Math.abs(n.getY(i)) > 0.5; uv.setXY(i, (uv.getX(i) * (side ? size[2] : size[0]) * GRAIN) / im.width, (uv.getY(i) * (top ? size[2] : size[1]) * GRAIN) / im.height); }
    }
    const m = this.mesh(g, color, at, look, turn, to); if (this.plain && !look.glow) (m as Mesh).material = [0.8, 0.66, 1.22, 0.5, 1, 1].map((k) => this.paint(tone(color, k), look)); return m;
  }
  rod(at: At, r: number, h: number, color: string, tone?: Tone, r2 = r, turn?: At, sides = 16, to?: Object3D) { return this.mesh(new CylinderGeometry(r2, r, h, sides), color, at, tone, turn, to); }
  cone(at: At, r: number, h: number, color: string, tone?: Tone, sides = 16) { return this.mesh(new ConeGeometry(r, h, sides), color, at, tone); }
  ball(at: At, r: number, color: string, tone?: Tone, squash = 1) { const m = this.mesh(sphere(r, this.plain ? 9 : 14, this.plain ? 6 : 10), color, at, tone); m.scale.y = squash; return m; }
  ring(at: At, r: number, thick: number, color: string, turn?: At, tone?: Tone) { return this.mesh(new TorusGeometry(r, thick, 8, 24), color, at, tone, turn); }
  /** A straight round bar between two points. */
  bar(a: Vector3, b: Vector3, r: number, color: string, tone?: Tone, r2 = r) { const m = this.rod([0, 0, 0], r, a.distanceTo(b), color, tone, r2, undefined, 6); m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()); return m; }

  leaf(at: Vector3, dir: Vector3, size: number, color: string) {
    const y = dir.clone().normalize(), z = new Vector3(0, 0.25, 1).addScaledVector(y, -new Vector3(0, 0.25, 1).dot(y)).normalize(), x = new Vector3().crossVectors(y, z);
    this.leaves.push({ m: new Matrix4().makeBasis(x, y, z).scale(new Vector3(size, size, size)).setPosition(at), c: new Color(color) });
  }
  berry(at: Vector3, r: number) { this.berries.push(new Matrix4().compose(at, new Quaternion(), new Vector3(r, r, r))); }
  /** A trailing vine with paired leaves. */
  vine(x: number, y: number, z: number, length: number, seed: number, size = 0.115) {
    const n = Math.round(length / 0.062);
    for (let i = 0; i < n; i++) {
      const k = i / n, side = i % 2 ? 1 : -1, r = rnd(i, seed), p = new Vector3(x + Math.sin(k * 5 + seed) * 0.05 + side * 0.025, y - k * length, z + 0.03 + r * 0.05);
      this.leaf(p, new Vector3(side * (0.75 + r * 0.5), -0.75 - rnd(i, seed + 1) * 0.5, 0.35), size * (1.12 - k * 0.45) * (0.8 + r * 0.4), GREENS[Math.floor(rnd(i, seed + 2) * 3.99)]);
    }
  }
  /** A bushy pot plant: leaves arch out from one point. */
  bush(x: number, y: number, z: number, r: number, count: number, seed: number, size = 0.16) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 * 2.6, lift = 0.25 + rnd(i, seed) * 1.0, d = new Vector3(Math.cos(a), lift, Math.sin(a) * 0.7).normalize(), out = r * (0.35 + rnd(i, seed + 1) * 0.65);
      this.leaf(new Vector3(x, y, z).addScaledVector(d, out), d.clone().add(new Vector3(0, -0.15, 0.15)), size * (0.75 + rnd(i, seed + 2) * 0.5), GREENS[Math.floor(rnd(i, seed + 3) * 3.99)]);
    }
  }
  /** Build something that will move: it keeps its own shapes, and turns about `at`. The caller adds it to the room. */
  part(at: At, build: () => void) {
    const { group, leaves, berries } = this, whole = new Group(), pivot = new Group(); this.group = new Group(); this.leaves = []; this.berries = []; build(); const made = this.finish();
    this.group = group; this.leaves = leaves; this.berries = berries; made.position.set(-at[0], -at[1], -at[2]); pivot.add(made); whole.position.set(...at); whole.add(pivot); return { whole, pivot };
  }
  /** Call once, when every leaf is placed. */
  finish() { return now(this.finishing()); }
  /** The same, in steps. */
  *finishing(): Work<Group> {
    if (!this.leaves.length && !this.berries.length) { yield* this.merge(); return this.group; }
    const g = new BufferGeometry(); // a folded diamond: two tones from one light
    g.setAttribute("position", new BufferAttribute(new Float32Array([0, 0, 0, -0.42, 0.42, 0.1, 0, 1, -0.04, 0, 0.45, -0.06, 0.42, 0.42, 0.1]), 3)); g.setIndex([0, 3, 1, 1, 3, 2, 0, 4, 3, 3, 4, 2]);
    const flat = g.toNonIndexed(); flat.computeVertexNormals(); const mat = new MeshStandardMaterial({ roughness: 0.75, side: DoubleSide }), mesh = new InstancedMesh(flat, mat, this.leaves.length);
    this.leaves.forEach(({ m, c }, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c); }); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.group.add(mesh);
    if (this.berries.length) { const b = new InstancedMesh(new SphereGeometry(1, 8, 6), this.paint("#d0342f", { rough: 0.4 }), this.berries.length); this.berries.forEach((m, i) => b.setMatrixAt(i, m)); b.frustumCulled = false; this.group.add(b); }
    yield* this.merge(); return this.group;
  }
  /** Everything still becomes a handful of meshes: plain colours are painted into the corners of one shape, prints and glows keep their own paint. */
  private *merge(): Work<void> {
    const lots = new Map<string, { paint: Material; cast: boolean; receive: boolean; unlined: boolean; parts: BufferGeometry[] }>(), gone: Mesh[] = [], shared = new Map<string, Material>(), numbers = new Map<Material, number>(); this.group.updateMatrixWorld(true);
    /** The paint a piece is drawn with, and the colour to put into the piece itself when that paint is shared. */
    const common = (m: Material): [Material, Color | null] => {
      const s = m as MeshStandardMaterial; if (s.map || (s.emissive && s.emissive.getHex())) return [m, null];
      const key = this.plain ? "plain" : `${s.roughness}|${s.metalness}`; let c = shared.get(key); if (!c) shared.set(key, (c = this.plain ? new MeshBasicMaterial({ vertexColors: true }) : new MeshStandardMaterial({ vertexColors: true, roughness: s.roughness, metalness: s.metalness }))); c.userData.ids = true; return [c, s.color];
    };
    this.group.traverse((o) => { const m = o as Mesh; if (m.isMesh && !(m as InstancedMesh).isInstancedMesh) gone.push(m); });
    for (const m of gone) {
      yield;
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrixWorld);
      const add = (paint: Material, start: number, count: number) => {
        const [use, color] = common(paint), part = new BufferGeometry(); for (const [n, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) { const from = g.getAttribute(n); part.setAttribute(n, new BufferAttribute(from ? (from.array as Float32Array).slice(start * size, (start + count) * size) : new Float32Array(count * size), size)); }
        if (color) { const c = new Float32Array(count * 3); for (let i = 0; i < count; i++) color.toArray(c, i * 3); part.setAttribute("color", new BufferAttribute(c, 3)); let id = numbers.get(paint); if (!id) numbers.set(paint, (id = (piece++ % 250) + 1)); part.setAttribute("aId", new BufferAttribute(new Float32Array(count).fill(id / 255), 1)); }
        const unlined = !!m.userData.unlined, key = `${use.uuid}${m.castShadow}${m.receiveShadow}${unlined}`; let lot = lots.get(key); if (!lot) lots.set(key, (lot = { paint: use, cast: m.castShadow, receive: m.receiveShadow, unlined, parts: [] })); lot.parts.push(part);
      };
      if (Array.isArray(m.material)) for (const { start, count, materialIndex } of m.geometry.groups) add(m.material[materialIndex ?? 0], start, count); else add(m.material, 0, g.getAttribute("position").count); g.dispose();
    }
    for (const m of gone) { m.removeFromParent(); m.geometry.dispose(); }
    for (const { paint, cast, receive, unlined, parts } of lots.values()) { const m = new Mesh(mergeGeometries(parts), paint); m.castShadow = cast; m.receiveShadow = receive; if (unlined) m.userData.unlined = true; this.group.add(m); for (const p of parts) p.dispose(); yield; }
  }
}
export const GREENS = ["#2f6b3c", "#4b8f42", "#7fb548", "#24553a"];

/** Snow, steam and sparks: flat squares with no outline or shading. */
export function flecks(count: number, size: number, color: string) { const m = new InstancedMesh(new BoxGeometry(size, size, size), new MeshBasicMaterial({ color }), count); m.userData.unlined = true; m.frustumCulled = false; return m; }
