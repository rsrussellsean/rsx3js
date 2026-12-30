/** 16-bit pixel art: drawn tiny, limited to a fixed palette, enlarged with hard edges. */
import { Color, HalfFloatType, LinearFilter, LinearSRGBColorSpace, NearestFilter, Vector3, WebGLRenderTarget } from "three";
import { feed, GBuffer, prepareShadows, READ, readUniforms } from "./gbuffer";
import { draw, drawTo, fit, pass, prepare, type Frame, type Style } from "./screen";

/** Sunset room: plum shadows, dusty rose, orange and gold light, a little teal, one electric blue. */
export const SUNSET = [
  "#0d0a14", "#17121f", "#221a2e", "#33243f", "#4a3052", "#653f64", "#865273", "#a8687c", "#c98488", "#e2a596", "#f2c6a8", "#fbe3c4", "#fff6dc", "#3a1c26", "#5c2a2e", "#84383a",
  "#a94b42", "#cf6545", "#ee8448", "#fba656", "#ffc86e", "#ffe394", "#3b2a24", "#5e4231", "#8a6040", "#b58553", "#2c4348", "#4b6a5e", "#7f9468", "#c9cfe0", "#0088ff", "#76c4f2",
];
/** Snowy night: deep blue outside, amber lamplight inside, cold white snow, one electric blue. */
export const WINTER = [
  "#070a18", "#0d1328", "#151f3f", "#1f2f5c", "#2b437c", "#3d5f9f", "#5a84c0", "#86aedb", "#b9d6ef", "#e6f2fb", "#ffffff", "#141017", "#221821", "#38242a", "#533232", "#73443a",
  "#965d42", "#ba7c4e", "#d9a066", "#f0c48c", "#fbe3bd", "#ffb44a", "#ffd479", "#e2783a", "#b04a34", "#f2b597", "#cf8b78", "#9c5f5c", "#24433f", "#3f6b52", "#6f9a5e", "#0088ff",
];
/** The café: redwood, oak and brass inside, clean cobalt snow-light outside, leaf greens, black cloth, his skin, one electric blue. */
export const CAFE = [
  "#0a0912", "#15121c", "#241318", "#35191c", "#4d2726", "#663629", "#7a4230", "#985636", "#b86f3f", "#d98f4e", "#efb468", "#ffd98a", "#fff1b8", "#fffaea", "#ffa63e", "#e2743a", "#d0342f", "#8f2632",
  "#0a1238", "#121d55", "#1d2f74", "#2c4594", "#4568b8", "#6f94d8", "#a3c1ee", "#d3e4fa", "#ffffff", "#12281f", "#1f4433", "#2f6644", "#4b8f42", "#7fb548", "#b4d46a",
  "#1c1c28", "#2b2c3c", "#42445a", "#666a82", "#9498ac", "#c4c8d6", "#f9d0ae", "#eca982", "#c77f62", "#94503f", "#f0dcb4", "#cdb088", "#0088ff",
];
const SHRINK = /* glsl */ `
  ${READ}
  uniform sampler2D tColor; uniform vec3 uPalette[COLORS]; uniform vec2 uPx; uniform float uExposure, uDither, uRich, uKeep, uReach, uOpen;
  vec3 seen(vec3 c) { return clamp((c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14), 0., 1.); }
  void main() {
    vec2 cell = floor(vUv * uRes), mid = (cell + .5) / uRes, e = 1. / uRes; vec3 c = vec3(0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) c += seen(textureLod(tColor, mid + vec2(x, y) * uPx, 0.).rgb * uExposure);
    c = pow(c / 9., vec3(1. / 2.2)); float id = idAt(mid), d = depthAt(mid), kind = kindAt(mid);
    c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, uRich);
    // His black clothes stay black under amber lamps.
    if (partAt(mid) == 1. && kind > 3.5 && kind < 4.5) c = mix(dot(c, vec3(.3, .59, .11)) * vec3(.93, .96, 1.16), c, uKeep);
    // Selective outline: only where something nearer ends in front of something farther.
    float rim = 0., inner = 0.; for (int i = 0; i < 4; i++) { vec2 o = (i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1)) * e; float other = depthAt(mid + o); rim = max(rim, step(.16, d - other) * step(.5, kindAt(mid + o)) * step(.5, abs(idAt(mid + o) - id))); inner = max(inner, step(.5, abs(idAt(mid + o) - id)) * step(other + .004, d) * step(d - other, .16)); }
    // Eyes stay two clean tones; anything subtler is lost at this size.
    if (kind > 2.5 && kind < 3.5) { float l = dot(texture2D(tAlbedo, mid).rgb, vec3(.3, .59, .11)); c = l > .55 ? vec3(1., .965, .86) : vec3(.05, .04, .08); }
    // Sprites are drawn in their own colours with one shadow tone and a dark line where a nearer part overlaps, never matched to the palette.
    if (kind > 6.5 && partAt(mid) > .5) {
      vec3 own = textureLod(tAlbedo, mid, 0.).rgb; float lit = dot(c, vec3(.3, .59, .11)) / max(.05, dot(own, vec3(.3, .59, .11))), line = 0.;
      for (int i = 0; i < 4; i++) { vec2 p = mid + (i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1)) * e; line = max(line, step(.5, abs(idAt(p) - id)) * step(depthAt(p) + .03, d)); }
      // A window is left clear, for the live page behind the picture; whatever stands in front still covers it.
      if (uOpen > .5 && partAt(mid) > 1.5) { float edge = max(line, rim); gl_FragColor = vec4(vec3(.1, .085, .09) * edge, edge); return; }
      gl_FragColor = vec4(mix(own * (lit < .62 ? vec3(.8, .77, .78) : vec3(1.)), vec3(.1, .085, .09), max(line, rim)), 1.); return;
    }
    vec2 b = mod(cell, 4.); float bayer = mod(b.x * 2. + b.y * 3. + floor(b.x / 2.) * 5. + floor(b.y / 2.) * 7. + b.x * b.y * 4., 16.) / 16. - .47;
    c += bayer * uDither * step(kind, 1.5); c = mix(c, c * vec3(.72, .56, .62), inner * (kind > 2.5 && kind < 3.5 ? 0. : 1.)); vec3 best = uPalette[0]; float near = 1e9;
    for (int i = 0; i < COLORS; i++) { vec3 q = uPalette[i] - c; float m = dot(q * q, vec3(.35, .5, .25)); if (m < near) { near = m; best = uPalette[i]; } }
    gl_FragColor = vec4(mix(best, uPalette[0], rim * step(d, uReach)), 1.);
  }`;
const GROW = /* glsl */ `uniform sampler2D tSmall; void main() { gl_FragColor = texture2D(tSmall, vUv); }`;

export class PixelStyle implements Style {
  /** Picture height in art pixels. */
  lines = 210;
  exposure = 1;
  /** Strength of the checker between two tones. */
  dither = 0.045;
  /** Colour strength before the palette is matched; 1 leaves it alone. */
  rich = 1.2;
  /** How much lamp colour his black clothes take on, 0 to 1. */
  warmBlacks = 1;
  /** Things farther than this many metres get no dark outline. */
  reach = 14;
  /** Width of the lit picture for each art pixel: 3 is smoothest, 2 is quicker. */
  over = 3;
  /** Leave windows clear, so the page behind the canvas shows through them. */
  open = false;
  constructor(private colours: string[] = SUNSET) {}
  private lit = new WebGLRenderTarget(4, 4, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter });
  private small = new WebGLRenderTarget(4, 4, { minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  private g = new GBuffer(); private read = readUniforms();
  private shrink = pass({ ...this.read, tColor: { value: null }, uPx: { value: [0, 0] }, uExposure: { value: 1 }, uDither: { value: 0 }, uRich: { value: 1.2 }, uKeep: { value: 1 }, uReach: { value: 14 }, uOpen: { value: 0 }, uPalette: { value: this.colours.map((h) => { const c = new Color().setStyle(h, LinearSRGBColorSpace); return new Vector3(c.r, c.g, c.b); }) } }, SHRINK, { COLORS: this.colours.length });
  private grow = pass({ tSmall: { value: null } }, GROW);

  /** Build everything this style needs in the background, so the first picture does not freeze the page. */
  async prepare({ gl, scene, camera }: Pick<Frame, "gl" | "scene" | "camera">) {
    // One group after another: started together they would crowd out the rest of the page.
    for (const start of [() => prepareShadows(gl, scene, camera, this.small), () => this.g.prepare(gl, scene, camera), () => { gl.setRenderTarget(this.lit); return gl.compileAsync(scene, camera); }, () => prepare(gl, this.shrink, this.small), () => prepare(gl, this.grow, null)]) {
      const was = gl.getRenderTarget(), done = start(); gl.setRenderTarget(was); await done;
    }
    // The first use of each program makes the browser stop and check it: a few at a time, between frames.
    let from = performance.now(); for (const p of [...(gl.info.programs ?? [])] as { getUniforms?: () => unknown }[]) { p.getUniforms?.(); if (performance.now() - from > 12) { await new Promise((r) => setTimeout(r)); from = performance.now(); } }
  }
  /** `fresh: false` shows the last drawing again without redrawing the scene. */
  render({ gl, scene, camera, out }: Frame, fresh = true) {
    const size = Math.max(2, Math.round(out.h / this.lines)), w = Math.ceil(out.w / size), h = Math.ceil(out.h / size);
    if (!fresh && this.small.width === w && this.small.height === h) { drawTo(gl, this.grow, out); return; }
    fit(this.lit, w * this.over, h * this.over); fit(this.small, w, h);
    gl.setRenderTarget(this.lit); gl.clear(); gl.render(scene, camera); this.g.render(gl, scene, camera, w, h); feed(this.read, this.g, camera, w, h);
    const u = this.shrink.uniforms; u.tColor.value = this.lit.texture; u.uPx.value = [1 / (w * 3), 1 / (h * 3)]; u.uExposure.value = this.exposure; u.uDither.value = this.dither; u.uRich.value = this.rich; u.uKeep.value = this.warmBlacks; u.uReach.value = this.reach; u.uOpen.value = +this.open; draw(gl, this.shrink, this.small);
    this.grow.uniforms.tSmall.value = this.small.texture; drawTo(gl, this.grow, out);
  }
  dispose() { this.lit.dispose(); this.small.dispose(); this.g.dispose(); this.shrink.dispose(); this.grow.dispose(); }
}
