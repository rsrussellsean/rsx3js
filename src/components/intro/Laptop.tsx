"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, Material, Mesh, MeshBasicMaterial, MeshStandardMaterial, NoBlending, ShaderMaterial } from "three";
import { dress, dressUniforms } from "@/components/avatar/dress";
import { INTRO } from "@/config/introConfig";
import type { Director } from "./director";

/** While the display is on, it writes alpha 0: a window onto the real page behind the canvas. */
const display = () => new ShaderMaterial({ blending: NoBlending, uniforms: { uOn: { value: 0 } },
  vertexShader: `varying vec3 vN, vV; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
  fragmentShader: `varying vec3 vN, vV; uniform float uOn; void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 3.); vec3 c = vec3(.004, .007, .014) + vec3(.03, .07, .16) * f; float a = 1. - uOn; gl_FragColor = vec4(c * a, a); }` });

export default function Laptop({ director }: { director: Director }) {
  const gltf = useGLTF(INTRO.models.laptop);
  const built = useMemo(() => {
    const scene = gltf.scene.clone(true), u = dressUniforms(), screen = display();
    const std = (color: string, roughness: number, metalness: number, rim = 0.8) => dress(new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.6 }), u, { rim });
    const set: Record<string, Material> = { Chassis: std("#0b0c0f", 0.56, 0.1, 0.06), Edge: std("#9a9ca6", 0.26, 1, 0.8), Key: std("#08090b", 0.6, 0, 0.05), Deck: std("#0c0d10", 0.55, 0.1, 0.05), Bezel: std("#050507", 0.14, 0, 0.3), Screen: screen, Logo: new MeshBasicMaterial({ color: "#ffffff" }), Legend: new MeshBasicMaterial({ color: "#5fa8ff" }) };
    scene.traverse((o) => {
      const m = o as Mesh; if (!m.isMesh) return; m.material = set[(m.material as Material).name] ?? m.material; m.castShadow = (m.material !== screen); m.receiveShadow = true; m.frustumCulled = false;
      if (!m.geometry.attributes.uv) m.geometry.setAttribute("uv", new BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 2), 2));
    });
    return { scene, u, screen, set, lid: scene.getObjectByName("LaptopLid")! };
  }, [gltf]);
  useEffect(() => () => Object.values(built.set).forEach((m) => m.dispose()), [built]);
  useFrame(() => {
    const s = director.state; if (!s) return; const L = s.scene.laptop; built.scene.position.copy(L.position); built.scene.quaternion.copy(L.rotation); built.lid.rotation.x = L.open;
    built.screen.uniforms.uOn.value = L.screen; built.u.uRimPower.value = director.tuning.rim * (1 + 1.2 * Math.min(s.fx.laptop, 1));
  }, -0.9);
  return <primitive object={built.scene} />;
}
