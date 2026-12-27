/** Shared plumbing for full-screen style passes. */
import { NoBlending, ShaderMaterial, WebGLRenderer, WebGLRenderTarget, type Camera, type IUniform, type Scene } from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

export interface Frame { gl: WebGLRenderer; scene: Scene; camera: Camera; time: number; out: Out }
/** Where the finished picture goes, in device pixels. `target: null` is the screen. */
export interface Out { target: WebGLRenderTarget | null; x: number; y: number; w: number; h: number }
export interface Style { render(f: Frame): void; dispose(): void }

const quad = new FullScreenQuad();
const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

export const pass = (uniforms: Record<string, IUniform>, fragmentShader: string, defines: Record<string, string | number> = {}) =>
  new ShaderMaterial({ uniforms, defines, vertexShader: VERT, fragmentShader: `varying vec2 vUv;\n${fragmentShader}`, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });

export function draw(gl: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null) {
  gl.setRenderTarget(target); quad.material = material; quad.render(gl);
}
/** Point the renderer at an output rectangle. three's viewport is in CSS pixels, so undo its scaling. */
export function drawTo(gl: WebGLRenderer, material: ShaderMaterial, o: Out) { aimAt(gl, o); quad.material = material; quad.render(gl); }
export function aimAt(gl: WebGLRenderer, o: Out) {
  gl.setRenderTarget(o.target);
  if (o.target) return;
  const r = gl.getPixelRatio(); gl.setViewport(o.x / r, o.y / r, o.w / r, o.h / r); gl.setScissor(o.x / r, o.y / r, o.w / r, o.h / r); gl.setScissorTest(true);
}
/**
 * Call after re-posing a character and before drawing him again in the same frame.
 * three remembers which skeletons it has updated by a frame number that only moves
 * partway through render(), so a second world would be drawn with the first one's bones.
 */
export const newPose = (gl: WebGLRenderer) => { gl.info.render.frame++; };
export const fit = (t: WebGLRenderTarget, w: number, h: number) => { if (t.width !== w || t.height !== h) t.setSize(w, h); };
