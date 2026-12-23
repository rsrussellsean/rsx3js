"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector3 } from "three";
import { hash } from "@/lib/curves";
import type { Director } from "../intro/director";
import { ADDITIVE } from "./additive";

const COUNT = 150;
/** One set of light streaks with two lives: speed lines behind the laptop, then radial sparks at impact. */
const vert = /* glsl */ `attribute vec4 aR; attribute vec2 aQ; uniform float uTime, uTrail, uBurst, uImpact; uniform vec3 uFrom, uHit; varying float vK, vS, vI;
void main(){ vK = position.x; vS = position.y; vec3 a, b; float w;
  if (uImpact > .004) { float an = aR.x * 6.2832, ca = cos(an), sa = sin(an); vec3 X = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), Y = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 dir = X * ca + Y * sa; float g = 1. - pow(1. - uBurst, 3.), r0 = .09 + g * (.35 + 1.5 * aR.y), len = (.10 + .75 * aR.z) * (.35 + g); vec3 z = normalize(uHit - cameraPosition) * (.12 + .5 * aR.w); a = uHit + z + dir * r0; b = a + dir * len; w = .0035 + .007 * aQ.x; vI = uImpact * (.4 + 1.6 * aQ.y); }
  else { float ph = fract(aR.w + uTime * (1.5 + aQ.x * 2.)), len = .7 + 2.6 * aR.z; a = uFrom + vec3(-.25 - ph * 2.4, (aR.x - .5) * 1.5, (aR.y - .5) * 1.7); b = a - vec3(len, 0., 0.); w = .0025 + .006 * aQ.y * aQ.y; vI = uTrail * .55 * (.15 + aQ.x * aQ.x) * smoothstep(0., .15, ph) * smoothstep(1., .55, ph); }
  vec4 A = viewMatrix * vec4(a, 1.), B = viewMatrix * vec4(b, 1.), p = mix(A, B, position.x); vec3 s = normalize(cross(normalize(B.xyz - A.xyz + 1e-5), normalize(p.xyz))); p.xyz += s * position.y * w; gl_Position = projectionMatrix * p; if (vI < .004) gl_Position = vec4(2., 2., 2., 1.); }`;
const frag = /* glsl */ `varying float vK, vS, vI; void main(){ float d = 1. - abs(vS); gl_FragColor = vec4(mix(vec3(.02, .28, 1.), vec3(.6, .88, 1.), d * d * (1. - vK)) * d * vI * .95 * smoothstep(1., .1, vK) * smoothstep(0., .06, vK), 1.); }`;

export default function EnergyTrail({ director }: { director: Director }) {
  const mesh = useMemo(() => {
    const g = new InstancedBufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]), 3)); g.setIndex([0, 1, 2, 1, 3, 2]);
    const a = new Float32Array(COUNT * 4), b = new Float32Array(COUNT * 2); for (let i = 0; i < COUNT; i++) { for (let k = 0; k < 4; k++) a[i * 4 + k] = hash(i, k); b[i * 2] = hash(i, 8); b[i * 2 + 1] = hash(i, 9); }
    g.setAttribute("aR", new InstancedBufferAttribute(a, 4)); g.setAttribute("aQ", new InstancedBufferAttribute(b, 2)); g.instanceCount = COUNT;
    const m = new Mesh(g, new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uTime: { value: 0 }, uTrail: { value: 0 }, uBurst: { value: 0 }, uImpact: { value: 0 }, uFrom: { value: new Vector3() }, uHit: { value: director.impactPoint } }, ...ADDITIVE, side: 2 })); m.frustumCulled = false; m.renderOrder = 4; return m;
  }, [director]);
  useEffect(() => () => { mesh.geometry.dispose(); (mesh.material as ShaderMaterial).dispose(); }, [mesh]);
  useFrame(() => { const s = director.state; if (!s) return; const u = (mesh.material as ShaderMaterial).uniforms, k = director.tuning.electricity; u.uTime.value = s.scene.t; u.uTrail.value = s.fx.trail * k; u.uBurst.value = s.fx.burst; u.uImpact.value = s.fx.impact * k; u.uFrom.value.copy(s.scene.laptop.position); mesh.visible = s.fx.trail > 0.01 || s.fx.impact > 0.004; }, -0.5);
  return <primitive object={mesh} />;
}
