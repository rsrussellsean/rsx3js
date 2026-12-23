// Where the first-visit wait goes, on the production build with a cold cache.
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
const s = await serve(4189), b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), [w, h] = (process.argv[2] ?? "1280x720").split("x").map(Number);
const p = await b.newPage({ viewport: { width: w, height: h } }); await p.addInitScript(() => { window.__long = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ["longtask"] }); });
await p.goto("http://localhost:4189/"); await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 20000 }).catch(() => {});
console.log(JSON.stringify(await p.evaluate(() => ({ ready: Math.round(performance.now()), marks: performance.getEntriesByType("mark").filter((m) => m.name.startsWith("rsx")).map((m) => [m.name, Math.round(m.startTime)]), long: window.__long.filter((x) => x[1] > 80), models: performance.getEntriesByType("resource").filter((r) => /glb/.test(r.name)).map((r) => [r.name.split("/").pop(), Math.round(r.startTime), Math.round(r.responseEnd)]), canvas: [document.querySelector("#rsx-intro canvas")?.width, document.querySelector("#rsx-intro canvas")?.height] })), null, 1)); await b.close(); s.close();
