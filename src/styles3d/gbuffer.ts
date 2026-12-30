/**
 * Every drawn style starts from the same facts about each pixel: its flat
 * colour, which object it belongs to, which way it faces and how far it is.
 * One extra pass records them, whatever materials the scene uses.
 */
import {
  BackSide, Camera, Color, DepthTexture, DoubleSide, FrontSide, GLSL3, Mesh, MeshDepthMaterial, NearestFilter, NoBlending, Object3D, PerspectiveCamera, Scene, ShaderMaterial, Texture, UnsignedIntType, WebGLRenderer, WebGLRenderTarget, type Material,
} from "three";

/** What a surface is, so each style can decide how to draw it. A sprite keeps its own flat colours; to styles that do not know it, it is metal of part 1. A window is a sprite the page behind can show through. */
export const KIND = { empty: 0, white: 1, skin: 2, eye: 3, black: 4, accent: 5, grey: 6, metal: 7, sprite: 15, window: 23 } as const;
export type Kind = keyof typeof KIND;

const BY_NAME: Record<string, Kind> = {
  Skin: "skin", Eye: "eye", Lip: "black", Lash: "black", Hair: "black", Jacket: "black", Rib: "black", Pants: "black", Shoe: "black", Sole: "black", Zip: "white", Shirt: "white",
};

/** The character's own surfaces, so a style can treat him apart from the scenery. */
const partOf = (name: string) => (name === "Hair" ? 2 : name in BY_NAME ? 1 : 0);

type Tagged = Material & { color?: Color; map?: Texture | null };
const cache = new WeakMap<Material, ShaderMaterial>();
let nextId = 1;

function recorder(source: Tagged): ShaderMaterial {
  const kept = cache.get(source); if (kept) return kept;
  const kind = (source.userData.kind as Kind | undefined) ?? BY_NAME[source.name] ?? "white", id = nextId; nextId = (nextId % 250) + 1;
  const m = new ShaderMaterial({
    glslVersion: GLSL3, blending: NoBlending, side: source.side ?? DoubleSide, vertexColors: source.vertexColors,
    defines: { ...(source.map && { HAS_MAP: "" }), ...(source.userData.ids && { HAS_IDS: "" }) }, // `ids`: merged pieces carry their own number, so outlines between them stay
    uniforms: { uColor: { value: source.color ?? new Color("#fff") }, uMap: { value: source.map ?? null }, uId: { value: id / 255 }, uKind: { value: (KIND[kind] + 8 * (KIND[kind] > 7 ? 0 : partOf(source.name))) / 32 } },
    vertexShader: /* glsl */ `
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      out vec3 vN; out vec2 vMap; out vec3 vTint;
      #ifdef HAS_IDS
        in float aId; flat out float vId;
      #endif
      void main() {
        vMap = uv; vTint = vec3(1.);
        #ifdef HAS_IDS
          vId = aId;
        #endif
        #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
          vTint = color.rgb;
        #endif
        #ifdef USE_INSTANCING_COLOR
          vTint *= instanceColor;
        #endif
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #ifdef USE_INSTANCING
          objectNormal = mat3(instanceMatrix) * objectNormal;
        #endif
        vN = normalMatrix * objectNormal;
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        #ifdef USE_INSTANCING
          transformed = (instanceMatrix * vec4(transformed, 1.)).xyz;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
      }`,
    fragmentShader: /* glsl */ `
      layout(location = 0) out vec4 gAlbedo; layout(location = 1) out vec4 gNormal;
      in vec3 vN; in vec2 vMap; in vec3 vTint;
      uniform vec3 uColor; uniform sampler2D uMap; uniform float uId, uKind;
      #ifdef HAS_IDS
        flat in float vId;
      #endif
      void main() {
        vec3 c = uColor * vTint;
        #ifdef HAS_MAP
          c *= texture(uMap, vMap).rgb;
        #endif
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float id = uId;
        #ifdef HAS_IDS
          id = vId;
        #endif
        gAlbedo = vec4(sqrt(c), id); gNormal = vec4(n * .5 + .5, uKind);
      }`,
  });
  source.addEventListener("dispose", () => { m.dispose(); cache.delete(source); });
  cache.set(source, m); return m;
}

/** three draws shadows with a plain depth material facing the other way. Build those the same way, so the first shadow does not freeze the page. */
export function prepareShadows(gl: WebGLRenderer, scene: Scene, camera: Camera, target: WebGLRenderTarget) {
  const was: [Mesh, Material | Material[]][] = [], made = new Map<string, MeshDepthMaterial>();
  scene.traverse((o) => {
    const m = o as Mesh; if (!m.isMesh) return; const old = (Array.isArray(m.material) ? m.material[0] : m.material) as Tagged; if (!m.castShadow) return;
    const side = old.side === FrontSide ? BackSide : old.side === BackSide ? FrontSide : DoubleSide, cut = old.map && old.alphaTest > 0 ? old.map : null, key = `${side}${!!cut}`; let d = made.get(key); if (!d) made.set(key, (d = new MeshDepthMaterial({ side, map: cut, alphaTest: cut ? old.alphaTest : 0 })));
    was.push([m, m.material]); m.material = d;
  });
  const { fog } = scene; scene.fog = null; // shadows are drawn without fog
  gl.setRenderTarget(target); const done = gl.compileAsync(scene, camera); scene.fog = fog; for (const [m, x] of was) m.material = x; return done;
}

export class GBuffer {
  readonly target: WebGLRenderTarget;
  private swapped: [Mesh, Material | Material[]][] = [];
  private hidden: Object3D[] = [];
  private clear = new Color();

  constructor() {
    this.target = new WebGLRenderTarget(4, 4, { count: 2, minFilter: NearestFilter, magFilter: NearestFilter });
    this.target.depthTexture = new DepthTexture(4, 4, UnsignedIntType);
  }
  get albedo() { return this.target.textures[0]; }
  get normal() { return this.target.textures[1]; }
  get depth() { return this.target.depthTexture; }

  /** Objects marked `userData.unlined` (glows, light cones) are left out of the drawing. */
  render(gl: WebGLRenderer, scene: Scene, camera: Camera, w: number, h: number) {
    if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h);
    scene.traverseVisible((o) => {
      if (o.userData.unlined) { this.hidden.push(o); return; }
      const m = o as Mesh; if (!m.isMesh) return;
      this.swapped.push([m, m.material]); m.material = recorder((Array.isArray(m.material) ? m.material[0] : m.material) as Tagged);
    });
    for (const o of this.hidden) o.visible = false;
    const background = scene.background, shadows = gl.shadowMap.autoUpdate, alpha = gl.getClearAlpha(); gl.getClearColor(this.clear);
    scene.background = null; gl.shadowMap.autoUpdate = false; gl.setRenderTarget(this.target); gl.setClearColor(0x000000, 0); gl.clear(); gl.render(scene, camera);
    scene.background = background; gl.shadowMap.autoUpdate = shadows; gl.setClearColor(this.clear, alpha);
    for (const [m, was] of this.swapped) m.material = was; for (const o of this.hidden) o.visible = true;
    this.swapped.length = 0; this.hidden.length = 0;
  }
  /** Start building every recorder without waiting; resolves when they can be drawn. */
  prepare(gl: WebGLRenderer, scene: Scene, camera: Camera) {
    const was: [Mesh, Material | Material[]][] = [];
    scene.traverse((o) => { const m = o as Mesh; if (!m.isMesh || o.userData.unlined) return; was.push([m, m.material]); m.material = recorder((Array.isArray(m.material) ? m.material[0] : m.material) as Tagged); });
    gl.setRenderTarget(this.target); const done = gl.compileAsync(scene, camera); for (const [m, x] of was) m.material = x; return done;
  }
  dispose() { this.target.depthTexture?.dispose(); this.target.dispose(); }
}

/** GLSL helpers for reading the recorded facts. Explicit LOD matters: without it Windows drivers unroll every loop and take seconds to compile. */
export const READ = /* glsl */ `
  uniform sampler2D tAlbedo, tNormal, tDepth; uniform vec2 uRes, uClip;
  float idAt(vec2 p) { return textureLod(tAlbedo, p, 0.).a * 255.; }
  float kindAt(vec2 p) { return mod(floor(textureLod(tNormal, p, 0.).a * 32. + .5), 8.); }
  /** 0 scenery, 1 his body and clothes, 2 his hair. */
  float partAt(vec2 p) { return floor((textureLod(tNormal, p, 0.).a * 32. + .5) / 8.); }
  vec3 normalAt(vec2 p) { return textureLod(tNormal, p, 0.).xyz * 2. - 1.; }
  float depthAt(vec2 p) { float z = textureLod(tDepth, p, 0.).x * 2. - 1.; return 2. * uClip.x * uClip.y / (uClip.y + uClip.x - z * (uClip.y - uClip.x)); }
  float hash21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x), mix(hash21(i + vec2(0, 1)), hash21(i + 1.), f.x), f.y); }
`;
export const readUniforms = () => ({ tAlbedo: { value: null as Texture | null }, tNormal: { value: null as Texture | null }, tDepth: { value: null as Texture | null }, uRes: { value: [1, 1] as [number, number] }, uClip: { value: [0.1, 50] as [number, number] } });
export function feed(u: ReturnType<typeof readUniforms>, g: GBuffer, camera: Camera, w: number, h: number) {
  const c = camera as PerspectiveCamera; u.tAlbedo.value = g.albedo; u.tNormal.value = g.normal; u.tDepth.value = g.depth; u.uRes.value = [w, h]; u.uClip.value = [c.near, c.far];
}
