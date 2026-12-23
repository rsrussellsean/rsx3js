// Browser checks on the production build (npm run build first). Email is always blocked.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
const PORT = 4188, URL_ = `http://localhost:${PORT}/`, server = await serve(PORT); mkdirSync(".shots", { recursive: true });
const args = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], b = await chromium.launch({ channel: "chrome", args });
// React Three Fiber itself still uses the class three has deprecated; nothing in this project can silence it.
const UPSTREAM = /THREE\.Clock: This module has been deprecated/;
let bad = 0; const ok = (name, pass, note = "") => { if (!pass) bad++; console.log(`${pass ? "PASS" : "FAIL"}  ${name}${note !== "" ? "  (" + note + ")" : ""}`); };
const open = async (o = {}, path = "", br = b) => {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, ...o.ctx }); if (o.seen) await ctx.addInitScript(() => localStorage.setItem("rsx-intro-seen", "1"));
  const p = await ctx.newPage(); p.logs = []; p.mail = 0;
  p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !UPSTREAM.test(m.text())) p.logs.push(m.text().slice(0, 200)); }); p.on("pageerror", (e) => p.logs.push("PAGE " + e.message.slice(0, 200)));
  await p.route(/emailjs\.com/, (r) => { p.mail++; return r.abort(); }); if (o.route) await o.route(p); await p.goto(URL_ + path); return p;
};
const live = (p) => p.evaluate(() => { const h = document.getElementById("home"), r = h.getBoundingClientRect(), cta = h.querySelector("a[href='#work']"), c = cta.getBoundingClientRect(), hit = document.elementFromPoint(c.x + c.width / 2, c.y + c.height / 2); return !document.getElementById("rsx-intro") && !document.querySelector("#site").inert && getComputedStyle(h).visibility === "visible" && Math.abs(r.x) < 1 && (hit === cta || cta.contains(hit)); });
// Wait for it to appear first: before the page wakes up there is no intro to be gone.
const gone = async (p, ms) => { await p.waitForSelector("#rsx-intro", { timeout: ms }); await p.waitForSelector("#rsx-intro", { state: "detached", timeout: ms }); };

// 1. Full play, alone on the GPU, timed frame by frame.
{
  const t0 = Date.now(), p = await open(); await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 14000 }).catch(() => {}); const ready = Date.now() - t0;
  const cv = await p.evaluate(() => { const c = document.querySelector("#rsx-intro canvas"); return [c?.width, c?.height]; }); console.log(`      canvas ${cv.join("x")}`);
  const m = await p.evaluate(() => new Promise((done) => { const d = [], s = performance.now(); let l = s; const f = (n) => { d.push(n - l); l = n; if (document.getElementById("rsx-intro") && n - s < 20000) requestAnimationFrame(f); else { const c = d.slice(1).sort((a, z) => a - z); done({ secs: (l - s) / 1000, n: c.length, med: c[c.length >> 1], p95: c[Math.floor(c.length * 0.95)], max: c.at(-1), slow: c.filter((x) => x > 33).length }); } }; requestAnimationFrame(f); }));
  ok("film loads and plays to the end", ready < 12000 && m.secs > 7 && m.secs < 9, `ready ${ready} ms, ran ${m.secs.toFixed(2)} s`);
  console.log(`      frames ${m.n}, average ${(m.n / m.secs).toFixed(0)} fps, median ${m.med.toFixed(1)} ms, p95 ${m.p95.toFixed(1)} ms, worst ${m.max.toFixed(0)} ms, over 33 ms: ${m.slow}`);
  ok("page is live after the film", await live(p)); ok("completion is remembered", (await p.evaluate(() => localStorage.getItem("rsx-intro-seen"))) === "1");
  await p.reload(); await p.waitForTimeout(800); ok("return visit goes straight to the page", await live(p));
  await p.click(".rsx-replay"); ok("replay restarts the film", !!(await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 14000 }).catch(() => null)));
  await p.click(".intro-skip"); await p.waitForTimeout(100); ok("skip reveals the page at once", await live(p));
  await p.waitForSelector("#rsx-intro", { state: "detached", timeout: 5000 }); await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(300); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
  await p.click(".rsx-brand"); ok("clicking the RSX logo replays the film", !!(await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 14000 }).catch(() => null)));
  await p.click(".intro-skip"); await p.waitForSelector("#rsx-intro", { state: "detached", timeout: 5000 }).catch(() => {});
  await p.waitForTimeout(1500); ok("no 3D canvas left behind", (await p.locator("#rsx-intro canvas").count()) === 0); ok("console clean through play, replay and skip", p.logs.length === 0, p.logs.join(" | ")); await p.context().close();
}
// 2. The rest barely touch the GPU, so they run side by side.
await Promise.all([
  (async () => { const p = await open({ ctx: { reducedMotion: "reduce" } }); await p.waitForTimeout(800); ok("reduced motion skips the film", await live(p)); await p.context().close(); })(),
  (async () => { const nb = await chromium.launch({ channel: "chrome", args: ["--disable-gpu", "--disable-3d-apis"] }), p = await open({}, "", nb); await p.waitForTimeout(1500); ok("no WebGL: page works without the film", await live(p)); await nb.close(); })(),
  (async () => { const p = await open({ route: (q) => q.route("**/rsx-throne.glb", (r) => r.fulfill({ status: 404 })) }); const t = Date.now(); await gone(p, 14000).catch(() => {}); ok("missing model falls back to the page", await live(p), `${Date.now() - t} ms`); await p.context().close(); })(),
  (async () => { const p = await open(); await p.waitForTimeout(150); await p.click(".intro-skip"); await p.waitForTimeout(100); ok("skip works while still loading", await live(p)); await p.context().close(); })(),
  (async () => { const p = await open({ seen: true }); await p.waitForTimeout(500);
    const dead = await p.evaluate(async () => { const out = []; for (const a of document.querySelectorAll("a[href]")) { const h = a.getAttribute("href"); if (h.startsWith("#")) { if (!document.querySelector(h)) out.push(h); } else if (h.startsWith("/")) { if (!(await fetch(h)).ok) out.push(h); } } return out; }); ok("every internal link resolves", dead.length === 0, dead.join(", "));
    for (const [text, id] of [["Work", "work"], ["About", "about"], ["Contact", "contactPage"]]) { await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(300); await p.click(`nav.rsx-nav >> text="${text}"`); await p.waitForTimeout(1800); const y = await p.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id); ok(`nav "${text}" scrolls to its section`, Math.abs(y) < 260, `${y.toFixed(0)} px`); }
    await p.evaluate(() => { document.querySelectorAll("form input, form textarea").forEach((e) => { e.value = /email/.test(e.name) ? "test@example.com" : "test"; }); document.querySelector("form").requestSubmit(); }); await p.waitForTimeout(2500);
    ok("contact form tries to send (blocked, nothing sent)", p.mail > 0, `${p.mail} blocked`); await p.context().close(); })(),
  (async () => { for (const [n, w, h] of [["phone", 390, 844], ["tablet", 820, 1180]]) { const p = await open({ seen: true, ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true } }); await p.waitForTimeout(700); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`${n}: page fits and is usable`, over <= 0 && (await live(p)), `overflow ${over} px`); await p.screenshot({ path: `.shots/page-${n}.png` }); await p.context().close(); } })(),
]);
await b.close(); server.close(); console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
