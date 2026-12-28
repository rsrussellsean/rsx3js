/** Drawn-anime materials for teenage Russell: flat tones, ink outlines, a fringe that throws crisp shadows, and eyes painted by formula so they stay sharp in extreme close-up. */
import { BackSide, Color, DoubleSide, FrontSide, Mesh, NoBlending, Scene, ShaderMaterial, SkinnedMesh, Vector2, Vector3, WebGLRenderTarget, type IUniform, type Object3D, type PerspectiveCamera, type WebGLRenderer } from "three";
import { CLOTH, embroidery } from "@/components/teen/lily";

const VERT = /* glsl */ `
  #include <common>
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  attribute vec2 uv1; varying vec3 vF; varying vec2 vA, vB; varying vec3 vN, vV, vP, vR; uniform float uInk; uniform vec2 uRes;
  void main() {
    #include <beginnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    vA = vec2(uv.x, 1. - uv.y); vB = vec2(uv1.x, 1. - uv1.y); vP = transformed; vF = objectNormal; vR = normalMatrix * (transformed - vec3(0., .66, -.03));
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    #ifdef USE_SKINNING
      // Cloth that reaches the ground rests on it instead of sinking through.
      float over = transformed.y + 8.44; if (over < 0.) transformed.y = -8.52 + .08 * exp(over / .08);
    #endif
    vec4 v = modelViewMatrix * vec4(transformed, 1.); vN = normalize(normalMatrix * objectNormal); vV = -v.xyz; gl_Position = projectionMatrix * v;
    #ifdef OUTLINE
      vec2 d = (projectionMatrix * vec4(vN, 0.)).xy; float w = uInk;
      #ifdef HAIR
        w *= mix(1., .45, smoothstep(.55, 1., vA.y));
      #endif
      gl_Position.xy += normalize(d + 1e-5) * w / uRes * 2. * gl_Position.w; gl_Position.z += .0006 * gl_Position.w;
    #endif
  }`;
const HEAD = /* glsl */ `
  varying vec2 vA, vB; varying vec3 vN, vV, vP, vR, vF; uniform vec3 uKey, uSun; uniform vec2 uRes; uniform float uDark, uGlow, uTime; uniform sampler2D uHair, uFace; uniform float uReach;
  float band(float e, float x) { float w = fwidth(x) * .8 + 1e-5; return smoothstep(e - w, e + w, x); }
  /** Does the fringe stand between this point and the light? Looked up in a picture of the hair alone. */
  float under(sampler2D t, vec2 way) { vec2 s = gl_FragCoord.xy / uRes + way * uReach / vV.z * .5; return texture2D(t, s).r; }
  float edgeLight(vec3 n, float size) { float f = 1. - abs(dot(n, normalize(vV))); return band(size, f * (.55 + .45 * dot(n, uSun))) * step(0., dot(n, uSun)); }
`;

const SKIN = HEAD + /* glsl */ `
  void main() {
    vec3 n = normalize(vN); float part = vB.x, l = dot(n, uKey), shade;
    vec3 lite = vec3(.906, .584, .470), dark = vec3(.690, .385, .315), warm = vec3(1., .885, .690);
    if (part < .5) shade = 1. - band(.22, l); else if (part < 1.5) { float bridge = (1. - smoothstep(.022, .070, abs(vP.x))) * (1. - smoothstep(.33, .47, vP.y)) * smoothstep(.275, .295, vP.y); shade = 1. - band(mix(.02, .50, bridge), l); shade = max(shade, band(.5, under(uHair, vec2(-.028, .050)))); }
    else if (part < 2.5) shade = max(1. - band(.12, l), band(.30, vB.y));
    else { shade = max(1. - band(.10, l), band(.5, under(uFace, vec2(-.03, .20))) * step(-.16, vP.z)); }
    vec3 c = mix(lite, dark, shade);
    c = mix(c, warm, edgeLight(n, part > 1.5 && part < 2.5 ? .86 : .56) * (part < 1.5 ? .95 : .9)); c = mix(c, c * vec3(.42, .22, .30), uDark * (.35 + .65 * shade)); gl_FragColor = vec4(c, 1.);
  }`;
const HAIR = HEAD + /* glsl */ `
  void main() {
    vec3 n = normalize(vN); float q = vA.x, t = vA.y, seed = vB.x, streak = vB.y, l = dot(normalize(n + normalize(vR) * 1.2), uKey);
    vec3 c = mix(vec3(.118, .072, .092), vec3(.190, .118, .150), band(.30, l + (fract(seed * 7.) - .5) * .3));
    if (streak < -.5) { float fine = abs(fract(vP.x * (17. - 5. * vP.y) + .25) - .5); vec3 k = mix(vec3(.072, .040, .055), vec3(.105, .062, .082), band(.34, fine)); gl_FragColor = vec4(mix(k, k * vec3(.6, .4, .6), uDark), 1.); return; }
    // Each clump is dark at its root and edges and lit along its belly, so it stands clear of the clump beneath. Under-layers stay dark.
    float under_ = step(streak, -.1), comb = .5 + .5 * sin(q * 11. + seed * 20.) * sin(q * 5.3 + seed * 9.), belly = smoothstep(.10, .38, t) * (1. - smoothstep(.55, .95, t)) * (1. - smoothstep(.35, 1., abs(q + .12)));
    c = mix(vec3(.098, .058, .078), vec3(.178, .112, .142), smoothstep(.02, .40, belly + .10 * l)); c = mix(c, vec3(.300, .205, .250), band(.40 + .20 * comb, belly * (.90 + .16 * l)) * .8); c *= .90 + .16 * fract(seed * 7.); c = mix(c, vec3(.088, .052, .070), under_ * .72);
    // A few strand lines, thin and tapering.
    for (int i = 0; i < 3; i++) { float at = (float(i) - 1.) * .52 + (fract(seed * (13. + float(i) * 5.)) - .5) * .34, w = .017 * smoothstep(.02, .3, t) * step(.3, fract(seed * (5. + float(i) * 8.))) * (1. - smoothstep(.55, .92, t)); c = mix(c, vec3(.066, .038, .052), (1. - band(w, abs(q - at))) * .8); }
    // Violet lies over the bend of a few clumps and fades out along the strands.
    float wash = smoothstep(.22, .50, t) * (1. - smoothstep(.60, .92, t)) * (1. - .55 * abs(q)) * max(streak, 0.); c = mix(c, mix(vec3(.235, .140, .300), vec3(.420, .265, .535), band(.62, wash * (.72 + .5 * comb))), smoothstep(.10, .55, wash) * (.62 + .3 * comb));
    // Sunset only along the rim that turns away towards it, broken up by the strands.
    vec3 round_ = normalize(vR); float turn = 1. - abs(dot(round_, normalize(vV))), toward = dot(round_, uSun); c = mix(c, vec3(1., .800, .560), band(.98, turn * (.62 + .46 * toward) + .22 * dot(n, uSun) + .10 * comb + (fract(seed * 9.) - .5) * .26) * step(.1, toward) * (1. - under_) * smoothstep(.10, .26, t));
    c = mix(c, vec3(.460, .300, .480), band(1.10, turn + .24 * dot(n, -uSun)) * step(toward, -.1) * .4); c = mix(c, c * vec3(.6, .4, .6), uDark); gl_FragColor = vec4(c, 1.);
  }`;
const EYE = HEAD + /* glsl */ `
  uniform vec2 uGaze;
  /** A spider lily: long stamens arching out of one point, curled petals between them, on a thin stem. */
  float lily(vec2 p) {
    p.y += .010; float m = (1. - band(.0011, abs(p.x))) * step(p.y, 0.) * step(-.036, p.y), r = length(p), side = abs(p.x);
    for (int i = 0; i < 6; i++) { float k = (float(i) + .35) * .30, reach = .043 - .0022 * float(i), u = clamp(r / reach, 0., 1.), a = k * (.55 + .75 * u) ; vec2 on = vec2(sin(a), cos(a)) * r; float w = .0013 * (1.25 - u); m = max(m, (1. - band(w, length(vec2(side, p.y) - on))) * step(r, reach)); vec2 tip = vec2(sin(k * 1.3), cos(k * 1.3)) * reach; m = max(m, 1. - band(.0019, length(vec2(side, p.y) - tip))); }
    for (int i = 0; i < 4; i++) { float k = (float(i) + .5) * .42, reach = .024, u = clamp(r / reach, 0., 1.), a = k * (.7 + .8 * u * u); m = max(m, (1. - band(.0026 * sqrt(u) * (1.05 - u), length(vec2(side, p.y) - vec2(sin(a), cos(a)) * r))) * step(r, reach)); }
    return m;
  }
  void main() {
    vec2 p = vA; float s = vB.x; p.x *= s; vec2 q = p - uGaze - vec2(-.006 * s, .009); float r = length(q * vec2(1., .93));
    vec3 white = mix(vec3(.915, .830, .815), vec3(.690, .545, .580), band(.018, p.y)); white = mix(white, vec3(.690, .545, .580), band(.072, abs(p.x + .008 * s)));
    vec3 iris = mix(vec3(.190, .098, .105), vec3(.400, .215, .195), smoothstep(.012, -.040, q.y)); iris = mix(iris, vec3(.590, .365, .300), (1. - band(.013, length(q - vec2(.010, -.028)))) * .75);
    vec3 fire = mix(vec3(.36, .02, .05), vec3(.80, .06, .09), smoothstep(.055, .012, r)); fire = mix(fire, vec3(1., .42, .34), lily(q)); iris = mix(iris, fire, uGlow);
    iris = mix(iris, vec3(.065, .035, .055), (1. - band(.021, r)) * (1. - uGlow)); iris = mix(iris, vec3(.075, .040, .060), band(.0475, r)); iris = mix(iris, iris * .42, band(.016, q.y) * (1. - uGlow * .5));
    vec3 c = mix(iris, white, band(.0535, r)); c = mix(c, vec3(1., .985, .96), 1. - band(.0085, length((q - vec2(-.017, .017)) * vec2(1., .8)))); c = mix(c, vec3(1., .985, .96), (1. - band(.004, length(q - vec2(.020, -.018)))) * .8 * (1. - uGlow));
    c = mix(c, c * vec3(.62, .52, .62), band(.5, under(uHair, vec2(-.02, .04))) * .55); c = mix(c, c * vec3(.75, .55, .62), uDark * .6 * (1. - uGlow * step(r, .0535))); gl_FragColor = vec4(c, 1.);
  }`;
const MOUTH = HEAD + /* glsl */ `void main() { vec2 p = vA; vec3 c = vec3(.330, .085, .105); c = mix(c, vec3(.770, .345, .345), 1. - band(1., length((p - vec2(0., .128)) / vec2(.066, .036)))); c = mix(c, vec3(.965, .930, .915), band(.198 + p.x * p.x * 1.6, p.y)); gl_FragColor = vec4(c, 1.); }`;
const INK = HEAD + /* glsl */ `void main() { gl_FragColor = vec4(mix(vec3(.070, .038, .055), vec3(.420, .190, .180), clamp(vB.y, 0., 1.) * 0. + vA.y), 1.); }`;
const WEAR = /* glsl */ `
  float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  /** Black cloth in two warm tones, a third where it turns right away. */
  vec3 black(vec3 n, float up) { float l = dot(n, uKey); vec3 c = mix(vec3(.078, .046, .068), vec3(.150, .092, .122), band(.40 + up, l)); return mix(c, vec3(.205, .130, .165), band(.86 + up * .5, l) * .55); }
  vec3 sunset(vec3 c, vec3 n, float size) { return mix(c, vec3(1., .80, .56), edgeLight(n, size)); }
`;
const FABRIC = HEAD + WEAR + /* glsl */ `void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); float tone = vB.x; vec3 c = black(n, tone > .45 && tone < .55 ? .12 : 0.);
    if (tone > 1.5) { float w = fract(vA.x), line = max(1. - band(.018 + .012 * vA.y, abs(w - .82)), (1. - band(.010, min(w, 1. - w))) * .6); c = mix(c, vec3(.040, .020, .034), line * smoothstep(.0, .12, vA.y)); }
    else if (tone > .75 && tone < .85) { float w = abs(fract(vA.y * 3.) - .5); c = mix(c, vec3(.040, .020, .034), 1. - band(.05, w)); }
    if (tone > .45 && tone < .55) c = mix(c, vec3(.040, .020, .034), 1. - band(.022, abs(vA.y - .90)));
    gl_FragColor = vec4(sunset(c, n, tone > 1.5 ? .84 : .66), 1.);
  }`;
const COAT = HEAD + WEAR + /* glsl */ `uniform sampler2D uLily; void main() {
    vec3 n = normalize(vN); vec3 c = black(n, 0.); float lit = band(.40, dot(n, uKey)); vec2 at = vec2((vP.x + ${CLOTH.x.toFixed(3)}) / ${(CLOTH.x * 2).toFixed(3)}, (${CLOTH.top.toFixed(3)} - vP.y) / ${CLOTH.tall.toFixed(3)}); at.x = clamp(at.x, .002, .998) * .5 + (vF.z < 0. ? .5 : 0.);
    vec4 sewn = texture2D(uLily, at); vec3 thread = sewn.a > .01 ? sewn.rgb / sewn.a : vec3(0.); thread *= .93 + .07 * sin((vP.x + vP.y) * 260.); thread *= mix(vec3(.62, .52, .60), vec3(1.), lit); c = mix(c, thread, smoothstep(.30, .62, sewn.a)); gl_FragColor = vec4(sunset(c, n, .66), 1.);
  }`;
const LINING = HEAD + WEAR + /* glsl */ `void main() { vec3 n = normalize(vN); vec3 c = mix(vec3(.300, .035, .075), vec3(.545, .075, .125), band(.30, dot(n, uKey))); gl_FragColor = vec4(c, 1.); }`;
const GOLD = HEAD + WEAR + /* glsl */ `void main() {
    vec3 n = normalize(vN), r = reflect(-normalize(vV), n); float s = r.y * .6 - r.x * .3 + .45; vec3 c = mix(vec3(.300, .165, .070), vec3(.725, .541, .263), band(.38, s)); c = mix(c, vec3(1., .860, .560), band(.86, s));
    if (vB.x > .5) { float a = vA.x * 6.2832, q = length(vP.xz), petals = abs(sin(a * 4.)); c = mix(c, vec3(.215, .110, .055), (1. - band(.10, abs(petals - smoothstep(.12, .26, q)))) * step(.12, q) * step(q, .262)); }
    gl_FragColor = vec4(c, 1.); }`;
const STEEL = HEAD + WEAR + /* glsl */ `uniform float uGlint; void main() {
    vec3 n = normalize(vN), r = reflect(-normalize(vV), n); float s = r.y * .55 - r.x * .35 + .5, wave = .30 + .035 * sin(vA.y * 30.) + .02 * sin(vA.y * 71. + 1.); vec3 c = mix(vec3(.470, .455, .560), vec3(.851, .875, .918), band(.40, s)); c = mix(c, vec3(1., .93, .84), band(.80, s));
    c = mix(c, vec3(.965, .960, .985), (1. - band(wave, vA.x)) * .75); c = mix(c, vec3(.40, .38, .48), 1. - band(.012, abs(vA.x - .62))); c = mix(c, vec3(1., .88, .70), (1. - band(.03, abs(vA.y - uGlint))) * step(0., uGlint)); gl_FragColor = vec4(c, 1.); }`;
const GRIP = HEAD + WEAR + /* glsl */ `void main() {
    vec3 n = normalize(vN); vec2 p = vec2(vA.x * 4., vA.y * 5.6); vec2 d = abs(fract(p) - .5); float gem = 1. - band(.27, d.x + d.y * .92), rim = 1. - band(.34, d.x + d.y * .92); float l = band(.35, dot(n, uKey)); vec3 c = mix(vec3(.060, .040, .055), vec3(.130, .090, .115), l); c = mix(c, vec3(.030, .018, .026), rim); c = mix(c, mix(vec3(.66, .58, .62), vec3(.945, .915, .890), l), gem); gl_FragColor = vec4(c, 1.); }`;
const LACQUER = HEAD + WEAR + /* glsl */ `void main() { vec3 n = normalize(vN), r = reflect(-normalize(vV), n); float s = r.y * .5 - r.x * .4 + .45; vec3 c = mix(vec3(.045, .028, .042), vec3(.115, .080, .110), band(.45, s)); c = mix(c, vec3(.62, .50, .58), band(.93, s) * .85); gl_FragColor = vec4(sunset(c, n, .7), 1.); }`;
const CORD = HEAD + WEAR + /* glsl */ `void main() { vec3 n = normalize(vN); gl_FragColor = vec4(mix(vec3(.42, .04, .09), vec3(.78, .11, .20), band(.35, dot(n, uKey))), 1.); }`;
const WHITE = HEAD + /* glsl */ `void main() { vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); vec3 c = mix(vec3(.700, .590, .690), vec3(.930, .880, .900), band(.40, dot(n, uKey))); c = mix(c, vec3(.52, .40, .50), band(.5, under(uFace, vec2(-.02, .16))) * step(-1.2, vP.y)); gl_FragColor = vec4(c, 1.); }`;
const LINE = /* glsl */ `uniform vec3 uLine; void main() { gl_FragColor = vec4(uLine, 1.); }`;
const FLAT = /* glsl */ `uniform float uOn; void main() { gl_FragColor = vec4(uOn); }`;

const PAINT: Record<string, [string, number, string]> = { TeenSkin: [SKIN, 1.5, "#4a1c1c"], TeenHair: [HAIR, .52, "#0c060f"], TeenEye: [EYE, 0, ""], TeenMouth: [MOUTH, 0, ""], TeenInk: [INK, 0, ""], TeenCloth: [FABRIC, 1.3, "#08040a"], TeenCoat: [COAT, 1.4, "#08040a"], TeenLining: [LINING, 1.2, "#22060f"], TeenWhite: [WHITE, 1.2, "#2a1a28"], TeenBlade: [STEEL, 1., "#1c1626"], TeenGold: [GOLD, 1., "#2a1408"], TeenGrip: [GRIP, 1., "#0c060a"], TeenLacquer: [LACQUER, 1.1, "#08040a"], TeenCord: [CORD, .9, "#2a0610"] };

export class TeenLook {
  readonly shared: Record<string, IUniform> = { uKey: { value: new Vector3() }, uSun: { value: new Vector3() }, uRes: { value: new Vector2(1, 1) }, uHair: { value: null }, uFace: { value: null }, uReach: { value: 1 }, uDark: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uGaze: { value: new Vector2() }, uInk: { value: 1 }, uGlint: { value: -1 }, uLily: { value: null } };
  /** Directions seen from the camera, because a drawing is lit for its picture. */
  key = new Vector3(-0.30, 0.34, 0.89).normalize(); sun = new Vector3(-0.86, 0.42, -0.28).normalize();
  private hair = new WebGLRenderTarget(4, 4); private face = new WebGLRenderTarget(4, 4); private flat = this.plain(1); private block = this.plain(0);
  private made: ShaderMaterial[] = []; private hairs: Mesh[] = []; private faces: Mesh[] = []; private lines: IUniform[] = [];

  private plain(on: number) { return new ShaderMaterial({ vertexShader: VERT, fragmentShader: FLAT, uniforms: { ...this.shared, uOn: { value: on } }, side: DoubleSide, blending: NoBlending }); }

  /** Repaint a loaded head and add its ink outlines. */
  dress(root: Object3D) {
    this.shared.uLily.value ??= embroidery(); const meshes: Mesh[] = []; root.traverse((o) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
    for (const m of meshes) {
      const name = (m.material as { name: string }).name, [frag, ink, line] = PAINT[name]; m.frustumCulled = false; const drawn = name === "TeenInk" || name === "TeenEye" || name === "TeenMouth" || name === "TeenWhite" || name === "TeenCloth" || m.name.startsWith("Cap");
      const paint = new ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: this.shared, side: drawn ? DoubleSide : FrontSide }); m.material = paint; this.made.push(paint); (name === "TeenHair" ? this.hairs : name === "TeenSkin" && /^(Face|Ear)/.test(m.name) ? this.faces : []).push(m);
      if (!ink || m.name.startsWith("Cap") && name === "TeenHair") continue;
      const w = { value: ink }; this.lines.push(w); w.value = ink; const out = new ShaderMaterial({ vertexShader: VERT, fragmentShader: LINE, side: BackSide, uniforms: { ...this.shared, uInk: w, uLine: { value: new Color().setStyle(line, "srgb-linear") } }, defines: { OUTLINE: "", ...(name === "TeenHair" ? { HAIR: "" } : {}) } });
      const bones = m instanceof SkinnedMesh ? m : null, worn = bones ? new SkinnedMesh(m.geometry, out) : null; if (bones) worn?.bind(bones.skeleton, bones.bindMatrix); const shell: Mesh = worn ?? new Mesh(m.geometry, out); shell.frustumCulled = false; shell.morphTargetInfluences = m.morphTargetInfluences; shell.morphTargetDictionary = m.morphTargetDictionary; shell.userData.ink = ink; m.add(shell); this.made.push(out);
    }
  }
  /** Photograph the hair and the face alone, so they can throw shadows. */
  before(gl: WebGLRenderer, scene: Scene, camera: PerspectiveCamera, w: number, h: number) {
    const s = this.shared; s.uRes.value.set(w, h); s.uKey.value.copy(this.key); s.uSun.value.copy(this.sun); s.uReach.value = 1 / Math.tan((camera.fov * Math.PI) / 360); this.lines.forEach((l, i) => { l.value = (this.inks[i] ??= l.value) * (h / 810) * Math.min(2.2, Math.max(0.8, 9 / camera.position.length() / Math.tan((camera.fov * Math.PI) / 360) / 3)); });
    const all: Mesh[] = [], was = new Map<Mesh, Mesh["material"]>(); scene.traverse((o) => { if ((o as Mesh).isMesh) all.push(o as Mesh); }); all.forEach((m) => { was.set(m, m.material); });
    for (const [t, keep] of [[this.hair, this.hairs], [this.face, this.faces]] as const) {
      if (t.width !== w || t.height !== h) t.setSize(w, h); const on = new Set<Mesh>(keep), solid = new Set<Mesh>([...this.faces, ...this.hairs]);
      all.forEach((m) => { m.layers.mask = solid.has(m) ? 1 : 2; m.material = on.has(m) ? this.flat : this.block; }); gl.setRenderTarget(t); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, camera);
    }
    all.forEach((m) => { m.layers.mask = 1; m.material = was.get(m)!; }); gl.setRenderTarget(null); s.uHair.value = this.hair.texture; s.uFace.value = this.face.texture;
  }
  private inks: number[] = [];
  dispose() { this.made.forEach((m) => m.dispose()); this.flat.dispose(); this.block.dispose(); this.hair.dispose(); this.face.dispose(); (this.shared.uLily.value as { dispose(): void } | null)?.dispose(); }
}
