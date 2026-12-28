/** Full-colour anime: flat colour with one tinted shadow, coloured line art, a painted dusk sky and light that blooms. */
import { HalfFloatType, LinearFilter, Matrix4, PerspectiveCamera, Vector2, Vector3, WebGLRenderTarget } from "three";
import { feed, GBuffer, READ, readUniforms } from "./gbuffer";
import { draw, drawTo, fit, pass, type Frame, type Style } from "./screen";

const PICTURE = /* glsl */ `
  ${READ}
  uniform mat4 uCam; uniform vec2 uTan; uniform vec3 uKey, uSun, uHead; uniform float uTime, uHeld, uScale, uFlash;

  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * soft(p); p = p * 2.03 + vec2(17.3, 9.1); a *= .5; } return s; }
  vec3 viewAt(vec2 p, float d) { return vec3((p * 2. - 1.) * uTan * d, -d); }
  vec2 screenOf(vec3 v) { return v.xy / (-v.z * uTan) * .5 + .5; }

  /** Dusk: violet overhead, ember at the horizon, clouds in three flat tones lit from below. */
  vec3 sky(vec3 r) {
    float h = r.y, sun = max(dot(r, uSun), 0.);
    vec3 c = mix(vec3(.98, .52, .30), vec3(.80, .33, .45), smoothstep(-.02, .13, h)); c = mix(c, vec3(.43, .26, .62), smoothstep(.09, .27, h)); c = mix(c, vec3(.17, .19, .50), smoothstep(.22, .62, h));
    c = mix(c, vec3(1., .74, .38), pow(sun, 60.) * .62); c += vec3(1., .55, .2) * pow(sun, 7.) * .07;
    vec2 q = r.xz / max(h + .16, .05); q = vec2(q.x * .8, q.y * 1.55) + vec2(uTime * .006, 0.);
    float warp = fbm(q * 1.3 + 3.), n = fbm(q * 1.15 + warp * 1.1), high = smoothstep(.02, .16, h);
    float body = smoothstep(.485, .505, n) * high, under = smoothstep(.545, .565, fbm(q * 1.15 + warp * 1.1 + vec2(.05, -.11))), thick = smoothstep(.60, .625, n);
    vec3 lit = mix(vec3(1., .56, .34), vec3(.90, .42, .56), smoothstep(.1, .42, h)), shade = mix(vec3(.60, .30, .52), vec3(.30, .23, .54), smoothstep(.08, .45, h));
    c = mix(c, mix(lit, shade, max(under, thick * .85)), body * .92);
    c = mix(c, vec3(1., .80, .50), smoothstep(.470, .488, n) * (1. - smoothstep(.492, .506, n)) * high * (.35 + .65 * pow(sun, 3.)));
    float disc = smoothstep(.99908, .99918, dot(r, uSun)); return mix(c, vec3(1.42, 1.18, .82), disc);
  }

  /** Is something standing between this point and the light? Marched on screen, so sleeves, chin and fringe throw crisp shapes. */
  float thrown(vec3 at, vec3 l, float reach, bool face) {
    for (int i = 1; i <= 9; i++) { vec3 q = at + l * reach * (float(i) / 9.); vec2 s = screenOf(q); float gap = -q.z - depthAt(s); if (gap > .014 && gap < .55 && !(face && partAt(s) < 1.5)) return 1.; }
    return 0.;
  }

  void main() {
    vec2 px = 1. / uRes, at = vUv * uRes / uScale; float kind = kindAt(vUv), d = depthAt(vUv), id = idAt(vUv), part = partAt(vUv);
    vec3 v = viewAt(vUv, d), ray = normalize(mat3(uCam) * viewAt(vUv, 1.)), col; vec3 heaven = sky(ray);
    // Line art: thicker near us, gone in the distance.
    float w = clamp(3.6 / d, .32, 1.35) * uScale * (.75 + .5 * soft(at / 38. + 5.)), outline = 0., crease = 0.; vec3 n = normalAt(vUv);
    float far = d;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * w * px; float d1 = depthAt(vUv + o), d2 = depthAt(vUv - o), k1 = kindAt(vUv + o), k2 = kindAt(vUv - o);
      if (k1 < .5) d1 = 90.; if (k2 < .5) d2 = 90.;
      float here = kind < .5 ? 90. : d; far = min(far, min(d1, d2));
      outline = max(outline, step(.5, max(abs(idAt(vUv + o) - id), abs(idAt(vUv - o) - id))));
      outline = max(outline, step(.02, (max(d1, d2) - here) / here) * step(.012, abs(d1 + d2 - 2. * here) / here));
      crease = max(crease, 1. - dot(normalAt(vUv + o), normalAt(vUv - o)));
    }
    if (kind < .5) { gl_FragColor = vec4(mix(heaven, vec3(.09, .05, .16), outline * smoothstep(15., 5., far)), 1.); return; }

    vec3 base = pow(max(textureLod(tAlbedo, vUv, 0.).rgb, 0.), vec3(.909)), world = (uCam * vec4(v, 1.)).xyz, wn = mat3(uCam) * n;
    vec3 l = normalize(uKey * mat3(uCam)), sunV = normalize(uSun * mat3(uCam)), headV = v - uHead;
    float hand = (soft(at / 13. + uHeld) - .5) * .09, lit = dot(n, l) + hand, shadow = 0., fold = crease; crease = smoothstep(.30, .52, fold); float lines = max(outline, crease * .8); vec3 ink = base * .22 + vec3(.05, .025, .10);

    if (kind > 1.5 && kind < 2.5) {
      // Skin. The face is shaded as one simple round form, so no lumps show on the cheeks.
      bool face = length(headV) < .62 && headV.y > -.41; vec3 round_ = normalize(headV * vec3(1., .3, 1.) + vec3(0., 0., .12)); if (face) lit = dot(normalize(mix(n, round_, .92)), normalize(l * vec3(1.15, .12, 1.))) + .20;
      shadow = thrown(v + n * .012, l, face ? .17 : .30, face); float t = smoothstep(-.015, .015, lit - .08) * (1. - shadow);
      vec3 lite = base * vec3(1.05, 1.02, .98) + vec3(.03, .015, 0.), dark = base * vec3(.80, .56, .66); col = mix(dark, lite, t);
      col = mix(col, vec3(.93, .43, .34), (smoothstep(.0, .05, lit - .06) - smoothstep(.05, .11, lit - .06)) * .22 * (1. - shadow));
      if (!face) lines = max(outline, smoothstep(.10, .26, fold) * .9); ink = vec3(.33, .11, .16);
    } else if (kind > 2.5 && kind < 3.5) {
      float bright = dot(base, vec3(.3, .59, .11)); shadow = thrown(v, l, .13, true); col = mix(vec3(.10, .06, .13), base * vec3(1., .98, 1.02), smoothstep(.12, .5, bright)); col *= mix(1., .74, shadow); lines = outline;
    } else if (part > 1.5) {
      // Hair: near-black violet with one broken band of sky light round the crown.
      vec3 r = normalize(headV); float turn = atan(r.x, r.z + .15), strand = soft(vec2(turn * 15., 2.)), fine = soft(vec2(turn * 46., 7.)), up = r.y + (strand - .5) * .20 + (fine - .5) * .045;
      col = mix(vec3(.065, .048, .110), vec3(.125, .098, .195), smoothstep(-.02, .02, lit - .18));
      float band = smoothstep(.075, .055, abs(up - .60)) * step(.36, strand) * smoothstep(-.1, .1, n.z); col = mix(col, vec3(.33, .33, .62), band * .9); col = mix(col, vec3(.62, .62, .92), smoothstep(.026, .016, abs(up - .615)) * step(.50, strand) * smoothstep(.1, .3, n.z) * .8);
      ink = vec3(.035, .022, .075); lines = max(outline, crease * .55);
    } else if (kind > 6.5) {
      // Metal: hard-edged bands of sky, the brightest where it faces the dusk.
      vec3 r = reflect(normalize(v), n); float s = r.y * .6 + r.x * .35 + .5; vec3 cold = base * vec3(.62, .64, .84), warm = base * vec3(1.12, 1.06, 1.) + .06; col = mix(cold, warm, smoothstep(.44, .47, s)); col = mix(col, vec3(1.25, 1.2, 1.12), smoothstep(.80, .83, s)); ink = base * .2 + vec3(.04, .02, .08);
    } else if (kind > 4.5 && kind < 5.5) { col = base * 1.75; lines *= .5; }
    else {
      bool near = d < 9.; if (near) shadow = thrown(v + n * .015, l, .42, false);
      float t = smoothstep(-.015, .015, lit - .10) * (1. - shadow), deep = smoothstep(-.015, .015, -lit - .42);
      vec3 lite = base * vec3(1.10, 1.03, 1.0) + vec3(.035, .022, .03), dark = base * vec3(.50, .43, .72) + vec3(.012, .004, .035); col = mix(dark, lite, t); col = mix(col, dark * vec3(.72, .68, .82), deep);
      if (kind > 5.5) { col = mix(base * vec3(.48, .42, .74), base * vec3(1.12, 1.02, .92), smoothstep(-.03, .03, wn.y - .15 + hand)); lines = outline * .30; }
    }

    // Sunset catching every edge turned away from us, with a cooler, thinner edge on the other side.
    if (kind < 4.5 || kind > 5.5) {
      vec2 toSun = normalize(sunV.xy + 1e-4), step_ = px * uScale * clamp(15. / d, .8, 5.4); float e = (kind > 2.5 && kind < 3.5) ? 0. : 1.;
      float a = depthAt(vUv + toSun * step_), b = depthAt(vUv - vec2(toSun.x, -abs(toSun.y)) * step_ * .55); if (kindAt(vUv + toSun * step_) < .5) a = 90.; if (kindAt(vUv - vec2(toSun.x, -abs(toSun.y)) * step_ * .55) < .5) b = 90.;
      float gain = smoothstep(14., 7., d); col = mix(col, mix(vec3(1.18, .62, .30), base + .35, .18), smoothstep(.22, .30, a - d) * e * gain * .92); col = mix(col, col + vec3(.12, .20, .50), smoothstep(.22, .30, b - d) * e * gain * step(a - d, .22));
    }
    col = mix(col, ink, lines * smoothstep(17., 6., d));

    // Distance: everything sinks into violet haze, with mist lying in the valleys.
    float haze = 1. - exp(-max(d - 7., 0.) * .021), drift = fbm(world.xz * .16 + vec2(uTime * .03, 0.)) * 1.5 + fbm(vec2(world.x * .4 - uTime * .02, world.y * .9)) * .8;
    vec3 air = mix(vec3(.50, .33, .62), vec3(.98, .55, .42), pow(max(dot(ray, uSun), 0.), 7.)); col = mix(col, air, haze * .92);
    float mist = smoothstep(.9, -2.2, world.y + drift - 1.2) * smoothstep(6.5, 14., d); col = mix(col, mix(vec3(.66, .50, .78), vec3(1., .70, .55), pow(max(dot(ray, uSun), 0.), 9.)), mist * .78);
    gl_FragColor = vec4(col + uFlash * .5, 1.);
  }`;
const BRIGHT = /* glsl */ `uniform sampler2D tIn; uniform vec2 uPx; void main() { vec3 c = vec3(0.); for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) c += textureLod(tIn, vUv + vec2(x, y) * uPx, 0.).rgb; c *= .25; gl_FragColor = vec4(c * smoothstep(.86, 1.25, max(c.r, max(c.g, c.b))), 1.); }`;
const BLUR = /* glsl */ `uniform sampler2D tIn; uniform vec2 uStep; void main() { vec3 c = textureLod(tIn, vUv, 0.).rgb * .2; float s = .2; for (int i = 1; i <= 6; i++) { float g = .2 * exp(-float(i * i) / 13.); c += g * (textureLod(tIn, vUv + uStep * float(i), 0.).rgb + textureLod(tIn, vUv - uStep * float(i), 0.).rgb); s += 2. * g; } gl_FragColor = vec4(c / s, 1.); }`;
/** Smooths the stair-steps left by the recorded edges, then adds glow, a held-frame grain and a soft vignette. */
const FINISH = /* glsl */ `
  uniform sampler2D tIn, tGlow, tWide; uniform vec2 uPx; uniform vec3 uGlint; uniform float uGrain, uFlash, uImpact, uAspect;
  float luma(vec3 c) { return dot(min(c, 1.), vec3(.3, .59, .11)); }
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec3 at(vec2 p) { return textureLod(tIn, p, 0.).rgb; }
  void main() {
    vec3 m = at(vUv); float nw = luma(at(vUv + vec2(-1, 1) * uPx)), ne = luma(at(vUv + uPx)), sw = luma(at(vUv - uPx)), se = luma(at(vUv + vec2(1, -1) * uPx)), mid = luma(m), lo = min(mid, min(min(nw, ne), min(sw, se))), hi = max(mid, max(max(nw, ne), max(sw, se)));
    vec2 dir = vec2(-((nw + ne) - (sw + se)), (nw + sw) - (ne + se)); dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((nw + ne + sw + se) * .03125, .0078)), -8., 8.) * uPx;
    vec3 a = .5 * (at(vUv - dir / 6.) + at(vUv + dir / 6.)), b = a * .5 + .25 * (at(vUv - dir * .5) + at(vUv + dir * .5)); float lb = luma(b); vec3 c = hi - lo < .03 ? m : (lb < lo || lb > hi ? a : b);
    vec3 glow = textureLod(tGlow, vUv, 0.).rgb * .75 + textureLod(tWide, vUv, 0.).rgb * .85; c = 1. - (1. - min(c, 1.)) * (1. - min(glow, 1.)); vec2 q = vUv - .5;
    c = mix(c, c * vec3(.60, .54, .78), smoothstep(.30, .82, length(q * vec2(1.02, 1.12)))); c = mix(c, vec3(1., .95, .86), uFlash); 
    vec2 s = (vUv - uGlint.xy) * vec2(uAspect, 1.) / max(uGlint.z, 1e-4); s = mat2(.966, .259, -.259, .966) * s; vec2 e = abs(s); // a four-pointed star where the light catches the blade
    float star = uGlint.z <= 0. ? 0. : smoothstep(1., .0, sqrt(e.x) + sqrt(e.y) * 1.28) * 3. + exp(-dot(s, s) * 26.) * .7; c = 1. - (1. - c) * (1. - min(star, 1.) * vec3(1., .96, .82));
    if (uImpact > .5) { // the instant of the cut: ink, paper and red only, with lines rushing in
      float v = luma(m), hot = step(1.02, min(m.r, min(m.g, m.b))), a = atan(q.y + .04, q.x * uAspect), far = length(q * vec2(uAspect, 1.)), ray = step(.60, hash(vec2(floor(a * 46.), 3. + floor(uImpact)))) * smoothstep(.40, .52, far + .18 * hash(vec2(floor(a * 46.), 9.)));
      float paper = step(uImpact > 1.5 ? .34 : .42, v); paper = uImpact > 1.5 ? paper * (1. - ray) : max(1. - paper, ray); c = mix(vec3(.075, .045, .13), vec3(1., .97, .90), max(paper, hot)); float red = smoothstep(.10, .22, m.r - max(m.g, m.b) * 1.35) * step(m.b, m.r * .62); c = mix(c, vec3(.88, .13, .15), red * (1. - hot));
    }
    c += (hash(gl_FragCoord.xy + uGrain) - .5) * .022; gl_FragColor = vec4(c, 1.);
  }`;

const buffer = () => new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
export class AnimeStyle implements Style {
  /** Drawings per second for the figure; the camera stays smooth. */
  fps = 12;
  /** Drawn larger than shown, then reduced, for clean line art. */
  detail = 1.5;
  /** Where the light on him comes from, and where the sun sits. World space. */
  readonly key = new Vector3(-0.52, 0.55, 0.66).normalize();
  readonly sun = new Vector3(-0.262, 0.052, -0.95).normalize();
  readonly head = new Vector3(0, 1.72, 0);
  /** White-out at the instant of the cut, 0 to 1. */
  flash = 0;
  /** One of two ink-and-paper drawings shown at the cut: 1, 2, or 0 for none. */
  impact = 0;
  /** A star of light: where on the picture (0 to 1), and how big. */
  readonly glint = new Vector3();
  private g = new GBuffer(); private read = readUniforms(); private inverse = new Matrix4();
  private full = buffer(); private small = [buffer(), buffer()]; private wide = [buffer(), buffer()];
  private picture = pass({ ...this.read, uCam: { value: new Matrix4() }, uTan: { value: new Vector2() }, uKey: { value: this.key }, uSun: { value: this.sun }, uHead: { value: new Vector3() }, uTime: { value: 0 }, uHeld: { value: 0 }, uScale: { value: 1 }, uFlash: { value: 0 } }, PICTURE);
  private bright = pass({ tIn: { value: null }, uPx: { value: new Vector2() } }, BRIGHT);
  private blur = pass({ tIn: { value: null }, uStep: { value: new Vector2() } }, BLUR);
  private finish = pass({ tIn: { value: null }, tGlow: { value: null }, tWide: { value: null }, uPx: { value: new Vector2() }, uGlint: { value: this.glint }, uImpact: { value: 0 }, uAspect: { value: 1 }, uGrain: { value: 0 }, uFlash: { value: 0 } }, FINISH);

  render({ gl, scene, camera, time, out }: Frame) {
    const w = Math.round(out.w * this.detail), h = Math.round(out.h * this.detail), c = camera as PerspectiveCamera, u = this.picture.uniforms, tan = Math.tan((c.fov * Math.PI) / 360);
    fit(this.full, w, h); this.g.render(gl, scene, camera, w, h); feed(this.read, this.g, camera, w, h);
    u.uCam.value.copy(c.matrixWorld); u.uTan.value.set(tan * c.aspect, tan); u.uHead.value.copy(this.head).applyMatrix4(this.inverse.copy(c.matrixWorld).invert());
    u.uTime.value = time; u.uHeld.value = Math.floor(time * this.fps) % 7; u.uScale.value = Math.max(h / 900, 0.6); u.uFlash.value = this.flash; draw(gl, this.picture, this.full);
    const step = (from: WebGLRenderTarget, pair: WebGLRenderTarget[], sw: number, sh: number, first: boolean) => {
      for (const t of pair) fit(t, sw, sh); const m = first ? this.bright : this.blur;
      if (first) { m.uniforms.tIn.value = from.texture; m.uniforms.uPx.value.set(1 / sw / 2, 1 / sh / 2); draw(gl, m, pair[0]); } else { m.uniforms.tIn.value = from.texture; m.uniforms.uStep.value.set(0, 0); draw(gl, m, pair[0]); }
      this.blur.uniforms.tIn.value = pair[0].texture; this.blur.uniforms.uStep.value.set(1 / sw, 0); draw(gl, this.blur, pair[1]); this.blur.uniforms.tIn.value = pair[1].texture; this.blur.uniforms.uStep.value.set(0, 1 / sh); draw(gl, this.blur, pair[0]);
    };
    const sw = Math.ceil(out.w / 4), sh = Math.ceil(out.h / 4); step(this.full, this.small, sw, sh, true); step(this.small[0], this.wide, Math.ceil(sw / 5), Math.ceil(sh / 5), false);
    const f = this.finish.uniforms; f.tIn.value = this.full.texture; f.tGlow.value = this.small[0].texture; f.tWide.value = this.wide[0].texture; f.uPx.value.set(1 / w, 1 / h); f.uGrain.value = Math.floor(time * 12) % 11 * 17; f.uFlash.value = this.flash; f.uImpact.value = this.impact; f.uAspect.value = out.w / out.h; drawTo(gl, this.finish, out);
  }
  dispose() { this.g.dispose(); for (const t of [this.full, ...this.small, ...this.wide]) t.dispose(); for (const m of [this.picture, this.bright, this.blur, this.finish]) m.dispose(); }
}
