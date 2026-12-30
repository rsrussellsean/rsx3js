/** Brass title plates and arrows. The metal is painted with the room; the lettering is laid over the painting so it stays readable. */
import { CanvasTexture, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, Shape, SphereGeometry, SRGBColorSpace, type BufferGeometry, type Object3D } from "three";
import { PROJECTS } from "@/content/projects";
import { RATIO, type Hang } from "./Museum";

const FONT = "'Times New Roman', Times, serif", rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
function sheet(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) { const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d")!); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; }
/** Gold laid on in long level strokes. */
const brass = () => { const t = sheet(512, 128, (g) => { g.fillStyle = "#d9a53c"; g.fillRect(0, 0, 512, 128); g.lineCap = "round"; const c = ["#b87f25", "#c9922f", "#e6b84e", "#f3d071", "#fbe59a", "#dba93f"]; for (let i = 0; i < 260; i++) { const x = rnd(i, 1) * 560 - 40, y = rnd(i, 2) * 128, l = 50 + rnd(i, 3) * 130; g.strokeStyle = c[Math.floor(rnd(i, 4) * 6)]; g.lineWidth = 3 + rnd(i, 5) * 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + (rnd(i, 6) - 0.5) * 12, x + l, y + (rnd(i, 7) - 0.5) * 6); g.stroke(); } }); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(2.2, 8); return t; };

interface Line { text: string; size: number; y: number; spaced: number }
const TEXEL = 1500;
let ruler: CanvasRenderingContext2D | undefined;
const wide = (l: Line) => { ruler ??= document.createElement("canvas").getContext("2d")!; ruler.font = `700 100px ${FONT}`; return (ruler.measureText(l.text).width / 100 + l.text.length * l.spaced) * l.size; };
/** Hand-lettered in dark umber: a little uneven, thin where the brush ran dry, with light caught on the lower edge. */
function lettering(lines: Line[], w: number, h: number) {
  const map = sheet(Math.ceil(w * TEXEL), Math.ceil(h * TEXEL), (g) => {
    g.textBaseline = "middle";
    for (const l of lines) { const px = l.size * TEXEL; g.font = `700 ${px}px ${FONT}`; let x = (w * TEXEL - wide(l) * TEXEL) / 2 + l.spaced * px / 2;
      [...l.text].forEach((c, i) => { const y = (h / 2 - l.y) * TEXEL + (rnd(i, l.text.length) - 0.5) * px * 0.05, tilt = (rnd(i, 9) - 0.5) * 0.045, adv = g.measureText(c).width;
        g.save(); g.translate(x + adv / 2, y); g.rotate(tilt); g.textAlign = "center"; g.fillStyle = "#fff0b0b0"; g.fillText(c, px * 0.025, px * 0.05); g.fillStyle = g.strokeStyle = "#2b1a0b"; g.lineWidth = px * 0.035; g.lineJoin = "round"; g.strokeText(c, 0, 0); g.fillText(c, 0, 0); g.restore(); x += adv + l.spaced * px; }); }
    g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.1 + rnd(i, 1) * 0.16; g.lineWidth = 1 + rnd(i, 2) * 3; const x = rnd(i, 3) * w * TEXEL, y = rnd(i, 4) * h * TEXEL; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 40 + rnd(i, 5) * 160, y + (rnd(i, 6) - 0.5) * 14); g.stroke(); }
  });
  return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
}
/** Square-notched body with a rounded end on each side. */
function outline(w: number, h: number) { const s = new Shape(), r = h * 0.37, x = w / 2 - r, y = h / 2; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, -r); s.absarc(x, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(x, y); s.lineTo(-x, y); s.lineTo(-x, r); s.absarc(-x, 0, r, Math.PI / 2, Math.PI * 1.5, false); s.lineTo(-x, -y); return s; }

/** Each frame carries a small plate for the wall and a large one for the middle; `over` holds the lettering. */
export class Plates {
  readonly over = new Group();
  private gold = new MeshStandardMaterial({ map: brass(), roughness: 0.45, metalness: 0.15 }); private pin = new MeshStandardMaterial({ color: "#f6d87c", roughness: 0.3, metalness: 0.2 }); private rim = new MeshStandardMaterial({ color: "#7a4c18", roughness: 0.6 });
  private sets: { wall: Group; hero: Group; ink: [Mesh, Mesh]; back: Mesh }[]; private arrows = new Group(); private signs: Mesh[] = []; private out = new Matrix4().makeTranslation(0, 0, 0.022);
  constructor() {
    for (const m of [this.gold, this.pin, this.rim]) m.userData.kind = "white";
    const hide = new MeshBasicMaterial({ colorWrite: false }), behind = new PlaneGeometry(1.15, RATIO + 0.15);
    this.sets = PROJECTS.map((p, i) => {
      const small: Line[] = [{ text: p.name.toUpperCase(), size: 0.076, y: -0.002, spaced: 0.05 }], large: Line[] = [{ text: p.name.toUpperCase(), size: 0.037, y: 0.019, spaced: 0.05 }, { text: `${i + 1} / ${PROJECTS.length} · ${p.kind}`, size: 0.029, y: -0.026, spaced: 0.015 }];
      const w1 = wide(small[0]) + 0.27, w2 = Math.max(0.5, Math.max(...large.map(wide)) + 0.2), wall = this.plate(w1, 0.165), hero = this.plate(w2, 0.122), ink: [Mesh, Mesh] = [lettering(small, w1, 0.165), lettering(large, w2, 0.122)], back = new Mesh(behind, hide);
      wall.position.set(0, -RATIO / 2 - 0.145, 0.1); for (const m of [...ink, back]) { m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = 1; this.over.add(m); }
      return { wall, hero, ink, back };
    });
    for (const s of [-1, 1]) { const g = new Group(), d = new Mesh(new CylinderGeometry(0.036, 0.036, 0.016, 28), this.gold), r = new Mesh(new CylinderGeometry(0.045, 0.045, 0.01, 28), this.rim); d.rotation.x = r.rotation.x = Math.PI / 2; r.position.z = -0.006; d.castShadow = true; g.add(d, r); g.name = String(s); this.arrows.add(g); const ink = lettering([{ text: s < 0 ? "‹" : "›", size: 0.075, y: 0.012, spaced: 0 }], 0.07, 0.07); ink.matrixAutoUpdate = false; ink.renderOrder = 1; this.signs.push(ink); this.over.add(ink); }
  }
  private plate(w: number, h: number) {
    const g = new Group(), add = (geo: BufferGeometry, m: MeshStandardMaterial, x = 0, z = 0) => { const k = new Mesh(geo, m); k.position.set(x, 0, z); k.castShadow = k.receiveShadow = true; g.add(k); return k; }, b = h * 0.03;
    add(new ExtrudeGeometry(outline(w, h), { depth: h * 0.06, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 14 }), this.gold);
    add(new ExtrudeGeometry(outline(w + h * 0.13, h * 1.13), { depth: h * 0.03, bevelEnabled: false, curveSegments: 14 }), this.rim, 0, -h * 0.06);
    for (const s of [-1, 1]) { const x = s * (w / 2 - h * 0.3); add(new CircleGeometry(h * 0.125, 18), this.rim, x, h * 0.1); add(new SphereGeometry(h * 0.09, 16, 10), this.pin, x, h * 0.1).scale.z = 0.6; }
    return g;
  }
  /** Before the room is painted: hang the plates and choose which size shows. */
  hang(frames: (Object3D | null)[], hang: Hang, room: Object3D) {
    const size = hang.tall ? 1.32 : 1, low = -RATIO / 2 - 0.085 - (size - 1) * 0.04, h = hang.hero;
    this.sets.forEach((s, i) => { const f = frames[i]; if (!f) return; if (s.wall.parent !== f) f.add(s.wall, s.hero); const big = f.scale.x > h.w * 0.62; s.hero.visible = big; s.wall.visible = !big && !hang.tall; s.hero.scale.setScalar(size); s.hero.position.set(0, low, 0.055); });
    if (this.arrows.parent !== room) room.add(this.arrows); this.arrows.position.set(...h.at); this.arrows.rotation.y = h.turn; this.arrows.scale.setScalar(h.w); for (const g of this.arrows.children) g.position.set(Number(g.name) * (hang.tall ? 0.555 : 0.46), low, 0.055);
  }
  /** After it is painted: lay the lettering on the plates where they now are. */
  letter() {
    for (const s of this.sets) { [s.wall, s.hero].forEach((g, k) => { s.ink[k].visible = g.visible && !!g.parent; s.ink[k].matrix.multiplyMatrices(g.matrixWorld, this.out); }); if (s.wall.parent) s.back.matrix.copy(s.wall.parent.matrixWorld); }
    this.arrows.children.forEach((g, i) => this.signs[i].matrix.multiplyMatrices(g.matrixWorld, this.out));
  }
  dispose() { const free = (o: Object3D) => o.traverse((m) => { if (m instanceof Mesh) { m.geometry.dispose(); const k = m.material as MeshBasicMaterial; k.map?.dispose(); k.dispose(); } }); free(this.over); free(this.arrows); for (const s of this.sets) { free(s.wall); free(s.hero); s.wall.removeFromParent(); s.hero.removeFromParent(); } this.arrows.removeFromParent(); }
}
