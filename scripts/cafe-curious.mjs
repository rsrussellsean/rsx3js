/** Checks on a running dev server that the cat's interest in the Send button comes on time, moves the button, never presses it, and stops when it should. */
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), bad = []; const ok = (n, v, more = "") => { console.log(v ? "ok  " : "FAIL", n, more); if (!v) bad.push(n); };
const open = async (w, h, opts = {}) => { const p = await (await b.newContext({ viewport: { width: w, height: h }, ...opts })).newPage(); p.on("pageerror", (e) => ok("no page error", false, e.message)); await p.goto("http://localhost:3000/look-test/contact/"); await p.waitForSelector("html[data-look=ready]", { state: "attached", timeout: 60000 });
  await p.evaluate(() => { window.sent = window.wobbles = 0; document.querySelector("form.menu").addEventListener("submit", () => window.sent++, true); const go = document.querySelector(".go"), was = go.animate.bind(go); go.animate = (...a) => { window.wobbles++; return was(...a); }; }); return p; };
const doing = (p) => p.evaluate(() => window.shot.world.cat.brain.doing), near = (p) => p.evaluate(() => document.querySelector(".go").hasAttribute("data-near")), soon = (p) => p.evaluate(() => { window.shot.world.nextLook = 0.01; }), until = (p, f, ms) => p.waitForFunction(f, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
const wide = async () => {
  const p = await open(1440, 810), early = await p.evaluate(() => window.shot.world.nextLook); ok("first look 12 s after the café opens", early >= 12 && early < 13, early); await soon(p);
  ok("the button glows while it looks", await until(p, () => document.querySelector(".go").hasAttribute("data-near"), 25000)); ok("two taps, two wobbles", await until(p, () => window.wobbles === 2, 8000)); await p.screenshot({ path: ".shots/curious.png" }); ok("nothing is sent by a paw", (await p.evaluate(() => window.sent)) === 0);
  await p.getByLabel("Name").fill("Test"); await p.waitForTimeout(400); ok("typing sends it away", !(await near(p)) && (await doing(p)) === "sit"); await soon(p); await p.waitForTimeout(1500); ok("and it does not come back", (await doing(p)) !== "perk" && !(await near(p)));
  await p.getByLabel("Email").fill("test@example.com"); await p.getByLabel("Message").fill("Hello"); await p.locator(".go").click(); ok("a sent message makes it jump", await until(p, () => window.shot.world.cat.brain.doing === "cheer" && window.shot.world.cat.brain.y > 0.05, 5000)); await p.screenshot({ path: ".shots/cheer.png" }); await p.close();
};
const rest = async () => {
  const p = await open(390, 844); await soon(p); ok("phone: it peeks from his table, and the button wobbles", await until(p, () => window.wobbles > 0 && window.shot.world.cat.brain.y > 0.6, 40000)); await p.close();
  const c = await open(1440, 810, { reducedMotion: "reduce" }); await soon(c); await c.waitForTimeout(2500); ok("reduced motion: none of it", !(await near(c)) && (await doing(c)) !== "perk"); await c.close();
};
await Promise.all([wide(), rest()]); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(bad.length ? 1 : 0);
