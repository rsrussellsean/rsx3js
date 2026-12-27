/** Cloth as grids of points, re-laid every drawing from where his joints are. No weights to paint, and it hangs with gravity. */
import { BufferAttribute, BufferGeometry, CanvasTexture, DoubleSide, Mesh, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, Vector3, type Texture } from "three";

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (x: number, a = 0, b = 1) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Read a table of [x, value...] rows with smooth steps between them. */
export function along(table: number[][], x: number): number[] {
  if (x <= table[0][0]) return table[0].slice(1);
  for (let i = 1; i < table.length; i++) if (x <= table[i][0]) { const a = table[i - 1], b = table[i], k = ease(x, a[0], b[0]); return a.slice(1).map((v, n) => mix(v, b[n + 1], k)); }
  return table[table.length - 1].slice(1);
}

export function fabric(color: string, map?: Texture, name = "Cloth") { const m = new MeshStandardMaterial({ color, map: map ?? null, roughness: 0.9, side: DoubleSide }); m.name = name; return m; }

/** A picture drawn in code, used as cloth print. */
export function print(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d")!, w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = RepeatWrapping; return t;
}

export class Sheet {
  readonly mesh: Mesh; private at: BufferAttribute;
  constructor(readonly cols: number, readonly rows: number, material: MeshStandardMaterial, private closed = false) {
    const g = new BufferGeometry(), uv = new Float32Array(cols * rows * 2), index: number[] = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { uv.set([i / (cols - 1), j / (rows - 1)], (j * cols + i) * 2); if (i < cols - 1 && j < rows - 1) { const a = j * cols + i; index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); } }
    this.at = new BufferAttribute(new Float32Array(cols * rows * 3), 3); g.setAttribute("position", this.at); g.setAttribute("uv", new BufferAttribute(uv, 2)); g.setIndex(index);
    this.mesh = new Mesh(g, material); this.mesh.frustumCulled = false;
  }
  set(i: number, j: number, p: Vector3) { this.at.setXYZ(j * this.cols + i, p.x, p.y, p.z); }
  /** Call once every point is placed. */
  done() {
    this.at.needsUpdate = true; const g = this.mesh.geometry; g.computeVertexNormals(); if (!this.closed) return;
    const n = g.getAttribute("normal") as BufferAttribute; // hide the seam where the tube meets itself
    for (let j = 0; j < this.rows; j++) { const a = j * this.cols, b = a + this.cols - 1, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  }
}
/** A padded band laid along a path: collars, cords, edges. */
export function band(sheet: Sheet, path: { p: Vector3; n: Vector3 }[], width: number | ((k: number) => number), thick: number) {
  const across = new Vector3(), dir = new Vector3(), q = new Vector3(), last = path.length - 1;
  path.forEach(({ p, n }, j) => {
    dir.copy(path[Math.min(j + 1, last)].p).sub(path[Math.max(j - 1, 0)].p).normalize(); across.crossVectors(dir, n).normalize(); const w = typeof width === "number" ? width : width(j / last);
    for (let i = 0; i < sheet.cols; i++) { const u = (i / (sheet.cols - 1)) * 2 - 1; sheet.set(i, j, q.copy(p).addScaledVector(across, (u * w) / 2).addScaledVector(n, thick * Math.pow(1 - Math.pow(Math.abs(u), 4), 0.5))); }
  });
  sheet.done();
}
