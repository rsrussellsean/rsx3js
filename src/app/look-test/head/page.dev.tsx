"use client";
/** Teenage Russell, for approval before he is animated. Drag to turn him. `?view=quarter` holds still for screenshots. */
import { useEffect, useRef, useState } from "react";
import { Mesh, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, WebGLRenderer } from "three";
import { POSES } from "@/components/teen/poses";
import { Teen } from "@/components/teen/Teen";

/** turn, tilt (degrees), distance, height looked at, lens. */
const VIEWS: Record<string, [number, number, number, number, number]> = { front: [0, 0, 9, 0.62, 16], quarter: [-32, 2, 9, 0.62, 16], other: [35, 0, 9, 0.62, 16], side: [-90, 0, 9, 0.62, 17], left: [90, 0, 9, 0.62, 17], top: [0, 60, 9, 0.62, 17], under: [0, -48, 9, 0.5, 17], low: [-24, -20, 9, 0.6, 17], close: [0, 0, 9, 0.56, 5.6], frame02: [0, 0, 7, 0.55, 14.5], frame11: [18, 4, 9, 0.55, 17], back: [180, 0, 9, 0.62, 17], full: [0, 2, 30, -3.5, 21.5], fullq: [-35, 2, 30, -3.5, 21.5], fullo: [38, 2, 30, -3.5, 21.5], fulls: [-90, 2, 30, -3.5, 21.5], fullb: [180, 2, 30, -3.5, 21.5], bust: [0, 0, 16, -0.75, 15], bust11: [14, -3, 16, -1.1, 17], hands: [-20, 4, 16, -3.4, 14], handr: [35, 4, 14, -3.5, 9], feet: [-20, 12, 16, -7.6, 12] };
const LOOKS = ["neutral", "talk", "smile", "closed", "fierce"], LABEL: Record<string, string> = { neutral: "Calm", talk: "Talking", smile: "Smile", closed: "Eyes closed", fierce: "Attack" };
const SKY = `varying vec2 v; uniform float a;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float b(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15; }
  void main(){ vec3 c = mix(vec3(.93,.58,.62), vec3(.56,.42,.72), smoothstep(.0,.8,v.y)); float k = b(vec2(v.x*a*2.2, v.y*7.)); c = mix(c, vec3(.96,.66,.66), smoothstep(.50,.60,k)*.65); c = mix(c, vec3(.47,.35,.64), smoothstep(.42,.32,k)*.55); gl_FragColor = vec4(c,1.); }`;

export default function HeadTest() {
  const box = useRef<HTMLDivElement>(null), want = useRef({ look: "neutral", view: "full", pose: "stand", turn: 0, tilt: 0 }), [look, setLook] = useState("neutral"), [pose, setPose] = useState("stand"), [failed, fail] = useState(false);
  useEffect(() => {
    const host = box.current; if (!host) return; const q = new URLSearchParams(location.search), w = want.current, still = q.has("view"); w.view = q.get("view") ?? "full"; w.look = q.get("look") ?? "neutral"; const aim = (v: string) => { [w.turn, w.tilt] = VIEWS[v] ?? VIEWS.full; }; aim(w.view);
    const gl = new WebGLRenderer({ antialias: true }), scene = new Scene(), camera = new PerspectiveCamera(16, 1, 1, 60), sky = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .9999, 1.); }", fragmentShader: SKY, uniforms: { a: { value: 1 } }, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
    gl.setPixelRatio(Math.min(devicePixelRatio, 2)); host.append(gl.domElement); let raf = 0, live = true; const mix: Record<string, number> = {}; let teen: Teen | null = null, last = 0; let turn = w.turn, tilt = w.tilt, dark = 0;
    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw); const W = host.clientWidth, H = host.clientHeight, r = gl.getPixelRatio(), v = VIEWS[w.view] ?? VIEWS.full, k = still ? 1 : 0.12; if (gl.domElement.width !== Math.floor(W * r) || gl.domElement.height !== Math.floor(H * r)) gl.setSize(W, H);
      turn += (w.turn - turn) * (still ? 1 : 0.2); tilt += (w.tilt - tilt) * (still ? 1 : 0.2); const T = (turn * Math.PI) / 180, P = (tilt * Math.PI) / 180, wide = Math.max(1, 0.95 / (W / H)); camera.fov = v[4]; camera.aspect = W / H; camera.position.set(-Math.sin(T) * Math.cos(P), Math.sin(P), Math.cos(T) * Math.cos(P)).multiplyScalar(v[2] * wide); camera.position.y += v[3]; camera.lookAt(0, v[3], 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      const s = ms / 1000, beat = s % 4.3, blink = still ? 0 : Math.max(0, 1 - Math.abs(beat - 0.1) / 0.09); for (const n of LOOKS) mix[n] = (mix[n] ?? 0) + ((w.look === n ? 1 : 0) - (mix[n] ?? 0)) * k;
      dark += ((w.look === "fierce" ? 1 : 0) - dark) * k; (sky.material.uniforms.a.value as number) = W / H; if (!teen) { gl.render(scene, camera); return; }
      for (const n of LOOKS) if (n !== "neutral") teen.express(n, n === "closed" ? Math.max(mix[n], w.look === "closed" ? 0 : blink) : mix[n] * (1 - blink * 0.8)); teen.pose(POSES[w.pose] ?? POSES.stand, still ? 0 : s, still ? 0 : Math.min(0.05, s - last)); last = s;
      const u = teen.look.shared; u.uDark.value = dark; u.uGlow.value = dark; u.uTime.value = s; sky.visible = false; teen.look.before(gl, scene, camera, gl.domElement.width, gl.domElement.height); sky.visible = true; gl.render(scene, camera); document.documentElement.dataset.look = "ready";
    };
    Teen.load("/models", `?${Date.now()}`).then((t) => { if (!live) { t.dispose(); return; } teen = t; scene.add(t.group); }, (e) => { console.error(e); fail(true); });
    raf = requestAnimationFrame(draw); const drag = (e: PointerEvent) => { if (e.buttons && e.target === gl.domElement) { w.turn += e.movementX * 0.35; w.tilt = Math.max(-35, Math.min(35, w.tilt + e.movementY * 0.25)); } }; addEventListener("pointermove", drag); Object.assign(window, { head: (view: string, l: string, p = "stand") => { w.view = view; w.look = l; w.pose = p; aim(view); } });
    return () => { live = false; cancelAnimationFrame(raf); removeEventListener("pointermove", drag); teen?.dispose(); gl.dispose(); gl.domElement.remove(); };
  }, []);
  const pick = (n: string) => { want.current.look = n; setLook(n); }, see = (v: string) => { want.current.view = v; [want.current.turn, want.current.tilt] = VIEWS[v]; };
  const key: React.CSSProperties = { padding: "10px 16px", borderRadius: 8, border: "1px solid #fff6", background: "#160f1ccc", color: "#fff", font: "600 14px system-ui", cursor: "pointer" };
  return (
    <main style={{ position: "fixed", inset: 0, background: "#7a5a90" }}>
      <div ref={box} style={{ position: "absolute", inset: 0, touchAction: "none", cursor: "grab" }} />
      {failed && <p role="alert" style={{ position: "absolute", top: 20, left: 20, color: "#fff" }}>He didn’t load. Run blender/teen_head.py and blender/teen_body.py, then reload.</p>}
      <div className="keys" style={{ position: "absolute", left: 0, right: 0, bottom: 20, display: "flex", flexWrap: "wrap", gap: 8, justifyContent: "center" }}>
        {LOOKS.map((n) => <button key={n} style={{ ...key, background: look === n ? "#a3182e" : key.background }} aria-pressed={look === n} onClick={() => pick(n)}>{LABEL[n]}</button>)}
        {[["stand", "Standing"], ["drawn", "Sword drawn"], ["hold", "Hands on sword"], ["charge", "Charging"]].map(([n, t]) => <button key={n} style={{ ...key, background: pose === n ? "#a3182e" : key.background }} aria-pressed={pose === n} onClick={() => { want.current.pose = n; setPose(n); }}>{t}</button>)}
        {[["full", "Whole body"], ["fullb", "Back"], ["front", "Face"], ["side", "Left side"], ["left", "Right side"], ["back", "Head, back"], ["top", "Head, top"], ["under", "Head, below"], ["bust", "Chest"], ["close", "Eyes"]].map(([v, t]) => <button key={v} style={key} onClick={() => see(v)}>{t}</button>)}
      </div>
    </main>
  );
}
