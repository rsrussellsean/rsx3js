// Pictures of the whole journey at fixed scroll points, from the production build. Usage: node scripts/scenes.mjs [width height]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { serve } from "./serve.mjs";
const [w, h] = [Number(process.argv[2] ?? 1440), Number(process.argv[3] ?? 810)], PORT = 4190, s = await serve(PORT); mkdirSync(".shots", { recursive: true });
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: w, height: h } });
await p.goto(`http://localhost:${PORT}/`); await p.waitForFunction(() => getComputedStyle(document.querySelector(".live")).opacity === "1", null, { timeout: 14000 }).catch(() => console.log("3D did not appear"));
for (const at of [0, 0.5, 0.8, 1.3, 2.05, 2.8, 3.5, 4.3, 4.9, 5.05, 5.64, 7.68, 11.5, 12.3]) { await p.evaluate((n) => scrollTo({ top: Math.max(370, innerHeight * 0.72) * n, behavior: "instant" }), at); await p.waitForTimeout(650); await p.screenshot({ path: `.shots/scene-${at.toFixed(2).padStart(5, "0")}.png` }); }
await b.close(); s.close(); process.exit(0);
