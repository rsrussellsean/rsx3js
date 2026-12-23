// Capture storyboard frames (or any times) from the dev server and lay them beside the reference.
// node scripts/capture.mjs [--frames 1,2,13] [--times 2.1,2.2] [--size 1280x720] [--out name]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
const src = readFileSync("src/config/storyboard.ts", "utf8"), T = [...src.matchAll(/f\((\d+), ([\d.]+),/g)].map((m) => [+m[1], +m[2]]);
const times = arg("times"), want = arg("frames"), [w, h] = arg("size", "1280x720").split("x").map(Number), out = arg("out", "sheet");
const list = times ? times.split(",").map((t) => ["t" + t, +t]) : T.filter(([i]) => !want || want.split(",").map(Number).includes(i));
mkdirSync(".shots", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: w, height: h } });
const logs = new Set(); p.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.add(m.text().slice(0, 700)); }); p.on("pageerror", (e) => logs.add("PAGE " + e.message.slice(0, 700)));
await p.goto(`${arg("url", "http://localhost:3000")}/?frame=1`);
try { await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 40000 }); } catch { console.log("NOT READY"); }
await p.addStyleTag({ content: ".cine-panel,.intro-skip,nextjs-portal,.intro-veil{display:none!important}" });
const files = [];
for (const [id, t] of list) { await p.evaluate(async (s) => { window.__rsx?.seek(s); for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); }, t); const f = `.shots/${out}-${String(id).padStart(2, "0")}.png`; await p.screenshot({ path: f }); files.push([id, f]); }
console.log([...logs].join("\n---\n") || "console clean"); await b.close();
execFileSync("python", ["scripts/sheet.py", out, JSON.stringify(files)], { stdio: "inherit" });
