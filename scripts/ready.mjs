// How long the intro takes to become ready, and what the GPU is.
import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on("console", (m) => m.text().startsWith("[w]") && console.log(m.text()));
const t0 = Date.now(); await p.goto((process.argv[2] ?? "http://localhost:3000") + "/?frame=1"); console.log("dom", Date.now() - t0);
console.log(await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), e = g.getExtension("WEBGL_debug_renderer_info"); return g.getParameter(e.UNMASKED_RENDERER_WEBGL); }));
try { await p.waitForSelector('#rsx-intro[data-ready="true"]', { timeout: 45000 }); console.log("ready", Date.now() - t0); } catch { console.log("not ready after 45 s"); }
await b.close();
