export const QUAD_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** 13-tap downsample; the first pass keeps only bright light. */
export const DOWN_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uPx; uniform float uFirst;
vec3 s(vec2 o){ vec3 c = max(texture2D(tSrc, vUv + o * uPx).rgb, 0.); if (uFirst > .5) { c = min(c, vec3(9.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.0, 2.6, l); } return c; }
void main(){ vec3 a = s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1)); vec3 b = s(vec2(-2,-2)) + s(vec2(2,-2)) + s(vec2(-2,2)) + s(vec2(2,2)); vec3 c = s(vec2(0,-2)) + s(vec2(0,2)) + s(vec2(-2,0)) + s(vec2(2,0));
  gl_FragColor = vec4(a * .125 + b * .03125 + c * .0625 + s(vec2(0)) * .125, 1.); }`;
export const UP_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tSrc, tAdd; uniform vec2 uPx; uniform float uMix;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = i==0 ? vec2(1,0) : i==1 ? vec2(-1,0) : i==2 ? vec2(0,1) : vec2(0,-1); c += texture2D(tSrc, vUv + o * uPx).rgb * 2.; }
  c += texture2D(tSrc, vUv + uPx).rgb + texture2D(tSrc, vUv - uPx).rgb + texture2D(tSrc, vUv + uPx * vec2(1,-1)).rgb + texture2D(tSrc, vUv + uPx * vec2(-1,1)).rgb;
  gl_FragColor = vec4(c / 16. * uMix + texture2D(tAdd, vUv).rgb, 1.); }`;

/**
 * Final grade. Alpha 0 in the scene marks the laptop's display: those pixels stay
 * transparent so the real page behind the canvas shows through.
 */
export const COMPOSITE_FRAG = /* glsl */ `varying vec2 vUv; uniform sampler2D tScene, tDepth, tBloom; uniform mat4 uInvVP, uPrevVP; uniform vec2 uRes; uniform vec3 uKeep;
uniform float uBloom, uBlur, uHoleGlow, uVignette, uFlash, uTime, uGrade; uniform vec2 uFlashAt;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p, vec2(.06711056,.00583715)))); }
vec3 tone(vec3 c){ const float s = .72, d = .16; float p = max(c.r, max(c.g, c.b)); if (p < s) return c; float k = 1. - s, n = 1. - k * k / (p + k - s); c *= n / p; return mix(c, vec3(n), 1. - 1. / (d * (p - n) + 1.)); }
vec3 enc(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1./2.4)) - .055, step(.0031308, c)); }
void main(){
  vec4 col = texture2D(tScene, vUv);
  if (uBlur > .001) {
    float z = texture2D(tDepth, vUv).x; vec4 w = uInvVP * vec4(vUv * 2. - 1., z * 2. - 1., 1.); vec4 p = uPrevVP * (w / w.w); vec2 v = (vUv - (p.xy / p.w * .5 + .5)) * uBlur;
    float keep = smoothstep(uKeep.z, uKeep.z * 1.5 + .001, length((vUv - uKeep.xy) * vec2(uRes.x / uRes.y, 1.))); v *= mix(0., 1., keep); float len = length(v); if (len > .16) v *= .16 / len;
    if (len > .0008) { float j = ign(gl_FragCoord.xy) - .5; vec4 a = col; for (int i = 0; i < 9; i++) a += texture2D(tScene, clamp(vUv + v * ((float(i) + j) / 9. - .5), .001, .999)); col = a / 10.; }
  }
  vec3 bloom = texture2D(tBloom, vUv).rgb * uBloom; float a = clamp(col.a, 0., 1.); vec3 c = a > .001 ? col.rgb / a : vec3(0.); c += bloom;
  vec2 q = (vUv - uFlashAt) * vec2(uRes.x / uRes.y, 1.); c += vec3(.12, .42, 1.) * uFlash * exp(-dot(q, q) * 5.);
  c = tone(c); vec2 d = vUv - .5; c *= 1. - uVignette * smoothstep(.25, .85, length(d * vec2(1.05, 1.))); 
  c = mix(c, c * vec3(.985, 1., 1.03) + vec3(.0002, .0007, .0016), uGrade); vec3 o = enc(c) + (ign(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 200.;
  gl_FragColor = vec4(max(o, 0.) * a + enc(tone(bloom)) * (1. - a) * uHoleGlow, a);
}`;
