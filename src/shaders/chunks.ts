import { Data3DTexture, LinearFilter, RepeatWrapping, RGBAFormat, type IUniform } from "three";

/** 32^3 tiling noise. A lookup instead of arithmetic: Windows compiles these shaders in a fraction of the time. */
function noiseTexture() {
  const n = 32, d = new Uint8Array(n * n * n * 4); let s = 1234567;
  for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s >>> 24; }
  const t = new Data3DTexture(d, n, n, n); t.format = RGBAFormat; t.minFilter = t.magFilter = LinearFilter; t.wrapS = t.wrapT = t.wrapR = RepeatWrapping; t.needsUpdate = true; return t;
}
export const NOISE_UNIFORM: IUniform<Data3DTexture> = { value: noiseTexture() };

/** GLSL shared by materials and effects. */
export const NOISE = /* glsl */ `
uniform highp sampler3D uNoise;
vec3 noise3(vec3 p){ return textureLod(uNoise, p / 32., 0.).rgb; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
`;
