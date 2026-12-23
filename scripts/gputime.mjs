// GPU cost of each render pass on the production build, at full resolution (npm run build first).
// usage: node scripts/gputime.mjs [1920x1080] [t,t,...]   Run it alone: anything else using the GPU skews it.
import { chromium } from "playwright";
import { GPU, openFilm } from "./film.mjs";
import { serve } from "./serve.mjs";
const [w, h] = (process.argv[2] ?? "1920x1080").split("x").map(Number), times = (process.argv[3] ?? "1.4,2.4,3.4,4.9,6.0,7.0").split(",").map(Number), PORT = 4190, server = await serve(PORT);
const spy = (p) => p.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, G = (window.__gpu = { on: false, frame: 0, pend: [] }); let X, open = null, label = "canvas";
  const stop = (c) => { if (open) { c.endQuery(X.TIME_ELAPSED_EXT); open = null; } };
  const begin = (c, extra) => { if (!G.on || open) return; X ??= c.getExtension("EXT_disjoint_timer_query_webgl2"); if (!X) return; const v = c.getParameter(c.VIEWPORT); open = c.createQuery(); c.beginQuery(X.TIME_ELAPSED_EXT, open); G.pend.push([G.frame, extra ?? `${label} ${v[2]}x${v[3]}`, open]); };
  G.close = (c) => stop(c); const ids = new WeakMap(); let n = 0;
  const bind = P.bindFramebuffer; P.bindFramebuffer = function (t, f) { stop(this); if (f && !ids.has(f)) ids.set(f, ++n); label = f ? "fb" + ids.get(f) : "canvas"; return bind.call(this, t, f); };
  for (const k of ["drawArrays", "drawElements", "drawElementsInstanced", "drawArraysInstanced", "clear"]) { const real = P[k]; P[k] = function (...a) { begin(this); return real.apply(this, a); }; }
  const blit = P.blitFramebuffer; P.blitFramebuffer = function (...a) { stop(this); begin(this, `msaa resolve ${a[6]}x${a[7]}`); const r = blit.apply(this, a); stop(this); return r; };
});
const b = await chromium.launch({ channel: "chrome", args: GPU }), p = await openFilm(b, `http://localhost:${PORT}/`, { viewport: { width: w, height: h } }, spy);
console.log(JSON.stringify(await p.evaluate(async (times) => {
  const d = window.__d, G = window.__gpu, cv = document.querySelector("#rsx-intro canvas"), c = cv.getContext("webgl2"), wait = async (n, f) => { while (n--) { await new Promise((r) => requestAnimationFrame(r)); f?.(); } };
  const info = c.getExtension("WEBGL_debug_renderer_info"), res = { gpu: info && c.getParameter(info.UNMASKED_RENDERER_WEBGL), canvas: [cv.width, cv.height] }, q = (a, f) => a.sort((x, y) => x - y)[Math.floor(a.length * f)];
  for (const t of times) {
    d.clock.t = t; await wait(10); const dt = []; let l = performance.now(); await wait(40, () => { const n = performance.now(); dt.push(n - l); l = n; });
    G.pend = []; G.on = true; await wait(30, () => { G.close(c); G.frame++; }); G.on = false; G.close(c); await wait(15);
    const X = c.getExtension("EXT_disjoint_timer_query_webgl2"), by = {}, tot = {}; let lost = 0;
    for (const [f, k, qy] of G.pend) { if (!c.getQueryParameter(qy, c.QUERY_RESULT_AVAILABLE)) { lost++; continue; } const ms = c.getQueryParameter(qy, c.QUERY_RESULT) / 1e6; ((by[k] ??= {})[f] ??= 0); by[k][f] += ms; tot[f] = (tot[f] ?? 0) + ms; }
    const passes = Object.entries(by).map(([k, v]) => [k, +q(Object.values(v), 0.25).toFixed(2)]).filter((x) => x[1] >= 0.05).sort((x, y) => y[1] - x[1]);
    res["t" + t] = { frameMs: [+q(dt, 0.5).toFixed(1), +q(dt, 0.95).toFixed(1)], gpuMs: [+q(Object.values(tot), 0.25).toFixed(1), +q(Object.values(tot), 0.5).toFixed(1)], lost, passes: passes.map((x) => x.join(": ")).join(" | ") };
  }
  return res;
}, times), null, 1));
await b.close(); server.close();
