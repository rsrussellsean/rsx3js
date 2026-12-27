"use client";

/**
 * The RSX avatar, reusable on any page. Drop it inside a React Three Fiber
 * <Canvas>:
 *
 *   <RsxAvatar pose="idle" expression="smirk" />
 *
 * The intro drives the same component frame by frame through `driver`.
 */
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import { Color, Group, MeshPhysicalMaterial, MeshStandardMaterial, SkinnedMesh, type Material } from "three";
import { clone as cloneSkinned } from "three/addons/utils/SkeletonUtils.js";
import { dress, dressUniforms, type DressUniforms } from "./dress";
import { EXPRESSIONS, mixFace, type ExpressionName } from "./expressions";
import { namedPose, type PoseName } from "./poses";
import { Rig, type Pose } from "./rig";

export const AVATAR_URL = "/models/rsx-avatar.glb";
/** `show` poses him at once, for callers that draw him several times a frame. */
export interface AvatarHandle { rig: Rig; uniforms: DressUniforms; group: Group; show: (p: Pose) => void }

interface Props {
  pose?: PoseName; expression?: ExpressionName;
  /** Full control: return the pose for this frame. Overrides pose and expression. */
  driver?: () => Pose | null;
  onReady?: (h: AvatarHandle) => void;
  position?: [number, number, number]; rotation?: [number, number, number]; scale?: number;
}

function materials(source: Record<string, Material>, u: DressUniforms): Record<string, Material> {
  const std = (color: string, roughness: number, o: Partial<{ grain: number; scale: number; rim: number; sheen: number; metalness: number; still: boolean }> = {}) =>
    dress(new MeshPhysicalMaterial({ color, roughness, metalness: o.metalness ?? 0, sheen: o.sheen ?? 0.01, sheenRoughness: 0.55, sheenColor: new Color("#8a93a8") }), u, { grain: o.grain, grainScale: o.scale, rim: o.rim, still: o.still });
  const eye = source.Eye as MeshStandardMaterial;
  const set: Record<string, Material> = {
    Skin: dress(new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.52, sheen: 0.12, sheenRoughness: 0.5, sheenColor: new Color("#ffb59a") }), u, { grain: 0.035, grainScale: 60, rim: 0.55, skin: true }),
    // Styled hair: it follows the head exactly and never sways on its own.
    Hair: std("#1d191b", 0.66, { rim: 0.42, sheen: 0, still: true }),
    Lash: std("#0b090a", 0.6, { rim: 0 }), Lip: std("#94493d", 0.6, { rim: 0 }),
    Eye: dress(new MeshStandardMaterial({ map: eye?.map ?? null, roughness: 0.14, envMapIntensity: 0.5 }), u, { rim: 0, still: true }),
    Jacket: std("#18191d", 0.74, { grain: 0.13, scale: 130, rim: 0.4, sheen: 0.04 }), Rib: std("#101115", 0.88, { grain: 0.16, scale: 150, rim: 0.3, sheen: 0.04 }),
    Shirt: std("#dedad8", 0.85, { grain: 0.1, scale: 150, rim: 0.3 }), Pants: std("#111216", 0.84, { grain: 0.15, scale: 140, rim: 0.4, sheen: 0.04 }),
    Shoe: std("#0f1013", 0.5, { grain: 0.04, scale: 70, rim: 0.9 }), Sole: std("#090a0c", 0.68, { rim: 0.8 }), Zip: std("#5c5f68", 0.32, { metalness: 1, rim: 0.4 }),
  };
  // Drawn styles recognise surfaces by name.
  for (const [name, m] of Object.entries(set)) m.name = name;
  return set;
}

export default function RsxAvatar({ pose = "idle", expression, driver, onReady, ...place }: Props) {
  const gltf = useGLTF(AVATAR_URL), group = useRef<Group>(null);
  const built = useMemo(() => {
    const scene = cloneSkinned(gltf.scene) as Group, uniforms = dressUniforms(), set = materials(gltf.materials, uniforms), mouths: SkinnedMesh[] = [], face: SkinnedMesh[] = [];
    scene.traverse((o) => {
      const m = o as SkinnedMesh; if (!m.isMesh) return;
      const name = (m.material as Material).name; m.material = set[name] ?? m.material; m.frustumCulled = false; m.castShadow = !["Eye", "Lash", "Lip"].includes(name); m.receiveShadow = !["Eye", "Lash", "Lip"].includes(name) && !/^(Head|Lid)/.test(m.name);
      if (m.morphTargetInfluences) mouths.push(m);
      if (["Eye", "Lash", "Lip"].includes(name) || /^Lid/.test(m.name)) face.push(m);
    });
    const rig = new Rig(scene);
    const show = (p: Pose) => {
      rig.apply(p); uniforms.uSway.value.set(...p.sway);
      // While a camera passes through from behind, eyes and lids would show inside the head.
      for (const m of face) m.visible = uniforms.uDissolve.value < 0.02;
      for (const m of mouths) m.morphTargetInfluences![0] = p.face.smirk;
    };
    return { scene, uniforms, set, rig, show };
  }, [gltf]);

  useEffect(() => { if (group.current) onReady?.({ rig: built.rig, uniforms: built.uniforms, group: group.current, show: built.show }); }, [built, onReady]);
  useEffect(() => () => { Object.values(built.set).forEach((m) => m.dispose()); }, [built]);

  useFrame(({ clock }) => {
    let p = driver ? driver() : namedPose(pose, clock.elapsedTime); if (!p) return;
    if (!driver && expression) p = { ...p, face: { ...mixFace(p.face, EXPRESSIONS[expression], 1), blink: p.face.blink, yaw: p.face.yaw } };
    built.show(p);
  }, -1);

  return <group ref={group} {...place}><primitive object={built.scene} /></group>;
}
useGLTF.preload(AVATAR_URL);
