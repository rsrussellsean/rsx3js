import type { IUniform, WebGLProgramParametersWithUniforms } from "three";

/**
 * Digital matter construction. A holographic blueprint sweeps up first, then a
 * solid front follows it, with noise so matter arrives in uneven patches.
 */
export interface BuildUniforms { uBuild: IUniform<number>; uEnergy: IUniform<number>; uSpan: IUniform<[number, number]>; uCell: IUniform<number>; uTime: IUniform<number>; uSpread: IUniform<number> }
export const buildUniforms = (y0: number, y1: number, cell: number, spread = 0): BuildUniforms => ({ uBuild: { value: 0 }, uEnergy: { value: 0 }, uSpan: { value: [y0, y1] }, uCell: { value: cell }, uTime: { value: 0 }, uSpread: { value: spread } });

export function materialize(u: BuildUniforms) {
  return (s: WebGLProgramParametersWithUniforms) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uBuild, uEnergy, uCell, uTime, uSpread; uniform vec2 uSpan;")
      .replace("#include <opaque_fragment>", /* glsl */ `
      if (uBuild < 1. || uEnergy > 0.) {
        float h = (vRest.y - uSpan.x) / (uSpan.y - uSpan.x); h = mix(h, abs(vRest.x) / 1.35, uSpread) * .88 + noise3(vRest * 9.).x * .12;
        float holo = uBuild / .42 * 1.1, solid = (uBuild - .34) / .62 * 1.1;
        vec3 hot = vec3(.02, .42, 1.0);
        if (h > solid) {
          if (h > holo) discard;
          vec3 g = vRest / uCell, w = fwidth(g) * 1.1, l = 1. - smoothstep(vec3(0.), w, abs(fract(g - .5) - .5)); vec3 an = abs(normalize(vRestN));
          l *= 1. - smoothstep(.75, .95, an); float line = max(l.x, max(l.y, l.z)); float fres = pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.4);
          float scan = smoothstep(.06, 0., abs(h - fract(uTime * 1.7) * 1.1)); float a = max(line * .95, fres * .9) + scan * .25;
          if (a < .22 + ign(gl_FragCoord.xy) * .55) discard;
          outgoingLight = hot * (.55 + 1.1 * line + .7 * scan) * (.6 + .8 * a) + vec3(0., .12, .16) * line;
        } else {
          float edge = smoothstep(.09, 0., solid - h); outgoingLight += hot * edge * 1.7; outgoingLight += vec3(.6, .9, 1.) * smoothstep(.02, 0., solid - h) * .9;
          outgoingLight += hot * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.5) * uEnergy * .4;
        }
      }
      #include <opaque_fragment>`);
  };
}
