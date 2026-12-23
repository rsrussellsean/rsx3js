"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BoxGeometry, BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Points, ShaderMaterial, Vector3 } from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";
import { hash } from "@/lib/curves";
import type { BuildState } from "@/animations/furnitureTimeline";
import type { Director } from "../intro/director";
import { ADDITIVE } from "./additive";

const vert = /* glsl */ `attribute vec3 aTo; attribute vec4 aR; uniform float uBuild, uEnergy, uTime; uniform vec2 uSpan; varying vec2 vUv; varying float vI, vSolid;
mat3 rot(vec3 a, float t){ float c = cos(t), s = sin(t), d = 1. - c; return mat3(c+a.x*a.x*d, a.x*a.y*d+a.z*s, a.x*a.z*d-a.y*s, a.x*a.y*d-a.z*s, c+a.y*a.y*d, a.y*a.z*d+a.x*s, a.x*a.z*d+a.y*s, a.y*a.z*d-a.x*s, c+a.z*a.z*d); }
void main(){ vUv = uv; float h = clamp((aTo.y - uSpan.x) / (uSpan.y - uSpan.x), 0., 1.); bool drift = aR.w > .90;
  float k = clamp((uBuild - .05 - h * .52 - aR.x * .14) / .26, 0., 1.), e = k * k * k * (k * (k * 6. - 15.) + 10.);
  float an = aR.y * 6.2832, R = .55 + aR.z * .85; vec3 from = vec3(aTo.x + cos(an) * R, aR.x * .5 + h * .9 * aR.z, aTo.z + sin(an) * R * .8), p;
  float size, grow = smoothstep(0., .16, uBuild - aR.x * .12);
  if (drift) { p = from + vec3(0., .35 + uBuild * .5 + aR.x * .7, 0.) ; p.x += sin(uTime * .8 + an) * .06; size = (.020 + .026 * aR.y) * grow * uEnergy; vSolid = 0.; }
  else { p = mix(from, aTo, e); p += vec3(sin(an * 3. + uTime * 3.), cos(an * 5. + uTime * 2.), sin(an * 7.)) * .05 * (1. - e); p.y += sin(3.1416 * e) * .16; size = (.0065 + .012 * aR.z) * grow * (1. - smoothstep(.93, 1., k)); vSolid = e; }
  vI = uEnergy; mat3 m = rot(normalize(vec3(aR.x - .5, .7, aR.z - .5)), (1. - e) * (an + uTime * 2.) ); gl_Position = projectionMatrix * viewMatrix * vec4(p + m * (position * size), 1.); if (size < .0004) gl_Position = vec4(2., 2., 2., 1.); }`;
const frag = /* glsl */ `varying vec2 vUv; varying float vI, vSolid; void main(){ vec2 e = min(vUv, 1. - vUv); float edge = smoothstep(.20, .06, min(e.x, e.y)); vec3 c = mix(vec3(.02, .34, 1.), vec3(.42, .62, .85), vSolid * .5); gl_FragColor = vec4(c * (edge * 1.15 + .10) * vI, 1.); }`;

/** Fragments that fly in and become the furniture. Targets are sampled from the real mesh. */
export function BuildFragments({ director, source, count, span, state }: { director: Director; source: Mesh; count: number; span: [number, number]; state: (s: NonNullable<Director["state"]>) => BuildState }) {
  const mesh = useMemo(() => {
    const g = new InstancedBufferGeometry().copy(new BoxGeometry(1, 1, 1) as unknown as InstancedBufferGeometry), to = new Float32Array(count * 3), r = new Float32Array(count * 4), p = new Vector3(); let seed = 1;
    const sampler = (new MeshSurfaceSampler(source) as MeshSurfaceSampler & { setRandomGenerator(f: () => number): MeshSurfaceSampler }).setRandomGenerator(() => hash(seed++, 3)).build();
    for (let i = 0; i < count; i++) { sampler.sample(p); p.toArray(to, i * 3); for (let k = 0; k < 4; k++) r[i * 4 + k] = hash(i + 0.5, k); }
    g.setAttribute("aTo", new InstancedBufferAttribute(to, 3)); g.setAttribute("aR", new InstancedBufferAttribute(r, 4)); g.instanceCount = count;
    const m = new Mesh(g, new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uBuild: { value: 0 }, uEnergy: { value: 0 }, uTime: { value: 0 }, uSpan: { value: span } }, ...ADDITIVE })); m.frustumCulled = false; m.renderOrder = 4; return m;
  }, [source, count, span]);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as ShaderMaterial).dispose(); }, [mesh]);
  useFrame(() => { const s = director.state; if (!s) return; const b = state(s), u = (mesh.material as ShaderMaterial).uniforms; u.uBuild.value = b.build; u.uEnergy.value = b.energy * director.tuning.particles; u.uTime.value = s.scene.t; mesh.visible = b.visible && b.energy > 0.005 && director.tuning.particles > 0; }, -0.5);
  return <primitive object={mesh} />;
}

const dv = /* glsl */ `attribute vec4 aR; uniform float uTime, uSize; uniform vec3 uAt; varying float vI; void main(){ vec3 b = vec3(7., 3.2, 6.), p = position * b + vec3(sin(uTime * .8 + aR.x * 6.3), uTime * .55 * (.4 + aR.y), cos(uTime * .6 + aR.z * 6.3)) * .25; p.y = mod(p.y, b.y); p.x = mod(p.x - uAt.x + b.x * .5, b.x) - b.x * .5 + uAt.x; p.z += uAt.z * .4; vec4 mv = viewMatrix * vec4(p, 1.); vI = (.12 + .5 * aR.w * aR.w) * smoothstep(.35, 1.2, -mv.z) * smoothstep(3.2, 3., p.y); gl_PointSize = uSize * (.5 + aR.y) / -mv.z; gl_Position = projectionMatrix * mv; }`;
const df = /* glsl */ `varying float vI; uniform float uGain; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.22, .48, 1.) * smoothstep(1., 0., d) * vI * uGain, 1.); }`;
export function Dust({ director, count }: { director: Director; count: number }) {
  const pts = useMemo(() => {
    const g = new BufferGeometry(), p = new Float32Array(count * 3), r = new Float32Array(count * 4); for (let i = 0; i < count; i++) { p[i * 3] = hash(i, 1) - 0.5; p[i * 3 + 1] = hash(i, 2); p[i * 3 + 2] = hash(i, 3) - 0.5; for (let k = 0; k < 4; k++) r[i * 4 + k] = hash(i, 5 + k); }
    g.setAttribute("position", new BufferAttribute(p, 3)); g.setAttribute("aR", new BufferAttribute(r, 4));
    const m = new Points(g, new ShaderMaterial({ vertexShader: dv, fragmentShader: df, uniforms: { uTime: { value: 0 }, uSize: { value: 18 }, uAt: { value: new Vector3() }, uGain: { value: 1 } }, ...ADDITIVE })); m.frustumCulled = false; return m;
  }, [count]);
  useEffect(() => () => { pts.geometry.dispose(); (pts.material as ShaderMaterial).dispose(); }, [pts]);
  useFrame(({ size, gl }) => { const s = director.state; if (!s) return; const u = (pts.material as ShaderMaterial).uniforms; u.uTime.value = s.scene.t; u.uAt.value.copy(s.scene.camera.target); u.uSize.value = (size.height / 60) * gl.getPixelRatio(); u.uGain.value = director.tuning.particles; }, -0.5);
  return <primitive object={pts} />;
}
