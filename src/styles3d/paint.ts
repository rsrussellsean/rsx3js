/**
 * Digital painting. The lit scene is smeared along its own shapes (an
 * anisotropic Kuwahara filter), then given bristle marks, soft dark contours
 * and canvas weave.
 */
import { HalfFloatType, LinearFilter, Vector2, Vector3, WebGLRenderTarget } from "three";
import { feed, GBuffer, READ, readUniforms } from "./gbuffer";
import { draw, drawTo, fit, pass, type Frame, type Style } from "./screen";

/** Light to display colour: filmic curve, warm lights, cool rich shadows. */
const GRADE = /* glsl */ `
  uniform sampler2D tColor; uniform float uExposure;
  void main() {
    vec3 c = texture2D(tColor, vUv).rgb * uExposure; c = clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); c = pow(c, vec3(1. / 2.2));
    float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, 1.28);
    c += mix(vec3(.018, .012, .062), vec3(.03, .012, -.035), smoothstep(.12, .75, l)); gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
  }`;
const TENSOR = /* glsl */ `
  uniform sampler2D tColor; uniform vec2 uPx;
  void main() {
    #define S(x, y) texture2D(tColor, vUv + vec2(x, y) * uPx).rgb
    vec3 gx = (S(1, -1) + 2. * S(1, 0) + S(1, 1) - S(-1, -1) - 2. * S(-1, 0) - S(-1, 1)) / 4., gy = (S(-1, 1) + 2. * S(0, 1) + S(1, 1) - S(-1, -1) - 2. * S(0, -1) - S(1, -1)) / 4.;
    gl_FragColor = vec4(dot(gx, gx), dot(gy, gy), dot(gx, gy), 1.);
  }`;
const BLUR = /* glsl */ `
  uniform sampler2D tTensor; uniform vec2 uStep;
  void main() { vec4 s = vec4(0.); float t = 0.; for (int i = -5; i <= 5; i++) { float w = exp(-float(i * i) / 12.); s += textureLod(tTensor, vUv + float(i) * uStep, 0.) * w; t += w; } gl_FragColor = s / t; }`;
/** Eight wedges around each pixel; the calmest ones win. Written out by hand, since indexed arrays in the loop take many seconds to compile on Windows. */
const KUWAHARA = /* glsl */ `
  uniform sampler2D tColor, tTensor; uniform vec2 uPx;
  vec4 settle(vec4 m, vec3 s) { float n = max(m.w, 1e-6); vec3 mean = m.rgb / n, va = abs(s / n - mean * mean); float w = 1. / (1. + pow(1000. * SHARP * (va.r + va.g + va.b), 4.)); return vec4(mean * w, w); }
  void main() {
    vec3 g = textureLod(tTensor, vUv, 0.).xyz; float root = sqrt(max((g.x - g.y) * (g.x - g.y) + 4. * g.z * g.z, 0.)), l1 = .5 * (g.x + g.y + root), l2 = .5 * (g.x + g.y - root);
    vec2 v = vec2(l1 - g.x, -g.z), t = length(v) > 1e-6 ? normalize(v) : vec2(0., 1.); float A = l1 + l2 > 1e-6 ? (l1 - l2) / (l1 + l2) : 0.;
    float R = float(RADIUS), a = R * (1. + A), b = R / (1. + A); mat2 SR = mat2(.5 / a, 0., 0., .5 / b) * mat2(t.x, -t.y, t.y, t.x);
    float zeta = 2. / R, zc = .58, eta = (zeta + cos(zc)) / (sin(zc) * sin(zc));
    vec4 m0 = vec4(0.), m1 = m0, m2 = m0, m3 = m0, m4 = m0, m5 = m0, m6 = m0, m7 = m0; vec3 s0 = vec3(0.), s1 = s0, s2 = s0, s3 = s0, s4 = s0, s5 = s0, s6 = s0, s7 = s0;
    for (int y = -RADIUS; y <= RADIUS; y++) for (int x = -RADIUS; x <= RADIUS; x++) {
      vec2 o = vec2(x, y) * 2., q = SR * o; vec3 c = textureLod(tColor, vUv + o * uPx, 0.).rgb; float z, wk, vx = zeta - eta * q.x * q.x, vy = zeta - eta * q.y * q.y;
      z = max(0., q.y + vx); float w0 = z * z; z = max(0., -q.x + vy); float w2 = z * z; z = max(0., -q.y + vx); float w4 = z * z; z = max(0., q.x + vy); float w6 = z * z;
      vec2 e = .70710678 * vec2(q.x - q.y, q.x + q.y); vx = zeta - eta * e.x * e.x; vy = zeta - eta * e.y * e.y;
      z = max(0., e.y + vx); float w1 = z * z; z = max(0., -e.x + vy); float w3 = z * z; z = max(0., -e.y + vx); float w5 = z * z; z = max(0., e.x + vy); float w7 = z * z;
      float gs = step(dot(q, q), .25) * exp(-3.125 * dot(q, q)) / max(w0 + w1 + w2 + w3 + w4 + w5 + w6 + w7, 1e-6);
      wk = w0 * gs; m0 += vec4(c * wk, wk); s0 += c * c * wk;
      wk = w1 * gs; m1 += vec4(c * wk, wk); s1 += c * c * wk;
      wk = w2 * gs; m2 += vec4(c * wk, wk); s2 += c * c * wk;
      wk = w3 * gs; m3 += vec4(c * wk, wk); s3 += c * c * wk;
      wk = w4 * gs; m4 += vec4(c * wk, wk); s4 += c * c * wk;
      wk = w5 * gs; m5 += vec4(c * wk, wk); s5 += c * c * wk;
      wk = w6 * gs; m6 += vec4(c * wk, wk); s6 += c * c * wk;
      wk = w7 * gs; m7 += vec4(c * wk, wk); s7 += c * c * wk;
    }
    vec4 o = vec4(0.);
    o += settle(m0, s0);
    o += settle(m1, s1);
    o += settle(m2, s2);
    o += settle(m3, s3);
    o += settle(m4, s4);
    o += settle(m5, s5);
    o += settle(m6, s6);
    o += settle(m7, s7);
    gl_FragColor = vec4(o.rgb / max(o.w, 1e-6), 1.);
  }`;
const FINISH = /* glsl */ `
  ${READ}
  uniform sampler2D tPaint, tTensor; uniform float uScale, uSeed; uniform vec3 uKey; uniform vec2 uGaze;

  /** The character is painted from scratch, in clean layered tones, so he stays crisp and expressive against loose scenery. */
  vec3 character(vec2 p, vec2 at, float bristle, vec3 around) {
    vec3 n = normalize(normalAt(p) + 1e-4), base = textureLod(tAlbedo, p, 0.).rgb; float kind = kindAt(p), part = partAt(p), d = depthAt(p);
    float edge = (bristle - .5) * .30 + (soft(at / 10.) - .5) * .16, l = dot(n, uKey) + edge, facing = clamp(n.z, 0., 1.);
    vec2 px = uScale / uRes; float grow = clamp(5.4 / d, .5, 2.4); vec3 c; if (kind > 1.5 && kind < 2.5) l = dot(n, uKey) + (soft(at / 16.) - .5) * .08;
    if (part > 1.5) {
      // Hair is painted as one mass: average the facing of the locks around, so light falls on the head and not on every strand.
      vec3 mass = n; for (int k = 0; k < 12; k++) { float a = float(k) * 2.4, r = 9. + float(k) * 3.6; vec2 q = p + vec2(cos(a), sin(a)) * r * px * grow; mass += normalAt(q) * step(1.5, partAt(q)); } mass = normalize(mass);
      float lm = dot(mass, uKey) + edge * .35, fine = soft(vec2(atan(mass.x, mass.z) * 13., 1.5)), ragged = soft(vec2(atan(mass.x, mass.z) * 9., 4.));
      c = mix(vec3(.070, .060, .115), vec3(.120, .115, .215), smoothstep(.18, .40, lm)); c = mix(c, vec3(.185, .190, .345), smoothstep(.62, .80, lm + (l - lm) * .35) * .8);
      float band = abs(mass.y - .54 - (ragged - .5) * .16); c = mix(c, vec3(.30, .37, .66), smoothstep(.13, .02, band) * smoothstep(.30, .62, fine) * smoothstep(-.1, .35, mass.z) * .8);
    } else if (kind > 1.5 && kind < 2.5) {
      // Skin: rose shadow, warm middle, peach light. Cheeks and nose keep their own blush.
      float blush = smoothstep(.24, .36, base.r - base.g), shade = 0.;
      for (int k = 1; k <= 4; k++) { vec2 q = p + vec2(.12, 1.) * float(k) * 2.6 * px * grow; shade = max(shade, step(1.5, partAt(q)) * step(depthAt(q) + .01, d)); }
      c = mix(vec3(.80, .47, .44), vec3(.965, .725, .575), smoothstep(-.16, .02, l)); c = mix(c, vec3(1., .845, .705), smoothstep(.42, .58, l)); c = mix(c, vec3(.83, .52, .49), shade * .85); c = mix(c, vec3(.96, .47, .42), blush * .55);
    } else if (kind > 2.5 && kind < 3.5) {
      // Eyes: soft white, deep rim, amber glow in the lower iris, and two catchlights.
      float dark = 1. - smoothstep(.46, .62, dot(base, vec3(.3, .59, .11))); vec3 iris = mix(vec3(.13, .06, .07), vec3(.56, .29, .15), smoothstep(.14, -.16, n.y) * smoothstep(.10, .24, base.r)); iris = mix(iris, vec3(.055, .025, .045), smoothstep(.972, .982, dot(n, normalize(vec3(uGaze, 1.)))));
      c = mix(mix(vec3(.80, .82, .93), vec3(1., .985, .96), smoothstep(.12, -.02, n.y)), iris, dark);
      c = mix(c, vec3(1.), smoothstep(.975, .985, dot(n, normalize(vec3(uGaze.x - .13, uGaze.y + .10, 1.))))); c = mix(c, vec3(.75, .88, 1.), .8 * smoothstep(.992, .996, dot(n, normalize(vec3(uGaze.x + .13, uGaze.y - .12, 1.)))));
    } else if (kind > 3.5 && dot(base, vec3(.333)) > .27) c = vec3(.72, .30, .28);
    else if (kind < 1.5) { c = mix(vec3(.62, .62, .80), vec3(.93, .915, .93), smoothstep(-.02, .14, l)); c = mix(c, vec3(1., .985, .93), smoothstep(.5, .62, l)); }
    else {
      // Black cloth: navy shadows, slate planes, a few loose strokes of light on the folds.
      c = mix(vec3(.060, .058, .110), vec3(.125, .135, .225), smoothstep(.10, .24, l)); c = mix(c, vec3(.190, .210, .330), smoothstep(.60, .74, l) * .7);
    }
    // Light from the room wraps his outline: lamp gold on one side, sky blue on the other.
    if (kind < 2.5 || kind > 3.5) { float wrap = pow(1. - facing, 2.6) * (part > 1.5 ? .45 : kind > 3.5 ? .6 : 1.); c += wrap * smoothstep(.15, .7, n.x) * vec3(.44, .27, .10) + wrap * smoothstep(.15, .7, -n.x) * vec3(.06, .20, .44); }
    return mix(c, c * (.55 + around), .10) * (.955 + .09 * bristle);
  }
  float line(vec2 p, float r, bool folds) {
    vec2 px = r / uRes; float id = idAt(p), e = 0.; vec3 n = normalAt(p);
    for (int i = 0; i < 4; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * px; float differ = max(abs(idAt(p + o) - id), abs(idAt(p - o) - id)); e += step(.5, differ) * .5; if (folds) e = max(e, smoothstep(.45, 1.0, 1. - dot(normalAt(p + o), normalAt(p - o))) * .8); }
    return min(e, 1.);
  }
  uniform float uCalm;
  void main() {
    vec2 px = 1. / uRes, at = vUv * uRes / uScale;
    vec3 g = texture2D(tTensor, vUv).xyz; float root = sqrt(max((g.x - g.y) * (g.x - g.y) + 4. * g.z * g.z, 0.)); vec2 v = vec2(.5 * (g.x + g.y + root) - g.x, -g.z);
    // Where nothing leads the brush, it falls into loose diagonal strokes.
    vec2 loose = normalize(vec2(1., .55 + (soft(at / 90.) - .5) * 1.6)); float lead = smoothstep(.0004, .006, g.x + g.y); vec2 t = normalize(mix(loose, length(v) > 1e-6 ? normalize(v) * sign(dot(normalize(v), loose) + 1e-4) : loose, lead) + 1e-5);
    // Bristles: smear fine noise along the stroke.
    float bristle = 0.; for (int i = -7; i <= 7; i++) bristle += soft((at + t * float(i) * 2.6) * .62); bristle = clamp((bristle / 15. - .5) * 2.4 + .5, 0., 1.);
    vec2 p = vUv + t * (bristle - .5) * 5. * uScale * px; vec3 c = texture2D(tPaint, p).rgb;
    c *= .90 + .20 * bristle; c += (soft(at / 55. + 5.) - .5) * vec3(.05, .015, -.05);
    // Contours: a darker, warmer mix of the colour already there, never pure black.
    vec2 w = p + (vec2(soft(at / 14.), soft(at / 14. + 50.)) - .5) * 1.6 * uScale * px; float id = idAt(w), d = depthAt(w), e = 0., r = (1.0 + 1.3 * soft(at / 34. + 3.)) * uScale;
    for (int i = 0; i < 4; i++) { float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * r * px; e = max(e, step(.5, max(abs(idAt(w + o) - id), abs(idAt(w - o) - id)))); }
    float near = smoothstep(11., 5., d), him = partAt(w);
    if (him > .5) {
      float weight = (.75 + .75 * soft(at / 28. + 3.)) * uScale, k = kindAt(w); vec3 around = c; c = character(w, at, bristle, around);
      float drawn = max(line(w, weight, k < 2.5 || k > 3.5), .5 * line(w, weight * 1.7, false)); c = mix(c, him > 1.5 ? vec3(.035, .025, .075) : k > 1.5 && k < 2.5 ? vec3(.30, .10, .13) : vec3(.045, .03, .08), drawn); e = 0.;
    } c = mix(c, c * vec3(.34, .27, .36), e * near * .95 * smoothstep(.05, .3, soft(at / 20. + 70.)));
    float weave = (sin(at.x * 2.1) * sin(at.y * 2.1)) * .5 + soft(at * 1.3) - .5; c += weave * (him > .5 ? .004 : .016);
    float grey = dot(c, vec3(.299, .587, .114)); c = mix(c, vec3(grey) * vec3(1.03, 1., .95), uCalm * (him > .5 ? .45 : 1.));
    vec2 q = vUv - .5; c *= 1. - .30 * smoothstep(.25, .85, dot(q, q) * 2.);
    gl_FragColor = vec4(c, 1.);
  }`;

const half = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });

export class PaintStyle implements Style {
  /** Share of full resolution the brush works at. */
  detail = 0.62;
  exposure = 1;
  /** Where the light on him comes from, as seen by the camera. */
  readonly key = new Vector3(0.42, 0.66, 0.62).normalize();
  /** 0 keeps the paint at full strength; towards 1 the colours go quiet, his less than the room. */
  calm = 0;
  /** Which way his eyes face on screen, so the catchlights sit on the iris. */
  readonly gaze = new Vector2();
  private lit = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
  private graded = half(); private tensor = half(); private smooth = half(); private painted = half();
  private g = new GBuffer(); private read = readUniforms();
  private grade = pass({ tColor: { value: null }, uExposure: { value: 1 } }, GRADE);
  private tens = pass({ tColor: { value: null }, uPx: { value: [0, 0] } }, TENSOR);
  private blur = pass({ tTensor: { value: null }, uStep: { value: [0, 0] } }, BLUR);
  private kuwahara = pass({ tColor: { value: null }, tTensor: { value: null }, uPx: { value: [0, 0] } }, KUWAHARA, { RADIUS: 5, SHARP: "0.12" });
  private finish = pass({ ...this.read, tPaint: { value: null }, tTensor: { value: null }, uGaze: { value: this.gaze }, uKey: { value: this.key }, uScale: { value: 1 }, uSeed: { value: 0 }, uCalm: { value: 0 } }, FINISH);

  render({ gl, scene, camera, out }: Frame) {
    // Brush size is tied to picture height, so a large window gets the same strokes and not finer ones.
    const h = Math.min(Math.round(out.h * this.detail), 640), w = Math.round((h * out.w) / out.h), px = [1 / w, 1 / h];
    for (const t of [this.lit, this.graded, this.tensor, this.smooth, this.painted]) fit(t, w, h);
    gl.setRenderTarget(this.lit); gl.clear(); gl.render(scene, camera); this.g.render(gl, scene, camera, out.w, out.h);
    const set = (m: typeof this.grade, v: Record<string, unknown>) => { for (const k in v) m.uniforms[k].value = v[k]; };
    set(this.grade, { tColor: this.lit.texture, uExposure: this.exposure }); draw(gl, this.grade, this.graded);
    set(this.tens, { tColor: this.graded.texture, uPx: px }); draw(gl, this.tens, this.tensor);
    set(this.blur, { tTensor: this.tensor.texture, uStep: [px[0], 0] }); draw(gl, this.blur, this.smooth);
    set(this.blur, { tTensor: this.smooth.texture, uStep: [0, px[1]] }); draw(gl, this.blur, this.tensor);
    set(this.kuwahara, { tColor: this.graded.texture, tTensor: this.tensor.texture, uPx: px }); draw(gl, this.kuwahara, this.painted);
    feed(this.read, this.g, camera, out.w, out.h); set(this.finish, { tPaint: this.painted.texture, tTensor: this.tensor.texture, uScale: Math.max(out.h / 900, 0.5), uCalm: this.calm }); drawTo(gl, this.finish, out);
  }
  dispose() { for (const t of [this.lit, this.graded, this.tensor, this.smooth, this.painted, this.g]) t.dispose(); for (const m of [this.grade, this.tens, this.blur, this.kuwahara, this.finish]) m.dispose(); }
}
