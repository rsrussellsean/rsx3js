/**
 * Surface treatment shared by the avatar and the props: cloth grain, blue rim,
 * hair and hem sway, and a camera-distance dissolve. Patches a standard material.
 */
import { Color, MeshPhysicalMaterial, MeshStandardMaterial, Vector2, Vector3, type IUniform, type WebGLProgramParametersWithUniforms } from "three";
import { NOISE, NOISE_UNIFORM } from "@/shaders/chunks";

export interface DressUniforms { uSway: IUniform<Vector3>; uRim: IUniform<Color>; uRimPower: IUniform<number>; uDissolve: IUniform<number>; uNear: IUniform<Vector2> }
export const dressUniforms = (): DressUniforms => ({ uSway: { value: new Vector3() }, uRim: { value: new Color(0.10, 0.36, 1) }, uRimPower: { value: 1 }, uDissolve: { value: 0 }, uNear: { value: new Vector2(0.62, 1.25) } });

export interface DressOptions { grain?: number; grainScale?: number; rim?: number; skin?: boolean; still?: boolean; key?: string; extra?: (s: WebGLProgramParametersWithUniforms) => void }

export function dress<T extends MeshStandardMaterial | MeshPhysicalMaterial>(mat: T, u: DressUniforms, o: DressOptions = {}): T {
  // Per-material settings are uniforms, not baked constants, so materials share compiled programs.
  const own = { uGrain: { value: o.grain ?? 0 }, uGrainScale: { value: o.grainScale ?? 90 }, uRimMat: { value: o.rim ?? 1 }, uSkin: { value: o.skin ? 1 : 0 }, uLoose: { value: o.still ? 0 : 1 } };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, own, { uNoise: NOISE_UNIFORM });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform vec3 uSway; uniform float uLoose; varying vec3 vRest; varying vec3 vRestN;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvRest = position; vRestN = normal; transformed += uSway * (uv.y * uLoose);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform vec3 uRim; uniform vec2 uNear; uniform float uRimPower, uDissolve, uGrain, uGrainScale, uRimMat, uSkin; varying vec3 vRest; varying vec3 vRestN;\n${NOISE}`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\nif (uDissolve > .02 && uSkin > .5 && vRest.z > .1 && abs(vRest.x) < .34 && vRest.y > 1.465 && vRest.y < 1.745) discard;\nif (uDissolve > 0.) { float gone = smoothstep(uNear.x, uNear.y, length(vViewPosition)); if (mix(1., gone, uDissolve) < ign(gl_FragCoord.xy) + .004) discard; }`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{ vec3 q = vRest * uGrainScale; float far = 1. - smoothstep(1.5, 5., length(vViewPosition)); vec3 b = noise3(q) - .5 + (noise3(q * .16) - .5) * .8; normal = normalize(normal + b * uGrain * far); }`)
      .replace("#include <opaque_fragment>", `{ vec3 V = normalize(vViewPosition); float nv = saturate(dot(normal, V));
        outgoingLight += uSkin * diffuseColor.rgb * (vec3(.187, .047, .025) * pow(1. - nv, 1.6) + vec3(.050, .024, .018));
        float side = smoothstep(-.25, .75, normal.y * .75 + abs(normal.x) * .65); outgoingLight += uRim * (uRimPower * uRimMat * pow(1. - nv, 3.2) * side); }\n#include <opaque_fragment>`);
    o.extra?.(s);
  };
  mat.customProgramCacheKey = () => `dress-${o.key ?? ""}`;
  mat.defines = { ...mat.defines, USE_UV: "" };
  return mat;
}
