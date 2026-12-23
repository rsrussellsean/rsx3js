"use client";

import { Environment as EnvMap, Lightformer, MeshReflectorMaterial } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, BackSide, Color, DirectionalLight, Fog, HemisphereLight, Material, Mesh, PointLight, ShaderMaterial, SpotLight, Vector2, Vector3 } from "three";
import { screenFrame } from "@/animations/laptopTimeline";
import { BEAT } from "@/config/storyboard";
import { smooth, window4 } from "@/lib/curves";
import type { Director } from "./director";
import { ENV_SIZE } from "./prewarm";

const HORIZON = "#061426", ZENITH = "#03070f";

/** The mirror supplies the floor's shine. Without this the key light adds a flat grey sheen over it. */
const matte = (m: Material | null) => {
  if (!m || m.userData.matte) return; m.userData.matte = true; const base = m.onBeforeCompile;
  // drei adds this during its first compile, which would make three build the program a second time.
  m.defines = { ...m.defines, USE_UV: "" };
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor *= .06; material.specularColorBlended *= .06; material.specularF90 *= .06;"); };
};

/** Infinite dark studio: gradient sky, glossy floor, no walls. */
export function Studio({ director }: { director: Director }) {
  const sky = useRef<Mesh>(null), { scene } = useThree();
  const mat = useMemo(() => new ShaderMaterial({ side: BackSide, depthWrite: false, depthTest: false, uniforms: { a: { value: new Color(HORIZON) }, b: { value: new Color(ZENITH) } },
    vertexShader: `varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 d; uniform vec3 a, b; void main(){ float y = normalize(d).y; gl_FragColor = vec4(mix(a, b, smoothstep(-.02, .42, y)), 1.); }` }), []);
  useMemo(() => { scene.fog = new Fog(HORIZON, 8, 30); }, [scene]);
  useFrame(() => { const s = director.state; if (s && sky.current) sky.current.position.copy(s.scene.camera.position); }, -0.8);
  const q = director.quality;
  return <>
    <mesh ref={sky} material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[40, 24, 16]} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0, 0]} receiveShadow>
      <planeGeometry args={[70, 50]} />
      {q.reflect ? <MeshReflectorMaterial resolution={q.reflect} ref={matte} mirror={0.88} mixBlur={6} mixStrength={3.2} blur={[260, 70]} roughness={1} depthScale={1.1} minDepthThreshold={0.2} maxDepthThreshold={1.3} color="#23406a" metalness={0} envMapIntensity={0} mixContrast={1} />
        : <meshStandardMaterial color="#04070e" roughness={0.5} metalness={0} envMapIntensity={0.25} />}
    </mesh>
    <EnvMap frames={1} resolution={ENV_SIZE} environmentIntensity={0.5}>
      <Lightformer form="rect" intensity={2.4} color="#ffffff" position={[-2, 5, 3]} scale={[5, 2.5, 1]} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={1.5} color="#5e95ee" position={[-6, 2, -4]} scale={[2, 6, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={1.5} color="#5e95ee" position={[6, 2, -4]} scale={[2, 6, 1]} target={[0, 1, 0]} />
      <Lightformer form="rect" intensity={0.7} color="#a9c4ff" position={[5, 1.5, 5]} scale={[3, 3, 1]} target={[0, 1, 0]} />
    </EnvMap>
  </>;
}

/** Blue light pooling on the polished floor in long soft streaks, as in frames 1, 7 and 17. */
const floorGlow = () => new ShaderMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uOn: { value: 1 }, uAt: { value: new Vector2() } },
  vertexShader: `varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `varying vec3 w; uniform float uOn; uniform vec2 uAt;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
    void main(){ vec2 d = (w.xz - uAt) * vec2(.34, .62); float pool = exp(-dot(d, d)), s = n(w.xz * vec2(1.6, 2.4)) * .7 + n(w.xz * vec2(9., 11.)) * .3;
      gl_FragColor = vec4(vec3(.05, .2, .62) * pool * (.09 + .16 * smoothstep(.3, 1., s)) * uOn, 1.); }` });

/** Three-point lighting plus the lights the story switches on. */
export function Lighting({ director }: { director: Director }) {
  const key = useRef<DirectionalLight>(null), fill = useRef<HemisphereLight>(null), rimA = useRef<DirectionalLight>(null), rimB = useRef<DirectionalLight>(null), spark = useRef<PointLight>(null), chair = useRef<PointLight>(null), screen = useRef<SpotLight>(null), wake = useRef<PointLight>(null);
  const glow = useMemo(() => floorGlow(), []);
  const aim = useMemo(() => { const o = new Mesh(); return o; }, []);
  useFrame(() => {
    const s = director.state; if (!s) return; const { fx, scene } = s, t = scene.t, k = director.tuning;
    const dim = 1 - 0.3 * window4(1.02, 1.12, 1.8, 1.95, t) - 0.2 * smooth(5.9, 6.4, t) - 0.68 * smooth(6.45, 6.85, t);
    key.current!.intensity = 3.1 * k.key * dim; fill.current!.intensity = 0.8 * k.fill; rimA.current!.intensity = 0.6 * k.rim; rimB.current!.intensity = 0.52 * k.rim;
    const flick = 0.75 + 0.25 * Math.sin(t * 190) * Math.sin(t * 71), p = spark.current!, L = scene.laptop.position;
    if (t < 1.0 && s.avatar) p.position.copy(s.avatar.rig.position("middle2R")).add(new Vector3(-0.06, 0.02, 0.16)); else if (t < 2.02) p.position.copy(L).add(new Vector3(-0.35, 0.12, 0.35)); else p.position.copy(director.impactPoint).lerp(new Vector3(-0.35, 1.2, 0.75), smooth(2.12, 2.4, t));
    p.intensity = k.electricity * flick * (t < 1.0 ? 0.62 * fx.hand * (1 - 0.6 * fx.link) : 0.55 * Math.min(fx.laptop, 1) * (1 - smooth(2.02, 2.4, t)) + 1.6 * fx.impact + 1.8 * fx.release + 0.6 * fx.residual);
    chair.current!.intensity = 2.2 * scene.throne.energy + 1.0 * smooth(BEAT.chairSolid, BEAT.chairSolid + 0.4, t) * (1 - 0.8 * smooth(5.2, 5.7, t)) + 1.0 * scene.desk.energy; chair.current!.position.set(0, 0.55, scene.desk.energy > 0.2 ? 0.9 : -0.85);
    wake.current!.position.copy(L).add(new Vector3(0.1, 0.55, 0.6)); wake.current!.intensity = 2.6 * k.electricity * window4(0.86, 0.94, 1.2, 1.4, t);
    glow.uniforms.uOn.value = 1 - 0.85 * smooth(5.9, 6.5, t); glow.uniforms.uAt.value.set(t > 1.0 && t < 1.8 ? L.x : 0, 0);
    const f = screenFrame(scene.laptop); screen.current!.position.copy(f.center).addScaledVector(f.normal, 0.02); aim.position.copy(f.center).addScaledVector(f.normal, 1); aim.updateMatrixWorld(); screen.current!.intensity = (5 - 2.6 * smooth(6.6, 6.9, t)) * fx.screenLight;
  }, -0.7);
  const size = director.quality.shadow;
  return <>
    <hemisphereLight ref={fill} args={["#dfe6f5", "#141a26", 1]} />
    <directionalLight ref={key} position={[-2.0, 3.3, 5.2]} color="#fff1e2" castShadow shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.018} shadow-radius={5}>
      <orthographicCamera attach="shadow-camera" args={[-2.4, 2.4, 2.8, -1.6, 0.5, 12]} />
    </directionalLight>
    <directionalLight ref={rimA} position={[-3.2, 2.6, -3.6]} color="#3f86ff" />
    <directionalLight ref={rimB} position={[3.6, 2.4, -3.2]} color="#3f86ff" />
    <pointLight ref={spark} color="#2f8cff" distance={4} decay={1.6} intensity={0} />
    <pointLight ref={chair} color="#1a78ff" distance={4} decay={1.7} intensity={0} />
    <spotLight ref={screen} color="#7fb2ff" angle={1.15} penumbra={1} distance={3} decay={1.4} intensity={0} target={aim} />
    <pointLight ref={wake} color="#5aa2ff" distance={3} decay={1.4} intensity={0} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3, 0.003, 0]} material={glow} renderOrder={1}><planeGeometry args={[40, 24]} /></mesh>
    <primitive object={aim} />
  </>;
}
