// Screenshot /look-test and report how fast it draws.
// Usage: node scripts/look.mjs [all|home|about|projects|contact ...]
import { chromium } from "playwright";
const want = process.argv.slice(2).length ? process.argv.slice(2) : ["all", "home", "about", "projects", "contact"], t0 = Date.now(), log = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1) + "s", s);
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 1440, height: 810 } });
p.on("pageerror", (e) => log("PAGE " + e.message)); p.on("console", (m) => { if (m.type() === "error" || /not compiled|INVALID/i.test(m.text())) log(m.type() + " " + m.text().slice(0, 900)); });
await p.goto(`http://localhost:${process.env.PORT ?? 3000}/look-test/`, { waitUntil: "commit" }); await p.waitForSelector("html[data-look=ready]", { state: "attached", timeout: 30000 }); log("first picture"); await p.waitForTimeout(800);
const pace = () => p.evaluate(() => new Promise((done) => { const s = []; let last = 0; const f = (t) => { if (last) s.push(t - last); last = t; if (s.length < 30) requestAnimationFrame(f); else done(s.sort((x, y) => x - y)[15].toFixed(1)); }; requestAnimationFrame(f); }));
for (const w of want) { if (w !== "all") { await p.click(`#look-${w}`); await p.waitForTimeout(700); } log(`${w}: ${await pace()} ms a frame`); await p.screenshot({ path: `.shots/look-${w}.png` }); if (w !== "all") await p.click(`#look-${w}`); }
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 2000))]); process.exit(0);
