/** Manga ink on paper: black fills, uneven pen lines, hatching, one blue. */
import { Vector3 } from "three";
import { feed, GBuffer, READ, readUniforms } from "./gbuffer";
import { drawTo, pass, type Frame, type Style } from "./screen";

const FRAG = /* glsl */ `
  ${READ}
  uniform float uSeed, uScale; uniform vec3 uLight, uPaper, uInk, uBlue;

  void main() {
    vec2 px = 1. / uRes, at = vUv * uRes / uScale;
    // The hand: slow drift plus a finer tremble, both redrawn on every held drawing.
    vec2 drift = vec2(soft(at / 46. + uSeed * 7.1), soft(at / 46. + 90. + uSeed * 3.7)) - .5, shake = vec2(soft(at / 9. + uSeed * 13.), soft(at / 9. + 40. + uSeed * 5.)) - .5;
    vec2 p = vUv + (drift * 3.2 + shake * 1.1) * uScale * px;

    float id = idAt(p), kind = kindAt(p), d = depthAt(p); vec3 n = normalAt(p), albedo = texture2D(tAlbedo, p).rgb;
    float press = .55 + .95 * soft(at / 30. + uSeed * 2. + 11.), r = press * 1.15 * uScale;

    float outline = 0., crease = 0., blackBeside = 1.;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * .7854; vec2 o = vec2(cos(a), sin(a)) * r * px;
      float i1 = idAt(p + o), i2 = idAt(p - o), d1 = depthAt(p + o), d2 = depthAt(p - o);
      outline = max(outline, step(.5, max(abs(i1 - id), abs(i2 - id))));
      outline = max(outline, step(.022, (max(d1, d2) - d) / d) * step(.012, abs(d1 + d2 - 2. * d) / d));
      vec3 n1 = normalAt(p + o), n2 = normalAt(p - o);
      crease = max(crease, smoothstep(.10, .34, 1. - dot(n1, n2)));
      blackBeside = min(blackBeside, step(3.5, kindAt(p + o)) * step(kindAt(p + o), 4.5) * step(3.5, kindAt(p - o)) * step(kindAt(p - o), 4.5));
    }

    // Paper: warm, fibrous, slightly uneven.
    float fibre = soft(at * vec2(.9, .35)) * .5 + soft(at * 1.7) * .5; vec3 paper = uPaper * (.965 + .05 * fibre); vec3 col = paper;
    float lit = dot(normalize(n + 1e-4), uLight);

    // Pen hatching that follows a slanted hand, broken up so no line runs clean.
    float lane = (at.x + at.y * .82) / 5.4 + (soft(at / 26. + uSeed) - .5) * .9, hatch = smoothstep(.62, .80, abs(fract(lane) - .5) * 2.) * step(.24, soft(vec2(floor(lane) * 3.1, at.y / 17.)));
    float lane2 = (at.x - at.y * .9) / 6.2, cross2 = smoothstep(.7, .85, abs(fract(lane2) - .5) * 2.);

    if (kind > .5 && kind < 1.5) { col = mix(paper, vec3(1.), .35); float s = smoothstep(.08, -.02, lit - .1); col = mix(col, uInk, hatch * s * .8); col = mix(col, uInk, cross2 * smoothstep(-.35, -.45, lit) * .7); }
    else if (kind < 2.5 && kind > 1.5) {
      col = mix(paper, vec3(1.), .6);
      // Shadow thrown by the fringe: look towards the light for hair standing in front.
      float fringe = 0.; for (int k = 1; k <= 3; k++) { vec2 q = p + vec2(-.25, 1.) * float(k) * 3.4 * uScale * px * clamp(4.2 / d, .4, 2.2); fringe = max(fringe, step(3.5, kindAt(q)) * step(kindAt(q), 4.5) * step(depthAt(q) + .015, d)); }
      col = mix(col, uInk, hatch * max(fringe, smoothstep(-.42, -.52, lit)) * .8);
      // Blush: three quick strokes where the painted skin is reddest.
      float blush = smoothstep(.29, .35, albedo.r - albedo.g) * step(.5, n.z); col = mix(col, uInk, blush * smoothstep(.6, .8, abs(fract((at.x + at.y * .35) / 6.5) - .5) * 2.) * .55);
    }
    else if (kind < 3.5 && kind > 2.5) { float l = dot(albedo, vec3(.3, .59, .11)); col = mix(uInk, vec3(1.), smoothstep(.50, .62, l)); }
    else if (kind > 5.5) { col = mix(paper, uInk, .10 + .10 * soft(at / 40.)); col = mix(col, uInk, smoothstep(.74, .9, abs(fract((at.x * .5 + at.y) / 13. + (soft(at / 30. + uSeed) - .5) * .5) - .5) * 2.) * .5); }
    else if (kind > 4.5) { col = uBlue * (.94 + .12 * fibre); }
    else if (kind > 3.5) {
      // Solid black, with the dry patches a brush pen leaves and a ragged ring of light.
      col = uInk; float streak = soft(vec2(atan(n.x, n.z) * 9., 3. + id)), ring = smoothstep(.10, .0, abs(n.y - .62 + (streak - .5) * .34) - .035 * streak);
      col = mix(col, paper, ring * step(.56, streak) * step(.1, n.z));
      col = mix(col, paper, step(.985, soft(at * .8 + 7.)) * .5);
    }
    float blackHere = step(3.5, kind) * step(kind, 4.5);
    vec3 line = mix(uInk, paper, blackHere * blackBeside);
    float ink = max(outline, crease * mix(.95, .75, blackHere));
    if (kind > 2.5 && kind < 3.5) ink = outline;
    // The pen lifts now and then, except on the outer contour.
    ink *= mix(step(.22, soft(at / 12. + uSeed * 4.)), 1., outline);
    gl_FragColor = vec4(mix(col, line, ink), 1.);
  }`;

export class InkStyle implements Style {
  /** Drawings per second. Low on purpose: it is the held-frame look of hand animation. */
  fps = 8;
  private g = new GBuffer();
  private read = readUniforms();
  private mat = pass({ ...this.read, uSeed: { value: 0 }, uScale: { value: 1 }, uLight: { value: new Vector3(-0.45, 0.72, 0.53).normalize() }, uPaper: { value: new Vector3(0.953, 0.933, 0.886) }, uInk: { value: new Vector3(0.055, 0.05, 0.06) }, uBlue: { value: new Vector3(0, 0.533, 1) } }, FRAG);

  render({ gl, scene, camera, time, out }: Frame) {
    this.g.render(gl, scene, camera, out.w, out.h); feed(this.read, this.g, camera, out.w, out.h);
    this.mat.uniforms.uSeed.value = Math.floor(time * this.fps) % 5; this.mat.uniforms.uScale.value = Math.max(out.h / 900, 0.55);
    drawTo(gl, this.mat, out);
  }
  dispose() { this.g.dispose(); this.mat.dispose(); }
}
