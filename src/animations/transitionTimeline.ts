import { Matrix4, PerspectiveCamera, Vector3, Vector4 } from "three";
import { LAPTOP } from "@/config/introConfig";
import type { LaptopState } from "./laptopTimeline";
import { screenFrame } from "./laptopTimeline";

/** Page size, in CSS pixels, of the 16:10 stage that covers a viewport. */
export function stageSize(vw: number, vh: number) {
  const r = LAPTOP.screen.w / LAPTOP.screen.h; return vw / vh > r ? { w: vw, h: vw / r } : { w: vh * r, h: vh };
}

/**
 * CSS matrix that lays the page onto the laptop's display as seen by `cam`.
 * Origin is the page's top-left viewport corner. Becomes identity when the
 * camera frames the display exactly, which is what makes the hand-over invisible.
 */
export function screenMatrix(cam: PerspectiveCamera, s: LaptopState, vw: number, vh: number): { css: string; m: number[]; facing: boolean } {
  const f = screenFrame(s), px = LAPTOP.screen.w / stageSize(vw, vh).w;
  const pv = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const o = f.center.clone().addScaledVector(f.right, (-vw / 2) * px).addScaledVector(f.up, (vh / 2) * px);
  const col = (v: Vector4) => { const c = v.applyMatrix4(pv); return [0.5 * vw * (c.x + c.w), 0.5 * vh * (c.w - c.y), 0, c.w]; };
  const x = col(new Vector4(f.right.x * px, f.right.y * px, f.right.z * px, 0)), y = col(new Vector4(-f.up.x * px, -f.up.y * px, -f.up.z * px, 0)), w = col(new Vector4(o.x, o.y, o.z, 1));
  const k = 1 / (Math.abs(w[3]) > 1e-6 ? Math.abs(w[3]) : 1e-6), m = [...x, ...y, 0, 0, 1, 0, ...w].map((v, i) => (i === 10 ? 1 : v * k));
  const facing = new Vector3().subVectors(cam.position, f.center).dot(f.normal) > 0;
  return { css: `matrix3d(${m.map((v) => +v.toFixed(9)).join(",")})`, m, facing };
}
