"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, BufferAttribute, Mesh, ShaderMaterial, Vector3 } from "three";
import { hash } from "@/lib/curves";
import { NOISE, NOISE_UNIFORM } from "@/shaders/chunks";
import type { Director } from "../intro/director";
import { ADDITIVE } from "./additive";
import { LAPTOP } from "@/config/introConfig";

const MAX = 72, SEG = 28;

const vert = /* glsl */ `attribute vec3 aA, aB; attribute vec4 aP; varying float vS, vT, vI; uniform float uTick;
${NOISE}
vec3 bolt(float k, float seed, float amp){ vec3 p = mix(aA, aB, k); float env = sin(3.14159 * clamp(k, .0, 1.)); env = pow(env, .55); vec3 o = vec3(0.); float f = 5., a = 1.;
  for (int i = 0; i < 4; i++) { vec3 q = vec3(k * f, seed * 7.13 + float(i) * 3.7, uTick * .37 + seed); o += (noise3(q) - .5) * a; f *= 2.3; a *= .56; } return p + o * amp * env; }
void main(){ float k = position.x; vec3 p = bolt(k, aP.x, aP.y), n = bolt(min(k + .02, 1.), aP.x, aP.y) - bolt(max(k - .02, 0.), aP.x, aP.y);
  vec4 mv = viewMatrix * vec4(p, 1.); vec3 t = normalize((viewMatrix * vec4(n, 0.)).xyz + 1e-5); vec3 side = normalize(cross(t, normalize(mv.xyz)));
  float w = max(aP.z * (1. - .55 * k), .0024 * length(mv.xyz)); mv.xyz += side * position.y * w; vS = position.y; vT = k; vI = aP.w; gl_Position = projectionMatrix * mv; }`;
const frag = /* glsl */ `varying float vS, vT, vI; void main(){ float d = abs(vS), core = smoothstep(.16, .02, d), glow = pow(1. - d, 3.); float tip = smoothstep(1., .82, vT);
  gl_FragColor = vec4((vec3(.42, .72, 1.) * core * 2.1 + vec3(.02, .24, 1.) * glow * .75) * vI * tip, 1.); }`;

/** Lightning, rebuilt 30 times a second from the clock so any frame can be revisited exactly. */
export default function Electricity({ director }: { director: Director }) {
  const { mesh, A, B, P } = useMemo(() => {
    const g = new InstancedBufferGeometry(), v: number[] = [], idx: number[] = [];
    for (let i = 0; i <= SEG; i++) { v.push(i / SEG, -1, 0, i / SEG, 1, 0); if (i < SEG) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    g.setAttribute("position", new BufferAttribute(new Float32Array(v), 3)); g.setIndex(idx);
    const attr = (n: number) => { const a = new InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(DynamicDrawUsage); return a; };
    const a = attr(3), b = attr(3), p = attr(4); g.setAttribute("aA", a); g.setAttribute("aB", b); g.setAttribute("aP", p); g.instanceCount = 0;
    const m = new Mesh(g, new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uTick: { value: 0 }, uNoise: NOISE_UNIFORM }, ...ADDITIVE, side: 2 })); m.frustumCulled = false; m.renderOrder = 5;
    return { mesh: m, A: a, B: b, P: p };
  }, []);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as ShaderMaterial).dispose(); }, [mesh]);

  useFrame(() => {
    const s = director.state; if (!s) return;
    const { fx, scene, avatar } = s, t = scene.t, tick = Math.floor(t * 30), gain = director.tuning.electricity; let n = 0;
    const add = (a: Vector3, b: Vector3, seed: number, amp: number, w: number, i: number) => { if (n >= MAX || i <= 0.01) return; A.setXYZ(n, a.x, a.y, a.z); B.setXYZ(n, b.x, b.y, b.z); P.setXYZW(n, seed, amp, w, i * gain); n++; };
    const r = (i: number, j = 0) => hash(tick * 1.37 + i * 13.1, j + i), v = (x: number, y: number, z: number) => new Vector3(x, y, z);
    const rnd = (i: number, k: number) => v(r(i, 1) - 0.5, r(i, 2) - 0.5, r(i, 3) - 0.5).normalize().multiplyScalar(k);
    if (avatar && gain > 0) {
      const tips = ["index", "middle", "ring", "pinky", "thumb"].map((f) => avatar.rig.position(`${f}3R`).clone().lerp(avatar.rig.position(`${f}2R`), -0.7)), palm = avatar.rig.position("middle1R").clone();
      if (fx.hand > 0) {
        for (let i = 0; i < 5; i++) { if (r(i, 7) < 0.35) continue; const a = tips[i], b = tips[(i + 1 + Math.floor(r(i, 8) * 3)) % 5]; add(a, b, i + tick, 0.09, 0.011, fx.hand); }
        for (let i = 0; i < 7; i++) { if (r(i, 9) < 0.4) continue; const a = tips[i % 5]; add(a, a.clone().add(rnd(i + 20, 0.09 + 0.12 * r(i, 4))), i + 31 + tick, 0.07, 0.009, fx.hand * 0.9); }
        for (let i = 0; i < 2; i++) add(palm, tips[Math.floor(r(i, 5) * 5)], i + 57 + tick, 0.06, 0.008, fx.hand * 0.5);
      }
      if (fx.link > 0) for (let i = 0; i < 2; i++) add(tips[i + 1], scene.laptop.position.clone().add(v(0.42, 0.02, i * 0.1)), i + tick * 0.5, 0.6 + i * 0.3, 0.03 - i * 0.014, fx.link * (1.15 - i * 0.5));
      if (fx.release > 0.01) for (let i = 0; i < 13; i++) {
        const a0 = (i / 13) * Math.PI * 2 + r(i, 1) * 0.4, a1 = a0 + 0.55 + r(i, 2) * 0.5, R0 = 0.62 + 0.42 * r(i, 3), R1 = 0.7 + 0.5 * r(i, 4), y0 = 0.75 + r(i, 5) * 0.95, y1 = y0 + (r(i, 6) - 0.5) * 0.8;
        add(v(Math.cos(a0) * R0, y0, Math.sin(a0) * R0), v(Math.cos(a1) * R1, y1, Math.sin(a1) * R1), i + tick * 0.6, 0.34, 0.03, fx.release * (1.1 + 1.5 * r(i, 9)));
      }
      if (fx.residual > 0.01) for (let i = 0; i < 4; i++) { if (r(i, 6) < 0.55) continue; const a = tips[i]; add(a, a.clone().add(rnd(i + 70, 0.14)), i + tick, 0.06, 0.007, fx.residual * 0.7); }
    }
    if (fx.laptop > 0.01) {
      const L = scene.laptop, w = LAPTOP.width / 2, d = LAPTOP.depth / 2, edge = (u: number) => { const k = ((u % 1) + 1) % 1 * 4, i = Math.floor(k), f = k - i; return [[-w + 2 * w * f, -d], [w, -d + 2 * d * f], [w - 2 * w * f, d], [-w, d - 2 * d * f]][i]; };
      const at = (u: number, y: number, out = 1) => { const [x, z] = edge(u); return v(x * out, y, z * out).applyQuaternion(L.rotation).add(L.position); };
      for (let i = 0; i < 11; i++) { const u = r(i, 1), a = at(u, (r(i, 2) - 0.5) * 0.04); if (r(i, 3) < 0.25) continue; add(a, at(u + 0.08 + r(i, 4) * 0.12, (r(i, 5) - 0.5) * 0.05), i + 80 + tick, 0.09, 0.012, Math.min(fx.laptop, 1.2)); if (i % 3 === 0) add(a, a.clone().add(rnd(i + 90, 0.2)), i + 99 + tick, 0.1, 0.01, fx.laptop * 0.8); }
      if (fx.trail > 0) for (let i = 0; i < 9; i++) { const len = 0.9 + 1.7 * r(i, 6), a = at(0.76 + 0.2 * r(i, 1), 0); add(a, a.clone().add(v(-len, (r(i, 2) - 0.5) * 0.4 - 0.05, (r(i, 3) - 0.5) * 0.45)), i + 120 + tick * 0.7, 0.24, 0.024, fx.trail * (0.55 + 0.6 * r(i, 8))); }
    }
    if (fx.impact > 0.02) { const c = director.impactPoint; for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + r(i, 1) * 0.5, k = 0.3 + 0.55 * r(i, 2); add(c.clone(), c.clone().add(v(Math.cos(a) * k, Math.sin(a) * k, (r(i, 3) - 0.6) * 0.3)), i + 160 + tick, 0.16, 0.018, fx.impact * 0.8); } }
    mesh.geometry.instanceCount = n; mesh.visible = n > 0; if (n) { A.needsUpdate = B.needsUpdate = P.needsUpdate = true; } (mesh.material as ShaderMaterial).uniforms.uTick.value = tick;
  }, -0.5);
  return <primitive object={mesh} />;
}
