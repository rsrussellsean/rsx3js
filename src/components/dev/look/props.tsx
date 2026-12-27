"use client";
/** Rough scenery helpers for the look test. */
import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import { CanvasTexture, Color, LineCurve3, Mesh, MeshBasicMaterial, MeshStandardMaterial, SRGBColorSpace, TubeGeometry, Vector3, type Curve, type Material } from "three";
import { INTRO, LAPTOP } from "@/config/introConfig";
import type { Kind } from "@/styles3d/gbuffer";

export type V3 = [number, number, number];
export interface Look { color: string; kind?: Kind; rough?: number; metal?: number; glow?: number }
export function useLook({ color, kind = "white", rough = 0.85, metal = 0, glow = 0 }: Look) {
  return useMemo(() => { const m = new MeshStandardMaterial({ color, roughness: rough, metalness: metal }); if (glow) { m.emissive = new Color(color); m.emissiveIntensity = glow; } m.userData.kind = kind; return m; }, [color, kind, rough, metal, glow]);
}
export function Box({ at, size, turn, ...look }: { at: V3; size: V3; turn?: V3 } & Look) {
  return <mesh position={at} rotation={turn} material={useLook(look)} castShadow receiveShadow><boxGeometry args={size} /></mesh>;
}
export function Cone({ at, r, h, sides = 7, turn, ...look }: { at: V3; r: number; h: number; sides?: number; turn?: V3 } & Look) {
  return <mesh position={at} rotation={turn} material={useLook(look)} castShadow receiveShadow><coneGeometry args={[r, h, sides]} /></mesh>;
}
export function Rod({ at, r, r2, h, turn, sides = 14, ...look }: { at: V3; r: number; r2?: number; h: number; turn?: V3; sides?: number } & Look) {
  return <mesh position={at} rotation={turn} material={useLook(look)} castShadow receiveShadow><cylinderGeometry args={[r2 ?? r, r, h, sides]} /></mesh>;
}
export function Tube({ curve, r, ...look }: { curve: Curve<Vector3>; r: number } & Look) {
  const geo = useMemo(() => new TubeGeometry(curve, curve instanceof LineCurve3 ? 1 : 48, r, 6), [curve, r]); return <mesh geometry={geo} material={useLook(look)} />;
}
const PARTS: Record<string, [Look, Look]> = {
  // [in the lit world, in the ink world]
  Frame: [{ color: "#0d0e11", rough: 0.45, metal: 0.3 }, { color: "#fff" }], Leather: [{ color: "#0f1013", rough: 0.46 }, { color: "#111", kind: "black" }], Trim: [{ color: "#8d909a", rough: 0.3, metal: 1 }, { color: "#fff" }],
  DeskTop: [{ color: "#0b0c0f", rough: 0.5 }, { color: "#fff" }], Glow: [{ color: "#0a7dff", glow: 2.6 }, { color: "#0088ff", kind: "accent" }],
  Chassis: [{ color: "#0b0c0f", rough: 0.5, metal: 0.1 }, { color: "#111", kind: "black" }], Edge: [{ color: "#9a9ca6", rough: 0.26, metal: 1 }, { color: "#fff" }], Key: [{ color: "#08090b" }, { color: "#111", kind: "black" }], Deck: [{ color: "#0c0d10" }, { color: "#fff" }],
  Bezel: [{ color: "#050507", rough: 0.2 }, { color: "#111", kind: "black" }], Screen: [{ color: "#9ecbff", glow: 0.9 }, { color: "#fff" }], Logo: [{ color: "#ffffff", glow: 0.9 }, { color: "#fff" }], Legend: [{ color: "#5fa8ff", glow: 0.7 }, { color: "#fff" }],
};
export function Model({ name, ink = false, open = false, at = [0, 0, 0], turn = [0, 0, 0], scale = 1 }: { name: "laptop" | "throne" | "desk"; ink?: boolean; open?: boolean; at?: V3; turn?: V3; scale?: number }) {
  const gltf = useGLTF(INTRO.models[name]);
  const scene = useMemo(() => {
    const s = gltf.scene.clone(true), set: Record<string, Material> = {};
    s.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const n = (m.material as Material).name, l = PARTS[n]?.[ink ? 1 : 0] ?? { color: "#888" };
      set[n] ??= (() => { const k = new MeshStandardMaterial({ color: l.color, roughness: l.rough ?? 0.8, metalness: l.metal ?? 0 }); if (l.glow) { k.emissive = new Color(l.color); k.emissiveIntensity = l.glow; } k.userData.kind = l.kind ?? "white"; return k; })(); m.material = set[n]; m.castShadow = m.receiveShadow = true; });
    if (open) s.getObjectByName("LaptopLid")!.rotation.x = LAPTOP.openAngle;
    return s;
  }, [gltf, ink, open]);
  return <primitive object={scene} position={at} rotation={turn} scale={scale} />;
}
export function Lettering({ text, at, width, color = "#f5f7ff" }: { text: string; at: V3; width: number; color?: string }) {
  const m = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 2048; c.height = 300; const g = c.getContext("2d")!; g.fillStyle = color; g.font = "700 210px 'Segoe UI', sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 1024, 150, 2000);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return new MeshBasicMaterial({ map: t, transparent: true });
  }, [text, color]);
  return <mesh position={at} material={m} userData={{ unlined: true }}><planeGeometry args={[width, (width * 300) / 2048]} /></mesh>;
}
