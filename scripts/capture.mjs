// Capture storyboard frames (or any times) from the production build and lay them out on one sheet (npm run build first).
// node scripts/capture.mjs [--frames 1,2,13] [--times 2.1,2.2] [--size 1280x720] [--out name] [--touch] [--port 4194]
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { GPU, openFilm } from "./film.mjs";
import { serve } from "./serve.mjs";
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : d; };
const src = readFileSync("src/config/storyboard.ts", "utf8"), T = [...src.matchAll(/f\((\d+), ([\d.]+),/g)].map((m) => [+m[1], +m[2]]);
const times = arg("times"), want = arg("frames"), [w, h] = arg("size", "1280x720").split("x").map(Number), out = arg("out", "sheet");
const list = times ? times.split(",").map((t) => ["t" + t, +t]) : T.filter(([i]) => !want || want.split(",").map(Number).includes(i));
mkdirSync(".shots", { recursive: true });
const port = Number(arg("port", 4194)), server = await serve(port), touch = process.argv.includes("--touch"), logs = new Set();
const b = await chromium.launch({ channel: "chrome", args: GPU }), p = await openFilm(b, `http://localhost:${port}/`, { viewport: { width: w, height: h }, ...(touch && { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }) }, (q) => { q.on("console", (m) => { if (["error", "warning"].includes(m.type())) logs.add(m.text().slice(0, 700)); }); q.on("pageerror", (e) => logs.add("PAGE " + e.message.slice(0, 700))); });
await p.addStyleTag({ content: ".intro-skip,.intro-veil{display:none!important}" });
const files = [];
for (const [id, t] of list) { await p.seek(t); const f = `.shots/${out}-${String(id).padStart(2, "0")}.png`; await p.screenshot({ path: f }); files.push([id, f]); }
console.log([...logs].join("\n---\n") || "console clean"); await b.close(); server.close();
execFileSync("python", ["scripts/sheet.py", out, JSON.stringify(files)], { stdio: "inherit" });
