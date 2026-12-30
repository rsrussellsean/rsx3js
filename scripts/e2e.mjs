// Browser checks on the production build (npm run build first). Real email is never sent: every request to EmailJS is answered here.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
const PORT = Number(process.env.PORT ?? 4188), URL_ = `http://localhost:${PORT}/`, server = await serve(PORT); mkdirSync(".shots", { recursive: true });
const args = ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"], b = await chromium.launch({ channel: "chrome", args });
// React Three Fiber itself still uses the class three has deprecated; nothing in this project can silence it.
const UPSTREAM = /THREE\.Clock: This module has been deprecated/;
let bad = 0; const ok = (name, pass, note = "") => { if (!pass) bad++; console.log(`${pass ? "PASS" : "FAIL"}  ${name}${note !== "" ? "  (" + note + ")" : ""}`); };
const open = async (o = {}, path = "", br = b) => {
  const ctx = await br.newContext({ viewport: { width: 1280, height: 720 }, ...o.ctx }), p = await ctx.newPage(); p.logs = []; p.mail = 0; p.setDefaultTimeout(9000);
  p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !UPSTREAM.test(m.text())) p.logs.push(m.text().slice(0, 200)); }); p.on("pageerror", (e) => p.logs.push("PAGE " + e.message.slice(0, 200)));
  await p.route(/emailjs\.com/, (r) => { p.mail++; return o.mail === "ok" ? r.fulfill({ status: 200, body: "OK" }) : r.abort(); }); if (o.route) await o.route(p); await p.goto(URL_ + path); return p;
};
const at = (p) => p.locator("nav [aria-current]").innerText();
const live = (p) => p.waitForFunction(() => getComputedStyle(document.querySelector(".live")).opacity === "1", null, { timeout: 14000 }).then(() => true, () => false);
const go = async (p, name) => { await p.click(`nav >> text="${name}"`); await p.waitForTimeout(350); };
const part = async (name, run) => { try { await run(); } catch (e) { ok(name, false, e.message.split("\n")[0].slice(0, 160)); } };

// 1. Home alone on the GPU, so its frame rate means something.
await part("Home", async () => {
  const t0 = Date.now(), p = await open(); ok("name is readable before the 3D arrives", await p.locator("h1").isVisible());
  ok("3D workstation appears", await live(p), `${Date.now() - t0} ms`);
  const m = await p.evaluate(() => new Promise((done) => { const d = []; let l = performance.now(); const f = (n) => { d.push(n - l); l = n; if (d.length < 180) requestAnimationFrame(f); else { d.sort((a, z) => a - z); done([d[90], d[171]]); } }; requestAnimationFrame(f); }));
  console.log(`      Home frames: median ${m[0].toFixed(1)} ms, p95 ${m[1].toFixed(1)} ms`);
  const hint = p.locator(".rotateHint"); await p.mouse.move(640, 500); await p.mouse.down(); await p.mouse.move(820, 500, { steps: 6 }); await p.mouse.up();
  ok("dragging turns the workstation", /reset/i.test(await hint.innerText())); await p.mouse.dblclick(640, 500); ok("double-click resets it", /drag/i.test(await hint.innerText()));
  await p.screenshot({ path: ".shots/page-home.png" }); ok("console clean on Home", p.logs.length === 0, p.logs.join(" | ")); await p.context().close();
});
// 2. The rest share the machine.
const jobs = [
  () => part("menu", async () => { const p = await open(); for (const s of ["Projects", "About", "Contact", "Home"]) { await go(p, s); ok(`menu opens ${s} in one click`, (await at(p)) === s); } await p.context().close(); }),
  () => part("scroll", async () => {
    const p = await open(); const seen = [], step = () => p.evaluate(() => scrollBy({ top: innerHeight * 0.3, behavior: "instant" }));
    for (let i = 0; i < 45; i++) { const s = await at(p); if (seen.at(-1) !== s) seen.push(s); await step(); await p.waitForTimeout(40); } ok("scrolling passes all four worlds in order", seen.join() === "Home,About,Projects,Contact", seen.join(" > "));
    await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await p.waitForTimeout(300); ok("scrolling back returns to Home", (await at(p)) === "Home"); ok("console clean through the scroll", p.logs.length === 0, p.logs.join(" | ")); await p.context().close();
  }),
  () => part("project window", async () => {
    const p = await open(); await go(p, "Projects"); await p.click('[aria-label="View Likhenyo"]'); const d = p.locator("dialog.details"); ok("a frame opens its project", (await d.isVisible()) && /freelance marketplace/i.test(await d.innerText()));
    ok("project links to the live site", (await d.locator("a").getAttribute("href")) === "https://likhenyo.vercel.app/"); await d.locator('[aria-label="Next screenshot"]').click(); ok("screenshots change", /2 \/ 3/.test(await d.innerText()));
    await p.keyboard.press("Escape"); await p.waitForTimeout(150); ok("Escape closes it and focus returns to the frame", !(await d.isVisible()) && (await p.evaluate(() => document.activeElement.getAttribute("aria-label"))) === "View Likhenyo");
    await p.click(".cv"); ok("resume opens", /LibC Technologies/.test(await p.locator(".resumeSheet").innerText())); await p.context().close();
  }),
  ...["ok", "down"].map((mail) => () => part("form " + mail, async () => {
    const p = await open({ mail }); await go(p, "Contact"); await p.fill('[name="name"]', "Test"); await p.fill('[name="email"]', "test@example.com"); await p.fill('[name="message"]', "Test"); await p.click(".cafe .go"); const s = p.locator('.cafe [role="status"]');
    if (mail === "ok") { await s.getByText(/on its way/i).waitFor(); ok("contact form reports success (answered locally)", p.mail === 1); } else { await s.getByText(/email me directly/i).waitFor(); ok("a failed message offers direct email and keeps the text", (await p.inputValue('[name="message"]')) === "Test"); }
    await p.context().close();
  })),
  () => part("café", async () => {
    const p = await open(); await p.addInitScript(() => { const make = window.AudioContext; window.AudioContext = class extends make { constructor(...a) { super(...a); window.ear = this; } }; }); await p.reload(); await go(p, "Projects"); await p.waitForTimeout(400); await go(p, "Contact");
    await p.locator(".cafeStill.gone").waitFor({ state: "attached", timeout: 20000 }); ok("the live café opens", await p.locator(".cafe .go").isVisible()); await p.locator(".cafe .cat").waitFor(); ok("the cat is there", true); await p.fill('[name="message"]', "Kept");
    await p.getByRole("button", { name: "Music off" }).click(); await p.waitForFunction(() => window.ear?.state === "running"); await p.waitForTimeout(700); await p.screenshot({ path: ".shots/page-cafe.png" });
    await go(p, "Home"); await p.waitForFunction(() => window.ear.state === "suspended").then(() => ok("its music stops outside the café", true)); await go(p, "Contact"); await p.waitForFunction(() => window.ear.state === "running").then(() => ok("and comes back with the visitor", true)); ok("the message is still there", (await p.inputValue('[name="message"]')) === "Kept");
    await p.getByRole("button", { name: "See the whole café" }).click(); await p.waitForTimeout(1900); ok("it zooms out", await p.getByText("Drag to turn").isVisible()); await p.screenshot({ path: ".shots/page-cafe-box.png" }); ok("console clean in the café", p.logs.length === 0, p.logs.join(" | ")); await p.context().close();
  }),
  () => part("reduced motion", async () => { const p = await open({ ctx: { reducedMotion: "reduce" } }); await go(p, "About"); ok("reduced motion: About is readable", await p.locator(".balloon").first().isVisible()); ok("reduced motion: nothing animates", (await p.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length)) === 0); await p.context().close(); }),
  () => part("no WebGL", async () => { const nb = await chromium.launch({ channel: "chrome", args: ["--disable-gpu", "--disable-3d-apis"] }), p = await open({}, "", nb); await p.waitForTimeout(700); ok("no WebGL: still picture and menu work", (await p.evaluate(() => getComputedStyle(document.querySelector(".poster")).opacity)) === "1"); await go(p, "Contact"); ok("no WebGL: contact reachable", await p.locator(".cafe .go").isVisible()); await nb.close(); }),
  () => part("missing model", async () => { const p = await open({ route: (q) => q.route("**/rsx-throne.glb", (r) => r.fulfill({ status: 404 })) }); await p.waitForTimeout(3000); ok("missing model: still picture stays", (await p.evaluate(() => getComputedStyle(document.querySelector(".poster")).opacity)) === "1"); await p.context().close(); }),
  () => part("old pages", async () => { const p = await open({}, "works/sereno/"); ok("old project page still works", await p.locator(".project-title", { hasText: "Sereno" }).waitFor().then(() => p.waitForFunction(() => /sereno/i.test(document.querySelector(".project-title").innerText))).then(() => true, () => false)); // its title fades in await p.goto(URL_ + "#work"); await p.waitForTimeout(500); ok("old /#work links open Projects", (await at(p)) === "Projects");
    const dead = await p.evaluate(async () => { const out = []; for (const a of document.querySelectorAll("a[href^='/']")) if (!(await fetch(a.href)).ok) out.push(a.href); return out; }); ok("every internal link resolves", dead.length === 0, dead.join(", ")); await p.context().close(); }),
  ...[["phone", 390, 844], ["tablet", 820, 1180]].map(([n, w, h]) => () => part(n, async () => { const p = await open({ ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true } }); await live(p); const wide = [];
    for (const s of ["home", "about", "projects", "contact"]) { await p.evaluate((x) => { location.hash = x; }, s); await p.waitForTimeout(700); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wide.push(s); await p.screenshot({ path: `.shots/page-${n}-${s}.png` }); } ok(`${n}: no section is wider than the screen`, wide.length === 0, wide.join(", ")); await p.context().close(); })),
];
// Three at a time: ten 3D pages opened at once starve each other and time out while loading.
await Promise.all([1, 2, 3].map(async () => { while (jobs.length) await jobs.shift()(); }));
await b.close(); server.close(); console.log(bad ? `${bad} failed` : "all passed"); process.exit(bad ? 1 : 0);
