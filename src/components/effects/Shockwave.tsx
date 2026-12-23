"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Group, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import type { Director } from "../intro/director";
import { ADDITIVE } from "./additive";

const frag = /* glsl */ `varying vec2 vUv; uniform float uK, uI; void main(){ float r = length(vUv - .5) * 2., R = 1. - pow(1. - uK, 2.6); float w = mix(.03, .16, uK); float ring = smoothstep(w, 0., abs(r - R * .84)); float inner = smoothstep(R * .84, 0., r) * .12; gl_FragColor = vec4(mix(vec3(.02, .30, 1.), vec3(.55, .85, 1.), ring * ring) * (ring * ring + inner) * uI, 1.); }`;
const vert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

/** A camera-facing ring at the catch, then a wider one across the floor when the energy lets go. */
export default function Shockwave({ director }: { director: Director }) {
  const { group, hit, floor } = useMemo(() => {
    const make = (size: number) => new Mesh(new PlaneGeometry(size, size), new ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { uK: { value: 0 }, uI: { value: 0 } }, ...ADDITIVE, side: 2 }));
    const h = make(3.4), f = make(6), g = new Group(); f.rotation.x = -Math.PI / 2; f.position.y = 0.012; h.renderOrder = f.renderOrder = 3; g.add(h, f); return { group: g, hit: h, floor: f };
  }, []);
  useEffect(() => () => { for (const m of [hit, floor]) { m.geometry.dispose(); (m.material as ShaderMaterial).dispose(); } }, [hit, floor]);
  useFrame(() => {
    const s = director.state; if (!s) return; const k = director.tuning.electricity, set = (m: Mesh, a: number, i: number) => { const u = (m.material as ShaderMaterial).uniforms; u.uK.value = a; u.uI.value = i * k; m.visible = i > 0.005; };
    hit.position.copy(director.impactPoint); hit.quaternion.copy(s.scene.camera.rotation); set(hit, s.fx.burst, s.fx.burst > 0 && s.fx.burst < 1 ? (1 - s.fx.burst) ** 1.5 * 0.8 : 0);
    set(floor, s.fx.wave, s.fx.wave > 0 && s.fx.wave < 1 ? (1 - s.fx.wave) ** 1.6 * 0.6 : 0);
  }, -0.5);
  return <primitive object={group} />;
}
