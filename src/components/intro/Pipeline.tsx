"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DepthTexture, HalfFloatType, LinearFilter, Matrix4, Mesh, NoBlending, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget } from "three";
import { applyCamera, cameraAt } from "@/animations/cameraTimeline";
import { screenMatrix } from "@/animations/transitionTimeline";
import { smooth, window4 } from "@/lib/curves";
import { COMPOSITE_FRAG, DOWN_FRAG, QUAD_VERT, UP_FRAG } from "@/shaders/composite";
import type { Director } from "./director";
import { startPrograms } from "./prewarm";

const MIPS = 5, SHUTTER = 1 / 80;

/** Renders the scene, bloom and grade, keeps the display transparent, and places the page behind it. */
export default function Pipeline({ director }: { director: Director }) {
  // The film drives the canvas's own camera, so the floor's reflection pass sees the same view.
  const { gl, scene, size, camera } = useThree();
  const p = useMemo(() => {
    const quality = director.quality, opts = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter };
    const main = new WebGLRenderTarget(4, 4, { ...opts, samples: quality.samples, depthTexture: new DepthTexture(4, 4, UnsignedIntType) });
    const down = Array.from({ length: MIPS }, () => new WebGLRenderTarget(4, 4, { ...opts, depthBuffer: false })), up = Array.from({ length: MIPS - 1 }, () => new WebGLRenderTarget(4, 4, { ...opts, depthBuffer: false }));
    const mat = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) => new ShaderMaterial({ vertexShader: QUAD_VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false });
    const downM = mat(DOWN_FRAG, { tSrc: { value: null }, uPx: { value: new Vector2() }, uFirst: { value: 0 } }), upM = mat(UP_FRAG, { tSrc: { value: null }, tAdd: { value: null }, uPx: { value: new Vector2() }, uMix: { value: 0.8 } });
    const comp = mat(COMPOSITE_FRAG, { tScene: { value: main.texture }, tDepth: { value: main.depthTexture }, tBloom: { value: up[0].texture }, uInvVP: { value: new Matrix4() }, uPrevVP: { value: new Matrix4() }, uRes: { value: new Vector2(1, 1) }, uKeep: { value: new Vector3() }, uBloom: { value: 0 }, uBlur: { value: 0 }, uHoleGlow: { value: 1 }, uVignette: { value: 0.55 }, uFlash: { value: 0 }, uFlashAt: { value: new Vector2(0.5, 0.5) }, uTime: { value: 0 }, uGrade: { value: 1 } });
    const quad = new Mesh(new PlaneGeometry(2, 2), comp), qs = new Scene(); quad.frustumCulled = false; qs.add(quad);
    return { main, down, up, downM, upM, comp, quad, qs, qc: new OrthographicCamera(-1, 1, 1, -1, 0, 1), cam: Object.assign(camera as PerspectiveCamera, { near: 0.05, far: 90 }), prev: new PerspectiveCamera(30, 1, 0.05, 90), px: new Vector2(), acc: { n: 0, sum: 0, slow: 0 } };
  }, [director, camera]);

  useEffect(() => () => { p.main.depthTexture?.dispose(); [p.main, ...p.down, ...p.up].forEach((r) => r.dispose()); [p.downM, p.upM, p.comp].forEach((m) => m.dispose()); p.quad.geometry.dispose(); }, [p]);

  // Warm-up asks for this: compile against the real render target so the programs match.
  useEffect(() => { let free: (() => void) | null = null; director.compile = async () => { director.update(1.7); gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production"; free?.(); free = startPrograms(gl, scene, p.cam, p.main, p.quad, [p.downM, p.upM], p.comp);
    // Not compileAsync: it throws, and never resolves, if a material is replaced while it waits.
    const programs = () => (gl.info.programs ?? []) as unknown as { isReady?: () => boolean }[], giveUp = performance.now() + 7000;
    while (performance.now() < giveUp && !programs().every((x) => x.isReady?.() ?? true)) await new Promise((r) => setTimeout(r, 16));
  }; return () => free?.(); }, [director, gl, scene, p]);

  // First in the frame: work out where everything is.
  useFrame((_, dt) => {
    const s = director.update(size.width / size.height); applyCamera(p.cam, s.scene.camera, size.width / size.height);
    if (s.avatar) { s.avatar.uniforms.uDissolve.value = s.fx.dissolve * director.tuning.dissolve; s.avatar.uniforms.uRimPower.value = director.tuning.rim * (1 + 0.8 * Math.min(s.fx.release + s.fx.impact, 1)); }
    // Warm-up frames and pauses are not playback, so they must not count against the frame rate.
    if (!director.playing || dt > 0.25) { p.acc.n = 0; p.acc.sum = 0; return; }
    p.acc.sum += dt; if (++p.acc.n === 20) { director.fps = 20 / p.acc.sum; p.acc.n = 0; p.acc.sum = 0; p.acc.slow = director.fps < 40 ? p.acc.slow + 1 : 0; if (process.env.NODE_ENV === "production" && p.acc.slow === 2) { p.acc.slow = 0; director.soften(); } }
  }, -2);

  // Last: draw it.
  useFrame(() => {
    const s = director.state; if (!s) return; const t = s.scene.t, aspect = size.width / size.height, k = director.tuning, q = director.quality;
    gl.getDrawingBufferSize(p.px); const w = Math.max(p.px.x, 2), h = Math.max(p.px.y, 2);
    if (p.main.width !== w || p.main.height !== h) { p.main.setSize(w, h); let a = w, b = h; p.down.forEach((r, i) => { a = Math.max(a >> 1, 2); b = Math.max(b >> 1, 2); r.setSize(a, b); if (i < MIPS - 1) p.up[i].setSize(a, b); }); }
    const pass = (m: ShaderMaterial, to: WebGLRenderTarget | null) => { p.quad.material = m; gl.setRenderTarget(to); gl.render(p.qs, p.qc); };
    gl.setClearColor(0x02040a, 1); gl.setRenderTarget(p.main); gl.clear(); gl.render(scene, p.cam);

    if (q.bloom) {
      p.down.forEach((r, i) => { const src = i ? p.down[i - 1] : p.main; p.downM.uniforms.tSrc.value = src.texture; p.downM.uniforms.uPx.value.set(1 / src.width, 1 / src.height); p.downM.uniforms.uFirst.value = i ? 0 : 1; pass(p.downM, r); });
      for (let i = MIPS - 2; i >= 0; i--) { const src = i === MIPS - 2 ? p.down[MIPS - 1] : p.up[i + 1]; p.upM.uniforms.tSrc.value = src.texture; p.upM.uniforms.tAdd.value = p.down[i].texture; p.upM.uniforms.uPx.value.set(1 / src.width, 1 / src.height); pass(p.upM, p.up[i]); }
    }
    const u = p.comp.uniforms, ndc = s.scene.laptop.position.clone().project(p.cam), hit = director.impactPoint.clone().project(p.cam), flying = window4(0.86, 0.92, 1.86, 1.94, t);
    applyCamera(p.prev, cameraAt(Math.max(t - SHUTTER, 0), aspect), aspect);
    u.uInvVP.value.multiplyMatrices(p.cam.projectionMatrix, p.cam.matrixWorldInverse).invert(); u.uPrevVP.value.multiplyMatrices(p.prev.projectionMatrix, p.prev.matrixWorldInverse);
    const dist = p.cam.position.distanceTo(s.scene.laptop.position); u.uKeep.value.set(ndc.x * 0.5 + 0.5, ndc.y * 0.5 + 0.5, flying * (0.46 / dist) / (2 * Math.tan((p.cam.fov * Math.PI) / 360)));
    u.uRes.value.set(w, h); u.uBlur.value = q.motionBlur ? k.motionBlur * (1 - smooth(6.35, 6.6, t)) : 0; u.uBloom.value = q.bloom ? 0.5 * k.bloom : 0;
    u.uHoleGlow.value = 1 - smooth(6.75, 7.3, t); u.uVignette.value = 0.55 * (1 - smooth(6.8, 7.4, t)); u.uTime.value = t; u.uFlash.value = s.fx.impact * 0.22 * k.electricity; u.uFlashAt.value.set(hit.x * 0.5 + 0.5, hit.y * 0.5 + 0.5);
    gl.setClearColor(0x000000, 0); pass(p.comp, null);

    const m = s.scene.laptop.screen > 0 ? screenMatrix(p.cam, s.scene.laptop, size.width, size.height) : null; director.onScreen(m?.facing ? m.css : null);
  }, 1);
  return null;
}
