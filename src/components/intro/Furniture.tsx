"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, Material, Mesh, MeshPhysicalMaterial } from "three";
import { accentAt, type BuildState } from "@/animations/furnitureTimeline";
import { dress, dressUniforms } from "@/components/avatar/dress";
import { BuildFragments } from "@/components/effects/DigitalParticles";
import { INTRO } from "@/config/introConfig";
import { buildUniforms, materialize } from "@/shaders/materialize";
import type { Director } from "./director";

type Pick = (s: NonNullable<Director["state"]>) => BuildState;

/** One piece of furniture that builds itself. The chair and the desk each run their own. */
export function Furniture({ director, url, span, cell, glow, solidAt, state, sampleFrom, fades, spread = 0 }: { director: Director; url: string; span: [number, number]; cell: number; glow: string; spread?: number; solidAt: number; state: Pick; sampleFrom: string; fades?: boolean }) {
  const gltf = useGLTF(url);
  const built = useMemo(() => {
    const scene = gltf.scene.clone(true), d = dressUniforms(), b = buildUniforms(span[0], span[1], cell, spread), extra = materialize(b);
    const std = (color: string, roughness: number, metalness: number, rim: number, grain = 0) => dress(new MeshPhysicalMaterial({ color, roughness, metalness, envMapIntensity: 0.65 }), d, { rim, grain, grainScale: 60, key: "build", extra });
    const top = std("#0b0c0f", 0.5, 0, 0.04); top.envMapIntensity = 0.16; top.specularIntensity = 0.35;
    const light = std("#000000", 0.5, 0, 0); light.emissive = new Color(glow);
    const set: Record<string, Material> = { Frame: std("#0d0e11", 0.45, 0.3, 0.35), Leather: std("#0f1013", 0.46, 0, 0.7, 0.05), Trim: std("#8d909a", 0.3, 1, 0.5), DeskTop: top, Glow: light };
    d.uNear.value.set(1.0, 1.9); const meshes: Mesh[] = []; let sample: Mesh | null = null;
    scene.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; m.material = set[(m.material as Material).name] ?? m.material; m.receiveShadow = true; m.frustumCulled = false; meshes.push(m); });
    scene.getObjectByName(sampleFrom)?.traverse((o) => { if ((o as Mesh).isMesh && !sample) sample = o as Mesh; });
    return { scene, d, b, set, light, meshes, sample: (sample ?? meshes[0]) as Mesh };
  }, [gltf, span, cell, glow, sampleFrom, spread]);
  useEffect(() => () => Object.values(built.set).forEach((m) => m.dispose()), [built]);
  useFrame(() => {
    const s = director.state; if (!s) return; const st = state(s); built.scene.visible = st.visible; built.b.uBuild.value = st.build; built.b.uEnergy.value = st.energy; built.b.uTime.value = s.scene.t;
    for (const m of built.meshes) m.castShadow = st.build > 0.75; built.light.emissiveIntensity = 2.1 * accentAt(s.scene.t, solidAt); built.d.uRimPower.value = director.tuning.rim * 0.8;
    built.d.uDissolve.value = fades ? s.fx.dissolve * director.tuning.dissolve : 0;
  }, -0.9);
  return <><primitive object={built.scene} /><BuildFragments director={director} source={built.sample} count={director.quality.particles} span={span} state={state} /></>;
}
Object.values(INTRO.models).forEach((m) => useGLTF.preload(m));
